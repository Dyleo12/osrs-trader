namespace OsrsTrader.Api.Services;

public static class BlackScholes
{
    // Standard normal CDF
    private static double N(double x)
    {
        const double a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741;
        const double a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
        double sign = x < 0 ? -1 : 1;
        x = Math.Abs(x) / Math.Sqrt(2);
        double t = 1.0 / (1.0 + p * x);
        double y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.Exp(-x * x);
        return 0.5 * (1.0 + sign * y);
    }

    /// <summary>
    /// Calculate option premium in GP.
    /// </summary>
    /// <param name="spotPrice">Current item mid price in GP</param>
    /// <param name="strikePrice">Strike price in GP</param>
    /// <param name="timeToExpiryDays">Days until expiry</param>
    /// <param name="volatility">Annualised volatility (e.g. 0.5 = 50%)</param>
    /// <param name="isCall">True = call, false = put</param>
    /// <returns>Premium per unit in GP (minimum 1)</returns>
    public static long CalculatePremium(long spotPrice, long strikePrice, double timeToExpiryDays,
        double volatility, bool isCall)
    {
        if (spotPrice <= 0 || strikePrice <= 0 || timeToExpiryDays <= 0) return 1;

        double S = spotPrice;
        double K = strikePrice;
        double T = timeToExpiryDays / 365.0;
        double v = Math.Max(0.05, volatility);
        double r = 0; // risk-free rate = 0 (no GP bonds!)

        double d1 = (Math.Log(S / K) + (r + 0.5 * v * v) * T) / (v * Math.Sqrt(T));
        double d2 = d1 - v * Math.Sqrt(T);

        double price = isCall
            ? S * N(d1) - K * Math.Exp(-r * T) * N(d2)
            : K * Math.Exp(-r * T) * N(-d2) - S * N(-d1);

        return Math.Max(1, (long)Math.Round(price));
    }

    public static OptionGreeks CalculateGreeks(long spotPrice, long strikePrice,
        double timeToExpiryDays, double volatility, bool isCall)
    {
        double S = spotPrice;
        double K = strikePrice;
        double T = Math.Max(0.0001, timeToExpiryDays / 365.0);
        double v = Math.Max(0.05, volatility);

        double d1 = (Math.Log(S / K) + 0.5 * v * v * T) / (v * Math.Sqrt(T));
        double d2 = d1 - v * Math.Sqrt(T);

        double phi = Math.Exp(-0.5 * d1 * d1) / Math.Sqrt(2 * Math.PI);

        double delta = isCall ? N(d1) : N(d1) - 1;
        double gamma = phi / (S * v * Math.Sqrt(T));
        double vega = S * phi * Math.Sqrt(T) / 100; // per 1% vol change
        double theta = isCall
            ? (-S * phi * v / (2 * Math.Sqrt(T))) / 365
            : (-S * phi * v / (2 * Math.Sqrt(T))) / 365;

        return new OptionGreeks(
            Math.Round(delta, 4),
            Math.Round(gamma, 6),
            Math.Round(vega, 2),
            Math.Round(theta, 2)
        );
    }
}

public record OptionGreeks(double Delta, double Gamma, double Vega, double Theta);
