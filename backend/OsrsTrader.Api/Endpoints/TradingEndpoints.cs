using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using OsrsTrader.Api.Data;
using OsrsTrader.Api.Models;
using OsrsTrader.Api.Services;

namespace OsrsTrader.Api.Endpoints;

public static class TradingEndpoints
{
    public static void MapTradingEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/trade").RequireAuthorization();

        // --- SPOT BUY ---
        group.MapPost("/buy", async (SpotTradeRequest req, ClaimsPrincipal user, AppDbContext db, PriceService prices) =>
        {
            var (portfolio, err) = await GetPortfolio(user, db);
            if (err != null) return err;

            long mid = prices.GetMidPrice(req.ItemId);
            if (mid <= 0) return Results.BadRequest(new { error = "Item price unavailable" });
            if (!ItemRegistry.ById.ContainsKey(req.ItemId)) return Results.BadRequest(new { error = "Item not in curated list" });

            long cost = mid * req.Quantity;
            if (portfolio!.CurrentGold < cost) return Results.BadRequest(new { error = $"Insufficient gold. Need {cost:N0}, have {portfolio.CurrentGold:N0}" });

            long before = portfolio.CurrentGold;
            portfolio.CurrentGold -= cost;

            var pos = await db.Positions.FirstOrDefaultAsync(p => p.PortfolioId == portfolio.Id && p.ItemId == req.ItemId);
            var name = ItemRegistry.ById[req.ItemId].Name;
            if (pos == null)
                db.Positions.Add(new Position { PortfolioId = portfolio.Id, ItemId = req.ItemId, ItemName = name, Quantity = req.Quantity, AverageBuyPrice = mid });
            else
            {
                long totalCost = pos.AverageBuyPrice * pos.Quantity + mid * req.Quantity;
                pos.Quantity += req.Quantity;
                pos.AverageBuyPrice = totalCost / pos.Quantity;
            }

            db.Trades.Add(new Trade
            {
                PortfolioId = portfolio.Id,
                ItemId = req.ItemId,
                ItemName = name,
                Type = TradeType.Buy,
                Quantity = req.Quantity,
                PricePerItem = mid,
                TotalValue = cost,
                GoldBefore = before,
                GoldAfter = portfolio.CurrentGold
            });

            await db.SaveChangesAsync();
            return Results.Ok(new { message = $"Bought {req.Quantity}x {name} for {cost:N0} gp", goldRemaining = portfolio.CurrentGold });
        });

        // --- SPOT SELL ---
        group.MapPost("/sell", async (SpotTradeRequest req, ClaimsPrincipal user, AppDbContext db, PriceService prices) =>
        {
            var (portfolio, err) = await GetPortfolio(user, db);
            if (err != null) return err;

            var pos = await db.Positions.FirstOrDefaultAsync(p => p.PortfolioId == portfolio!.Id && p.ItemId == req.ItemId);
            if (pos == null || pos.Quantity < req.Quantity) return Results.BadRequest(new { error = "Insufficient position" });

            long mid = prices.GetMidPrice(req.ItemId);
            if (mid <= 0) return Results.BadRequest(new { error = "Item price unavailable" });

            long proceeds = mid * req.Quantity;
            long before = portfolio!.CurrentGold;
            portfolio.CurrentGold += proceeds;

            pos.Quantity -= req.Quantity;
            if (pos.Quantity == 0) db.Positions.Remove(pos);

            db.Trades.Add(new Trade
            {
                PortfolioId = portfolio.Id,
                ItemId = req.ItemId,
                ItemName = pos.ItemName,
                Type = TradeType.Sell,
                Quantity = req.Quantity,
                PricePerItem = mid,
                TotalValue = proceeds,
                GoldBefore = before,
                GoldAfter = portfolio.CurrentGold
            });

            await db.SaveChangesAsync();
            return Results.Ok(new { message = $"Sold {req.Quantity}x for {proceeds:N0} gp", goldRemaining = portfolio.CurrentGold });
        });

        // --- OPEN SHORT ---
        group.MapPost("/short/open", async (SpotTradeRequest req, ClaimsPrincipal user, AppDbContext db, PriceService prices) =>
        {
            var (portfolio, err) = await GetPortfolio(user, db);
            if (err != null) return err;

            long mid = prices.GetMidPrice(req.ItemId);
            if (mid <= 0) return Results.BadRequest(new { error = "Item price unavailable" });
            if (!ItemRegistry.ById.ContainsKey(req.ItemId)) return Results.BadRequest(new { error = "Item not in curated list" });

            // Require 150% collateral
            long collateral = (long)(mid * req.Quantity * 1.5);
            if (portfolio!.CurrentGold < collateral) return Results.BadRequest(new { error = $"Need {collateral:N0} gp collateral (150%)" });

            long before = portfolio.CurrentGold;
            portfolio.CurrentGold -= collateral;
            // Immediately receive sale proceeds
            long proceeds = mid * req.Quantity;
            portfolio.CurrentGold += proceeds;

            var name = ItemRegistry.ById[req.ItemId].Name;
            db.ShortPositions.Add(new ShortPosition
            {
                PortfolioId = portfolio.Id,
                ItemId = req.ItemId,
                ItemName = name,
                Quantity = req.Quantity,
                EntryPrice = mid,
                CollateralHeld = collateral
            });

            db.Trades.Add(new Trade
            {
                PortfolioId = portfolio.Id,
                ItemId = req.ItemId,
                ItemName = name,
                Type = TradeType.ShortOpen,
                Quantity = req.Quantity,
                PricePerItem = mid,
                TotalValue = proceeds,
                GoldBefore = before,
                GoldAfter = portfolio.CurrentGold,
                Notes = $"Short opened. Collateral: {collateral:N0} gp"
            });

            await db.SaveChangesAsync();
            return Results.Ok(new { message = $"Short opened: {req.Quantity}x {name} at {mid:N0}", goldRemaining = portfolio.CurrentGold });
        });

        // --- CLOSE SHORT ---
        group.MapPost("/short/close", async (CloseShortRequest req, ClaimsPrincipal user, AppDbContext db, PriceService prices) =>
        {
            var (portfolio, err) = await GetPortfolio(user, db);
            if (err != null) return err;

            var s = await db.ShortPositions.FirstOrDefaultAsync(x => x.Id == req.ShortId && x.PortfolioId == portfolio!.Id && x.IsOpen);
            if (s == null) return Results.NotFound(new { error = "Short position not found" });

            long mid = prices.GetMidPrice(s.ItemId);
            long buyBackCost = mid * s.Quantity;
            long before = portfolio!.CurrentGold;

            // Return collateral, subtract buy-back cost
            portfolio.CurrentGold += s.CollateralHeld;
            portfolio.CurrentGold -= buyBackCost;

            long pnl = s.EntryPrice * s.Quantity - buyBackCost;
            s.IsOpen = false;
            s.ClosedAt = DateTime.UtcNow;

            db.Trades.Add(new Trade
            {
                PortfolioId = portfolio.Id,
                ItemId = s.ItemId,
                ItemName = s.ItemName,
                Type = TradeType.ShortClose,
                Quantity = s.Quantity,
                PricePerItem = mid,
                TotalValue = pnl,
                GoldBefore = before,
                GoldAfter = portfolio.CurrentGold,
                Notes = $"Short closed. Entry {s.EntryPrice:N0}, exit {mid:N0}, P&L {pnl:N0}"
            });

            await db.SaveChangesAsync();
            return Results.Ok(new { pnl, goldRemaining = portfolio.CurrentGold });
        });

        // --- BUY OPTION ---
        group.MapPost("/option/buy", async (BuyOptionRequest req, ClaimsPrincipal user, AppDbContext db, PriceService prices) =>
        {
            var (portfolio, err) = await GetPortfolio(user, db);
            if (err != null) return err;
            if (!ItemRegistry.ById.ContainsKey(req.ItemId)) return Results.BadRequest(new { error = "Item not in curated list" });

            long mid = prices.GetMidPrice(req.ItemId);
            double vol = prices.GetVolatility(req.ItemId);
            bool isCall = req.OptionType.Equals("call", StringComparison.OrdinalIgnoreCase);

            double daysToExpiry = req.ExpiryHours / 24.0;
            long premiumPerUnit = BlackScholes.CalculatePremium(mid, req.StrikePrice, daysToExpiry, vol, isCall);
            long totalPremium = premiumPerUnit * req.Quantity;

            if (portfolio!.CurrentGold < totalPremium) return Results.BadRequest(new { error = $"Need {totalPremium:N0} gp for premium" });

            long before = portfolio.CurrentGold;
            portfolio.CurrentGold -= totalPremium;

            var name = ItemRegistry.ById[req.ItemId].Name;
            var optType = isCall ? OptionType.Call : OptionType.Put;
            db.OptionContracts.Add(new OptionContract
            {
                PortfolioId = portfolio.Id,
                ItemId = req.ItemId,
                ItemName = name,
                OptionType = optType,
                StrikePrice = req.StrikePrice,
                Quantity = req.Quantity,
                PremiumPaid = totalPremium,
                ExpiresAt = DateTime.UtcNow.AddHours(req.ExpiryHours)
            });

            db.Trades.Add(new Trade
            {
                PortfolioId = portfolio.Id,
                ItemId = req.ItemId,
                ItemName = name,
                Type = TradeType.OptionBuy,
                Quantity = req.Quantity,
                PricePerItem = premiumPerUnit,
                TotalValue = totalPremium,
                GoldBefore = before,
                GoldAfter = portfolio.CurrentGold,
                Notes = $"{optType} option. Strike {req.StrikePrice:N0}, expiry {req.ExpiryHours}h, vol {vol:P0}"
            });

            await db.SaveChangesAsync();
            var greeks = BlackScholes.CalculateGreeks(mid, req.StrikePrice, daysToExpiry, vol, isCall);
            return Results.Ok(new { premiumPerUnit, totalPremium, greeks, goldRemaining = portfolio.CurrentGold });
        });

        // --- PLACE ORDER ---
        group.MapPost("/order", async (PlaceOrderRequest req, ClaimsPrincipal user, AppDbContext db, PriceService prices) =>
        {
            var (portfolio, err) = await GetPortfolio(user, db);
            if (err != null) return err;
            if (!ItemRegistry.ById.ContainsKey(req.ItemId)) return Results.BadRequest(new { error = "Item not in curated list" });

            var name = ItemRegistry.ById[req.ItemId].Name;
            bool isLimitBuy = req.OrderType.Equals("limit", StringComparison.OrdinalIgnoreCase) && req.Side.Equals("buy", StringComparison.OrdinalIgnoreCase);

            if (isLimitBuy)
            {
                long reserved = req.TriggerPrice * req.Quantity;
                if (portfolio!.CurrentGold < reserved) return Results.BadRequest(new { error = $"Need {reserved:N0} gp reserved for limit buy" });
                portfolio.CurrentGold -= reserved;
            }

            var orderType = req.OrderType.Equals("limit", StringComparison.OrdinalIgnoreCase) ? OrderType.Limit : OrderType.StopLoss;
            var side = req.Side.Equals("buy", StringComparison.OrdinalIgnoreCase) ? OrderSide.Buy : OrderSide.Sell;

            db.Orders.Add(new Order
            {
                PortfolioId = portfolio!.Id,
                ItemId = req.ItemId,
                ItemName = name,
                Type = orderType,
                Side = side,
                Quantity = req.Quantity,
                TriggerPrice = req.TriggerPrice
            });

            await db.SaveChangesAsync();
            return Results.Ok(new { message = $"{orderType} {side} order placed at {req.TriggerPrice:N0} gp" });
        });

        // --- CANCEL ORDER ---
        group.MapDelete("/order/{orderId}", async (int orderId, ClaimsPrincipal user, AppDbContext db) =>
        {
            var (portfolio, err) = await GetPortfolio(user, db);
            if (err != null) return err;

            var order = await db.Orders.FirstOrDefaultAsync(o => o.Id == orderId && o.PortfolioId == portfolio!.Id && o.IsActive);
            if (order == null) return Results.NotFound();

            if (order.Type == OrderType.Limit && order.Side == OrderSide.Buy)
                portfolio!.CurrentGold += order.TriggerPrice * order.Quantity;

            order.IsActive = false;
            await db.SaveChangesAsync();
            return Results.Ok(new { message = "Order cancelled" });
        });

        // --- TRADE HISTORY ---
        group.MapGet("/history", async (ClaimsPrincipal user, AppDbContext db, int page = 1, int pageSize = 50) =>
        {
            int userId = int.Parse(user.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            var portfolio = await db.Portfolios.FirstOrDefaultAsync(p => p.UserId == userId && p.IsActive);
            if (portfolio == null) return Results.NotFound();

            var trades = await db.Trades
                .Where(t => t.PortfolioId == portfolio.Id)
                .OrderByDescending(t => t.ExecutedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(t => new
                {   
                    t.Type,
                    t.Id,
                    t.ItemName,
                    t.PortfolioId,
                    t.Quantity,
                    t.PricePerItem,
                    t.TotalValue,
                    t.GoldAfter,
                    t.ExecutedAt
                })
                .ToListAsync();

            int total = await db.Trades.CountAsync(t => t.PortfolioId == portfolio.Id);
            return Results.Ok(new { trades, total, page, pageSize });
        });

        // --- OPTION QUOTE ---
        group.MapGet("/option/quote", (int itemId, long strikePrice, int expiryHours, string optionType, PriceService prices) =>
        {
            if (!ItemRegistry.ById.ContainsKey(itemId)) return Results.BadRequest(new { error = "Item not in curated list" });
            long mid = prices.GetMidPrice(itemId);
            double vol = prices.GetVolatility(itemId);
            bool isCall = optionType.Equals("call", StringComparison.OrdinalIgnoreCase);
            double days = expiryHours / 24.0;
            long premium = BlackScholes.CalculatePremium(mid, strikePrice, days, vol, isCall);
            var greeks = BlackScholes.CalculateGreeks(mid, strikePrice, days, vol, isCall);
            return Results.Ok(new { mid, premium, vol, greeks });
        });
    }

    private static async Task<(Models.Portfolio? portfolio, IResult? error)> GetPortfolio(ClaimsPrincipal user, AppDbContext db)
    {
        int userId = int.Parse(user.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        var portfolio = await db.Portfolios.FirstOrDefaultAsync(p => p.UserId == userId && p.IsActive);
        return portfolio == null
            ? (null, Results.BadRequest(new { error = "No active portfolio. Create one first." }))
            : (portfolio, null);
    }

    record SpotTradeRequest(int ItemId, long Quantity);
    record CloseShortRequest(int ShortId);
    record BuyOptionRequest(int ItemId, long StrikePrice, long Quantity, int ExpiryHours, string OptionType);
    record PlaceOrderRequest(int ItemId, long Quantity, long TriggerPrice, string OrderType, string Side);
}
