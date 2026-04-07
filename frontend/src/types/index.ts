export interface User {
  username: string;
  token: string;
}

export interface Portfolio {
  id: number;
  startingGold: number;
  currentGold: number;
  positionsValue: number;
  totalValue: number;
  pnl: number;
  pnlPercent: number;
  createdAt: string;
  positions: Position[];
  shorts: ShortPosition[];
  options: OptionContract[];
  orders: Order[];
}

export interface Position {
  itemId: number;
  itemName: string;
  quantity: number;
  averageBuyPrice: number;
  currentPrice: number;
  value: number;
  pnl: number;
}

export interface ShortPosition {
  id: number;
  itemId: number;
  itemName: string;
  quantity: number;
  entryPrice: number;
  currentPrice: number;
  pnl: number;
  openedAt: string;
}

export interface OptionContract {
  id: number;
  itemId: number;
  itemName: string;
  optionType: 'Call' | 'Put';
  strikePrice: number;
  quantity: number;
  premiumPaid: number;
  expiresAt: string;
  currentPrice: number;
  intrinsicValue: number;
}

export interface Order {
  id: number;
  itemId: number;
  itemName: string;
  type: 'Limit' | 'StopLoss';
  side: 'Buy' | 'Sell';
  quantity: number;
  triggerPrice: number;
  createdAt: string;
}

export interface Trade {
  id: number;
  itemId: number;
  itemName: string;
  type: TradeType;
  quantity: number;
  pricePerItem: number;
  totalValue: number;
  goldBefore: number;
  goldAfter: number;
  notes?: string;
  executedAt: string;
  isArchived: boolean;
}

export type TradeType =
  | 'Buy' | 'Sell'
  | 'ShortOpen' | 'ShortClose'
  | 'OptionBuy' | 'OptionExercise' | 'OptionExpire'
  | 'LimitBuyFill' | 'LimitSellFill' | 'StopLossFill' | 'BorrowFee';

export interface ItemPrice {
  id: number;
  name: string;
  category: string;
  high: number;
  low: number;
  mid: number;
}

export interface PriceSnapshot {
  price: number;
  timestamp: string;
}

export interface OptionGreeks {
  delta: number;
  gamma: number;
  vega: number;
  theta: number;
}

export interface OptionQuote {
  mid: number;
  premium: number;
  vol: number;
  greeks: OptionGreeks;
}

export interface ArchivedSession {
  id: number;
  startingGold: number;
  finalGold: number;
  pnL: number;
  totalTrades: number;
  startedAt: string;
  endedAt: string;
}
