using OsrsTrader.Api.Services;

namespace OsrsTrader.Api.Endpoints;

public static class PriceEndpoints
{
    public static void MapPriceEndpoints(this WebApplication app)
    {
        app.MapGet("/api/prices", (PriceService prices) =>
        {
            var all = prices.GetAllPrices();
            var result = ItemRegistry.Items.DistinctBy(i => i.Id).Select(item =>
            {
                long mid = prices.GetMidPrice(item.Id);
                all.TryGetValue(item.Id, out var pd);
                return new
                {
                    item.Id,
                    item.Name,
                    item.Category,
                    High = pd?.High ?? 0,
                    Low = pd?.Low ?? 0,
                    Mid = mid
                };
            });
            return Results.Ok(result);
        });

        app.MapGet("/api/prices/{itemId}/history", (int itemId, PriceService prices) =>
        {
            if (!ItemRegistry.ItemIds.Contains(itemId)) return Results.NotFound();
            var history = prices.GetHistory(itemId);
            return Results.Ok(history);
        });

        app.MapGet("/api/prices/{itemId}", (int itemId, PriceService prices) =>
        {
            if (!ItemRegistry.ById.TryGetValue(itemId, out var item)) return Results.NotFound();
            long mid = prices.GetMidPrice(itemId);
            prices.GetAllPrices().TryGetValue(itemId, out var pd);
            double vol = prices.GetVolatility(itemId);
            return Results.Ok(new { item.Id, item.Name, item.Category, High = pd?.High ?? 0, Low = pd?.Low ?? 0, Mid = mid, Volatility = vol });
        });

        app.MapGet("/api/items", () => Results.Ok(ItemRegistry.Items.DistinctBy(i => i.Id)));
    }
}
