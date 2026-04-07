using System.Collections.Concurrent;
using System.Text.Json;

namespace OsrsTrader.Api.Services;

public record PriceData(int Id, long High, long Low, long HighTime, long LowTime);
public record PriceSnapshot(long Price, DateTime Timestamp);

public class PriceService(ILogger<PriceService> logger, IHttpClientFactory httpFactory) : BackgroundService
{
    private readonly ConcurrentDictionary<int, PriceData> _latest = new();
    private readonly ConcurrentDictionary<int, List<PriceSnapshot>> _history = new();
    private const int MaxHistoryPoints = 1440; // 24h at 1min intervals
    private const string BaseUrl = "https://prices.runescape.wiki/api/v1/osrs";

    public PriceData? GetPrice(int itemId) => _latest.GetValueOrDefault(itemId);

    public IReadOnlyDictionary<int, PriceData> GetAllPrices() => _latest;

    public List<PriceSnapshot> GetHistory(int itemId) =>
        _history.TryGetValue(itemId, out var h) ? [.. h] : [];

    public long GetMidPrice(int itemId)
    {
        if (_latest.TryGetValue(itemId, out var p) && p.High > 0 && p.Low > 0)
            return (p.High + p.Low) / 2;
        if (_latest.TryGetValue(itemId, out var p2) && p2.High > 0)
            return p2.High;
        return 0;
    }

    public double GetVolatility(int itemId, int hours = 24)
    {
        if (!_history.TryGetValue(itemId, out var hist) || hist.Count < 2)
            return 0.3; // default 30% vol if no history

        var cutoff = DateTime.UtcNow.AddHours(-hours);
        var prices = hist.Where(h => h.Timestamp >= cutoff).Select(h => (double)h.Price).ToList();
        if (prices.Count < 2) return 0.3;

        var returns = new List<double>();
        for (int i = 1; i < prices.Count; i++)
            if (prices[i - 1] > 0)
                returns.Add(Math.Log(prices[i] / prices[i - 1]));

        if (returns.Count == 0) return 0.3;
        double mean = returns.Average();
        double variance = returns.Sum(r => Math.Pow(r - mean, 2)) / returns.Count;
        double stdDev = Math.Sqrt(variance);
        // annualise from per-minute to per-year (525600 minutes/year)
        return Math.Max(0.05, Math.Min(5.0, stdDev * Math.Sqrt(525600)));
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        logger.LogInformation("Price service starting — polling OSRS Wiki GE API");
        while (!ct.IsCancellationRequested)
        {
            await PollPricesAsync();
            await Task.Delay(TimeSpan.FromSeconds(60), ct);
        }
    }

    private async Task PollPricesAsync()
    {
        try
        {
            var client = httpFactory.CreateClient("GE");
            var resp = await client.GetAsync($"{BaseUrl}/latest");
            if (!resp.IsSuccessStatusCode) { logger.LogWarning("GE API returned {code}", resp.StatusCode); return; }

            var json = await resp.Content.ReadAsStringAsync();
            using var doc = JsonDocument.Parse(json);
            var data = doc.RootElement.GetProperty("data");
            var now = DateTime.UtcNow;

            foreach (var prop in data.EnumerateObject())
            {
                if (!int.TryParse(prop.Name, out int id)) continue;
                if (!ItemRegistry.ItemIds.Contains(id)) continue;

                long high = 0, low = 0, ht = 0, lt = 0;
                if (prop.Value.TryGetProperty("high", out var hEl) && hEl.ValueKind != JsonValueKind.Null)
                    high = hEl.GetInt64();
                if (prop.Value.TryGetProperty("low", out var lEl) && lEl.ValueKind != JsonValueKind.Null)
                    low = lEl.GetInt64();
                if (prop.Value.TryGetProperty("highTime", out var htEl) && htEl.ValueKind != JsonValueKind.Null)
                    ht = htEl.GetInt64();
                if (prop.Value.TryGetProperty("lowTime", out var ltEl) && ltEl.ValueKind != JsonValueKind.Null)
                    lt = ltEl.GetInt64();

                var pd = new PriceData(id, high, low, ht, lt);
                _latest[id] = pd;

                long mid = high > 0 && low > 0 ? (high + low) / 2 : high > 0 ? high : low;
                if (mid > 0)
                {
                    _history.GetOrAdd(id, _ => []).Add(new PriceSnapshot(mid, now));
                    if (_history[id].Count > MaxHistoryPoints)
                        _history[id].RemoveAt(0);
                }
            }

            logger.LogInformation("Prices updated for {count} items at {time}", _latest.Count, now);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Failed to poll GE prices");
        }
    }
}
