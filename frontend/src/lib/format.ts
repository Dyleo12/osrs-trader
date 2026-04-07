export function formatGp(value: number): string {
  const abs = Math.abs(value);
  if (value == null) return "0";
  if (abs >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return value.toLocaleString();
}

export function formatGpFull(value: number): string {
  return value.toLocaleString() + ' gp';
}

export function pnlClass(value: number): string {
  if (value > 0) return 'text-green-400';
  if (value < 0) return 'text-red-400';
  return 'text-gray-400';
}

export function pnlSign(value: number): string {
  return value >= 0 ? '+' : '';
}

export function tradeTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    Buy: 'BUY', Sell: 'SELL',
    ShortOpen: 'SHORT ↓', ShortClose: 'COVER ↑',
    OptionBuy: 'OPTION', OptionExercise: 'EXERCISED', OptionExpire: 'EXPIRED',
    LimitBuyFill: 'LIMIT BUY', LimitSellFill: 'LIMIT SELL',
    StopLossFill: 'STOP LOSS', BorrowFee: 'BORROW FEE',
  };
  return labels[type] ?? type;
}

export function tradeTypeBg(type: string): string {
  const map: Record<string, string> = {
    Buy: 'bg-green-900/60 text-green-300',
    LimitBuyFill: 'bg-green-900/60 text-green-300',
    Sell: 'bg-red-900/60 text-red-300',
    LimitSellFill: 'bg-red-900/60 text-red-300',
    StopLossFill: 'bg-red-900/60 text-red-300',
    ShortOpen: 'bg-orange-900/60 text-orange-300',
    ShortClose: 'bg-yellow-900/60 text-yellow-300',
    OptionBuy: 'bg-purple-900/60 text-purple-300',
    OptionExercise: 'bg-purple-900/60 text-purple-300',
    OptionExpire: 'bg-gray-700/60 text-gray-400',
    BorrowFee: 'bg-gray-700/60 text-gray-400',
  };
  return map[type] ?? 'bg-gray-700 text-gray-300';
}
