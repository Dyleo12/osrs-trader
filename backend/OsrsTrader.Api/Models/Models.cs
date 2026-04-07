using System.Text.Json.Serialization;

namespace OsrsTrader.Api.Models;

public class User
{
    public int Id { get; set; }
    public string Username { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public List<Portfolio> Portfolios { get; set; } = [];
}

public class Portfolio
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public long StartingGold { get; set; }
    public long CurrentGold { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ResetAt { get; set; }
    public List<Position> Positions { get; set; } = [];
    public List<Trade> Trades { get; set; } = [];
    [JsonIgnore]
    public List<Order> Orders { get; set; } = [];
    public List<OptionContract> Options { get; set; } = [];
    public List<ShortPosition> Shorts { get; set; } = [];
}

public class Position
{
    public int Id { get; set; }
    public int PortfolioId { get; set; }
    public Portfolio Portfolio { get; set; } = null!;
    public int ItemId { get; set; }
    public string ItemName { get; set; } = "";
    public long Quantity { get; set; }
    public long AverageBuyPrice { get; set; }
    public DateTime OpenedAt { get; set; } = DateTime.UtcNow;
}

public class Trade
{
    public int Id { get; set; }
    public int PortfolioId { get; set; }
    public Portfolio Portfolio { get; set; } = null!;
    public int ItemId { get; set; }
    public string ItemName { get; set; } = "";
    public TradeType Type { get; set; }
    public long Quantity { get; set; }
    public long PricePerItem { get; set; }
    public long TotalValue { get; set; }
    public long GoldBefore { get; set; }
    public long GoldAfter { get; set; }
    public string? Notes { get; set; }
    public DateTime ExecutedAt { get; set; } = DateTime.UtcNow;
    public bool IsArchived { get; set; } = false;
}

public enum TradeType
{
    Buy, Sell, ShortOpen, ShortClose, OptionBuy, OptionExercise, OptionExpire,
    LimitBuyFill, LimitSellFill, StopLossFill, BorrowFee
}

public class Order
{
    public int Id { get; set; }
    public int PortfolioId { get; set; }
    [JsonIgnore]
    public Portfolio Portfolio { get; set; } = null!;
    public int ItemId { get; set; }
    public string ItemName { get; set; } = "";
    public OrderType Type { get; set; }
    public OrderSide Side { get; set; }
    public long Quantity { get; set; }
    public long TriggerPrice { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? FilledAt { get; set; }
}

public enum OrderType { Limit, StopLoss }
public enum OrderSide { Buy, Sell }

public class ShortPosition
{
    public int Id { get; set; }
    public int PortfolioId { get; set; }
    public Portfolio Portfolio { get; set; } = null!;
    public int ItemId { get; set; }
    public string ItemName { get; set; } = "";
    public long Quantity { get; set; }
    public long EntryPrice { get; set; }
    public long CollateralHeld { get; set; }
    public bool IsOpen { get; set; } = true;
    public DateTime OpenedAt { get; set; } = DateTime.UtcNow;
    public DateTime LastFeeAt { get; set; } = DateTime.UtcNow;
    public DateTime? ClosedAt { get; set; }
}

public class OptionContract
{
    public int Id { get; set; }
    public int PortfolioId { get; set; }
    public Portfolio Portfolio { get; set; } = null!;
    public int ItemId { get; set; }
    public string ItemName { get; set; } = "";
    public OptionType OptionType { get; set; }
    public long StrikePrice { get; set; }
    public long Quantity { get; set; }
    public long PremiumPaid { get; set; }
    public DateTime ExpiresAt { get; set; }
    public bool IsOpen { get; set; } = true;
    public DateTime OpenedAt { get; set; } = DateTime.UtcNow;
}

public enum OptionType { Call, Put }

public class ArchivedSession
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public long StartingGold { get; set; }
    public long FinalGold { get; set; }
    public long PnL { get; set; }
    public int TotalTrades { get; set; }
    public DateTime StartedAt { get; set; }
    public DateTime EndedAt { get; set; } = DateTime.UtcNow;
}
