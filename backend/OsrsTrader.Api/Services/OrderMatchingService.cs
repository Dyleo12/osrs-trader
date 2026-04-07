using Microsoft.EntityFrameworkCore;
using OsrsTrader.Api.Data;
using OsrsTrader.Api.Models;

namespace OsrsTrader.Api.Services;

public class OrderMatchingService(IServiceScopeFactory scopeFactory, PriceService prices,
    ILogger<OrderMatchingService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            await CheckOrdersAsync();
            await CheckShortFeesAsync();
            await CheckOptionExpiriesAsync();
            await Task.Delay(TimeSpan.FromSeconds(30), ct);
        }
    }

    private async Task CheckOrdersAsync()
    {
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var orders = await db.Orders
            .Include(o => o.Portfolio)
            .Where(o => o.IsActive)
            .ToListAsync();

        foreach (var order in orders)
        {
            long mid = prices.GetMidPrice(order.ItemId);
            if (mid <= 0) continue;

            bool triggered = order.Type switch
            {
                OrderType.Limit when order.Side == OrderSide.Buy => mid <= order.TriggerPrice,
                OrderType.Limit when order.Side == OrderSide.Sell => mid >= order.TriggerPrice,
                OrderType.StopLoss => mid <= order.TriggerPrice,
                _ => false
            };

            if (!triggered) continue;

            var portfolio = order.Portfolio;
            var tradeType = order.Type == OrderType.StopLoss ? TradeType.StopLossFill
                : order.Side == OrderSide.Buy ? TradeType.LimitBuyFill : TradeType.LimitSellFill;

            if (order.Side == OrderSide.Buy || (order.Type == OrderType.Limit && order.Side == OrderSide.Buy))
            {
                long cost = mid * order.Quantity;
                if (portfolio.CurrentGold < cost) { order.IsActive = false; continue; }
                portfolio.CurrentGold -= cost;

                var pos = await db.Positions.FirstOrDefaultAsync(p => p.PortfolioId == portfolio.Id && p.ItemId == order.ItemId);
                if (pos == null)
                    db.Positions.Add(new Position { PortfolioId = portfolio.Id, ItemId = order.ItemId, ItemName = order.ItemName, Quantity = order.Quantity, AverageBuyPrice = mid });
                else
                {
                    long total = pos.AverageBuyPrice * pos.Quantity + mid * order.Quantity;
                    pos.Quantity += order.Quantity;
                    pos.AverageBuyPrice = total / pos.Quantity;
                }
            }
            else
            {
                var pos = await db.Positions.FirstOrDefaultAsync(p => p.PortfolioId == portfolio.Id && p.ItemId == order.ItemId);
                if (pos == null || pos.Quantity < order.Quantity) { order.IsActive = false; continue; }
                pos.Quantity -= order.Quantity;
                if (pos.Quantity == 0) db.Positions.Remove(pos);
                portfolio.CurrentGold += mid * order.Quantity;
            }

            db.Trades.Add(new Trade
            {
                PortfolioId = portfolio.Id, ItemId = order.ItemId, ItemName = order.ItemName,
                Type = tradeType, Quantity = order.Quantity, PricePerItem = mid,
                TotalValue = mid * order.Quantity, GoldBefore = portfolio.CurrentGold,
                GoldAfter = portfolio.CurrentGold, Notes = $"Auto-filled at {mid:N0} gp"
            });

            order.IsActive = false;
            order.FilledAt = DateTime.UtcNow;
            logger.LogInformation("Order {id} filled at {price}", order.Id, mid);
        }

        await db.SaveChangesAsync();
    }

    private async Task CheckShortFeesAsync()
    {
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var shorts = await db.ShortPositions
            .Include(s => s.Portfolio)
            .Where(s => s.IsOpen)
            .ToListAsync();

        foreach (var s in shorts)
        {
            var hoursElapsed = (DateTime.UtcNow - s.LastFeeAt).TotalHours;
            if (hoursElapsed < 1) continue;

            long mid = prices.GetMidPrice(s.ItemId);
            if (mid <= 0) continue;

            // 0.5% daily borrow fee (0.02083% per hour)
            double feeRate = 0.005 / 24 * hoursElapsed;
            long fee = Math.Max(1, (long)(s.EntryPrice * s.Quantity * feeRate));
            if (s.Portfolio.CurrentGold >= fee)
            {
                s.Portfolio.CurrentGold -= fee;
                db.Trades.Add(new Trade
                {
                    PortfolioId = s.PortfolioId, ItemId = s.ItemId, ItemName = s.ItemName,
                    Type = TradeType.BorrowFee, Quantity = s.Quantity, PricePerItem = 0,
                    TotalValue = -fee, GoldBefore = s.Portfolio.CurrentGold + fee,
                    GoldAfter = s.Portfolio.CurrentGold, Notes = $"Borrow fee ({hoursElapsed:F1}h)"
                });
            }

            // Margin call at 80% loss
            long currentValue = mid * s.Quantity;
            long entryValue = s.EntryPrice * s.Quantity;
            if (currentValue >= (long)(entryValue * 1.8))
            {
                s.IsOpen = false;
                s.ClosedAt = DateTime.UtcNow;
                long loss = currentValue - entryValue;
                s.Portfolio.CurrentGold -= loss;
                db.Trades.Add(new Trade
                {
                    PortfolioId = s.PortfolioId, ItemId = s.ItemId, ItemName = s.ItemName,
                    Type = TradeType.ShortClose, Quantity = s.Quantity, PricePerItem = mid,
                    TotalValue = -loss, GoldBefore = s.Portfolio.CurrentGold + loss,
                    GoldAfter = s.Portfolio.CurrentGold, Notes = "MARGIN CALL — auto liquidated"
                });
                logger.LogWarning("Margin call on short {id}", s.Id);
            }

            s.LastFeeAt = DateTime.UtcNow;
        }

        await db.SaveChangesAsync();
    }

    private async Task CheckOptionExpiriesAsync()
    {
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var expired = await db.OptionContracts
            .Include(o => o.Portfolio)
            .Where(o => o.IsOpen && o.ExpiresAt <= DateTime.UtcNow)
            .ToListAsync();

        foreach (var opt in expired)
        {
            long mid = prices.GetMidPrice(opt.ItemId);
            opt.IsOpen = false;

            bool inTheMoney = opt.OptionType == OptionType.Call
                ? mid > opt.StrikePrice
                : mid < opt.StrikePrice;

            if (inTheMoney)
            {
                long pnl = opt.OptionType == OptionType.Call
                    ? (mid - opt.StrikePrice) * opt.Quantity - opt.PremiumPaid
                    : (opt.StrikePrice - mid) * opt.Quantity - opt.PremiumPaid;

                opt.Portfolio.CurrentGold += opt.PremiumPaid + Math.Max(0, pnl);
                db.Trades.Add(new Trade
                {
                    PortfolioId = opt.PortfolioId, ItemId = opt.ItemId, ItemName = opt.ItemName,
                    Type = TradeType.OptionExercise, Quantity = opt.Quantity, PricePerItem = mid,
                    TotalValue = pnl, GoldBefore = opt.Portfolio.CurrentGold - pnl,
                    GoldAfter = opt.Portfolio.CurrentGold,
                    Notes = $"{opt.OptionType} exercised in-the-money. Strike {opt.StrikePrice:N0}, spot {mid:N0}"
                });
            }
            else
            {
                db.Trades.Add(new Trade
                {
                    PortfolioId = opt.PortfolioId, ItemId = opt.ItemId, ItemName = opt.ItemName,
                    Type = TradeType.OptionExpire, Quantity = opt.Quantity, PricePerItem = mid,
                    TotalValue = -opt.PremiumPaid, GoldBefore = opt.Portfolio.CurrentGold,
                    GoldAfter = opt.Portfolio.CurrentGold,
                    Notes = $"{opt.OptionType} expired worthless. Strike {opt.StrikePrice:N0}, spot {mid:N0}"
                });
            }
        }

        await db.SaveChangesAsync();
    }
}
