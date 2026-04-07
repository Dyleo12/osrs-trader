using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using OsrsTrader.Api.Data;
using OsrsTrader.Api.Models;
using OsrsTrader.Api.Services;

namespace OsrsTrader.Api.Endpoints;

public static class PortfolioEndpoints
{
    public static void MapPortfolioEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/portfolio").RequireAuthorization();

        group.MapGet("/", async (ClaimsPrincipal user, AppDbContext db, PriceService prices) =>
        {
            int userId = int.Parse(user.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            var portfolio = await db.Portfolios
                .Include(p => p.Positions)
                .Include(p => p.Orders.Where(o => o.IsActive))
                .Include(p => p.Shorts.Where(s => s.IsOpen))
                .Include(p => p.Options.Where(o => o.IsOpen))
                .FirstOrDefaultAsync(p => p.UserId == userId && p.IsActive);

            if (portfolio == null) return Results.NotFound(new { error = "No active portfolio" });

            long positionsValue = portfolio.Positions.Sum(p => prices.GetMidPrice(p.ItemId) * p.Quantity);
            long totalValue = portfolio.CurrentGold + positionsValue;
            long pnl = totalValue - portfolio.StartingGold;

            return Results.Ok(new
            {
                portfolio.Id,
                portfolio.StartingGold,
                portfolio.CurrentGold,
                positionsValue,
                totalValue,
                pnl,
                pnlPercent = portfolio.StartingGold > 0 ? Math.Round((double)pnl / portfolio.StartingGold * 100, 2) : 0,
                portfolio.CreatedAt,
                positions = portfolio.Positions.Select(p => new
                {
                    p.ItemId,
                    p.ItemName,
                    p.Quantity,
                    p.AverageBuyPrice,
                    currentPrice = prices.GetMidPrice(p.ItemId),
                    value = prices.GetMidPrice(p.ItemId) * p.Quantity,
                    pnl = (prices.GetMidPrice(p.ItemId) - p.AverageBuyPrice) * p.Quantity
                }),
                shorts = portfolio.Shorts.Select(s => new
                {
                    s.Id, s.ItemId, s.ItemName, s.Quantity, s.EntryPrice,
                    currentPrice = prices.GetMidPrice(s.ItemId),
                    pnl = (s.EntryPrice - prices.GetMidPrice(s.ItemId)) * s.Quantity,
                    s.OpenedAt
                }),
                options = portfolio.Options.Select(o => new
                {
                    o.Id, o.ItemId, o.ItemName, o.OptionType, o.StrikePrice,
                    o.Quantity, o.PremiumPaid, o.ExpiresAt,
                    currentPrice = prices.GetMidPrice(o.ItemId),
                    intrinsicValue = o.OptionType == OptionType.Call
                        ? Math.Max(0, prices.GetMidPrice(o.ItemId) - o.StrikePrice) * o.Quantity
                        : Math.Max(0, o.StrikePrice - prices.GetMidPrice(o.ItemId)) * o.Quantity
                }),
                orders = portfolio.Orders
            });
        });

        group.MapPost("/create", async (CreatePortfolioRequest req, ClaimsPrincipal user, AppDbContext db) =>
        {
            int userId = int.Parse(user.FindFirst(ClaimTypes.NameIdentifier)!.Value);

            if (!new[] { 10_000_000L, 100_000_000L, 1_000_000_000L }.Contains(req.StartingGold))
                return Results.BadRequest(new { error = "Invalid starting gold. Choose 10M, 100M or 1000M" });

            var existing = await db.Portfolios.FirstOrDefaultAsync(p => p.UserId == userId && p.IsActive);
            if (existing != null) return Results.BadRequest(new { error = "Active portfolio exists. Reset first." });

            var portfolio = new Portfolio { UserId = userId, StartingGold = req.StartingGold, CurrentGold = req.StartingGold };
            db.Portfolios.Add(portfolio);
            await db.SaveChangesAsync();
            return Results.Ok(new { portfolio.Id, portfolio.StartingGold });
        });

        group.MapPost("/reset", async (ClaimsPrincipal user, AppDbContext db) =>
        {
            int userId = int.Parse(user.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            var portfolio = await db.Portfolios
                .Include(p => p.Trades)
                .FirstOrDefaultAsync(p => p.UserId == userId && p.IsActive);

            if (portfolio == null) return Results.NotFound();

            long totalValue = portfolio.CurrentGold;
            db.ArchivedSessions.Add(new ArchivedSession
            {
                UserId = userId,
                StartingGold = portfolio.StartingGold,
                FinalGold = totalValue,
                PnL = totalValue - portfolio.StartingGold,
                TotalTrades = portfolio.Trades.Count,
                StartedAt = portfolio.CreatedAt
            });

            // Archive trades, deactivate portfolio
            foreach (var t in portfolio.Trades) t.IsArchived = true;
            portfolio.IsActive = false;
            portfolio.ResetAt = DateTime.UtcNow;

            await db.SaveChangesAsync();
            return Results.Ok(new { message = "Portfolio reset. Start a new session." });
        });

        group.MapGet("/history", async (ClaimsPrincipal user, AppDbContext db) =>
        {
            int userId = int.Parse(user.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            var sessions = await db.ArchivedSessions
                .Where(s => s.UserId == userId)
                .OrderByDescending(s => s.EndedAt)
                .Take(20)
                .ToListAsync();
            return Results.Ok(sessions);
        });
    }

    record CreatePortfolioRequest(long StartingGold);
}
