using Microsoft.AspNetCore.SignalR;
using OsrsTrader.Api.Services;

namespace OsrsTrader.Api.Hubs;

public class PriceHub : Hub
{
    public async Task SubscribeToItem(int itemId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, $"item-{itemId}");
    }

    public async Task UnsubscribeFromItem(int itemId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"item-{itemId}");
    }
}

public class PriceBroadcastService(IHubContext<PriceHub> hub, PriceService prices,
    ILogger<PriceBroadcastService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            await Task.Delay(TimeSpan.FromSeconds(5), ct);
            try
            {
                var all = prices.GetAllPrices();
                var payload = all.Values.Select(p => new
                {
                    p.Id,
                    p.High,
                    p.Low,
                    Mid = prices.GetMidPrice(p.Id)
                });
                await hub.Clients.All.SendAsync("PriceUpdate", payload, ct);
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Broadcast error");
            }
        }
    }
}
