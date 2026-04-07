import { useState } from 'react';
import { resetPortfolio } from '../../lib/api';
import { useStore } from '../../lib/store';
import { formatGp, pnlClass, pnlSign } from '../../lib/format';
import { format } from 'date-fns';
import type { ItemPrice } from '../../types';

interface PortfolioPanelProps {
  onSelectItem: (item: ItemPrice) => void;
  onRefresh: () => void;
}

export default function PortfolioPanel({ onSelectItem, onRefresh }: PortfolioPanelProps) {
  const { portfolio, prices } = useStore();
  const [resetting, setResetting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!portfolio) return (
    <div className="flex items-center justify-center h-full text-gray-600 text-sm">No active portfolio</div>
  );

  const handleReset = async () => {
    if (!confirmReset) { setConfirmReset(true); return; }
    setResetting(true);
    try {
      await resetPortfolio();
      onRefresh();
    } finally {
      setResetting(false);
      setConfirmReset(false);
    }
  };

  const totalValue = portfolio.currentGold + portfolio.positionsValue;
  const pnlPct = portfolio.pnlPercent;

  return (
    <div className="p-4 flex flex-col gap-4 overflow-y-auto">
      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-gray-800 rounded-lg p-3">
          <div className="text-xs text-gray-500 mb-1">Cash</div>
          <div className="text-white font-mono font-bold">{formatGp(portfolio.currentGold)} gp</div>
        </div>
        <div className="bg-gray-800 rounded-lg p-3">
          <div className="text-xs text-gray-500 mb-1">Holdings</div>
          <div className="text-white font-mono font-bold">{formatGp(portfolio.positionsValue)} gp</div>
        </div>
        <div className="bg-gray-800 rounded-lg p-3">
          <div className="text-xs text-gray-500 mb-1">Total Value</div>
          <div className="text-yellow-400 font-mono font-bold">{formatGp(totalValue)} gp</div>
        </div>
        <div className="bg-gray-800 rounded-lg p-3">
          <div className="text-xs text-gray-500 mb-1">P&L</div>
          <div className={`font-mono font-bold ${pnlClass(portfolio.pnl)}`}>
            {pnlSign(portfolio.pnl)}{formatGp(portfolio.pnl)} ({pnlSign(pnlPct)}{pnlPct.toFixed(1)}%)
          </div>
        </div>
      </div>

      {/* Positions */}
      {portfolio.positions.length > 0 && (
        <div>
          <h3 className="text-xs text-gray-500 uppercase tracking-wider mb-2">Long Positions</h3>
          <div className="space-y-1">
            {portfolio.positions.map(pos => {
              const live = prices[pos.itemId]?.mid ?? pos.currentPrice;
              const pnl = (live - pos.averageBuyPrice) * pos.quantity;
              return (
                <div key={pos.itemId}
                  className="bg-gray-800 rounded p-3 text-sm cursor-pointer hover:bg-gray-700 transition-colors"
                  onClick={() => {
                    const item = { id: pos.itemId, name: pos.itemName, category: '', high: pos.currentPrice, low: pos.currentPrice, mid: pos.currentPrice };
                    onSelectItem(item);
                  }}>
                  <div className="flex justify-between items-center">
                    <span className="text-white font-medium">{pos.itemName}</span>
                    <span className={`font-mono text-xs ${pnlClass(pnl)}`}>{pnlSign(pnl)}{formatGp(pnl)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>{pos.quantity.toLocaleString()}x @ {formatGp(pos.averageBuyPrice)}</span>
                    <span>Now: {formatGp(live)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Shorts */}
      {portfolio.shorts.length > 0 && (
        <div>
          <h3 className="text-xs text-gray-500 uppercase tracking-wider mb-2">Short Positions</h3>
          <div className="space-y-1">
            {portfolio.shorts.map(s => (
              <div key={s.id}
              className="bg-gray-800 rounded p-3 text-sm border-l-2 border-orange-500/50 cursor-pointer hover:bg-gray-700 transition-colors"
              onClick={() => {
                const item = { id: s.itemId, name: s.itemName, category: '', high: s.currentPrice, low: s.currentPrice, mid: s.currentPrice };
                onSelectItem(item);
              }}>
                <div className="flex justify-between items-center">
                  <span className="text-white font-medium">{s.itemName}</span>
                  <span className={`font-mono text-xs ${pnlClass(s.pnl)}`}>{pnlSign(s.pnl)}{formatGp(s.pnl)}</span>
                </div>
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>{s.quantity.toLocaleString()}x short @ {formatGp(s.entryPrice)}</span>
                  <span>Now: {formatGp(prices[s.itemId]?.mid ?? s.currentPrice)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Options */}
      {portfolio.options.length > 0 && (
        <div>
          <h3 className="text-xs text-gray-500 uppercase tracking-wider mb-2">Options</h3>
          <div className="space-y-1">
            {portfolio.options.map(o => {
              const timeLeft = new Date(o.expiresAt).getTime() - Date.now();
              const hoursLeft = Math.max(0, timeLeft / 3600000);
              return (
                <div key={o.id} className="bg-gray-800 rounded p-3 text-sm border-l-2 border-purple-500/50">
                  <div className="flex justify-between items-center">
                    <span className="text-white font-medium">
                      {o.itemName} {o.optionType.toUpperCase()}
                    </span>
                    <span className="text-xs text-gray-500">{hoursLeft.toFixed(0)}h left</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>Strike: {formatGp(o.strikePrice)} | Qty: {o.quantity}</span>
                    <span>Paid: {formatGp(o.premiumPaid)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Session info */}
      <div className="bg-gray-800/50 rounded p-3 text-xs text-gray-500">
        <div className="flex justify-between">
          <span>Started</span>
          <span>{format(new Date(portfolio.createdAt), 'dd MMM yyyy HH:mm')}</span>
        </div>
        <div className="flex justify-between mt-1">
          <span>Starting capital</span>
          <span>{formatGp(portfolio.startingGold)} gp</span>
        </div>
      </div>

      {/* Reset */}
      <button onClick={handleReset} disabled={resetting}
        className={`w-full py-2 rounded text-sm border transition-colors ${
          confirmReset
            ? 'bg-red-600 hover:bg-red-500 text-white border-red-600'
            : 'bg-transparent hover:bg-red-900/20 text-red-400 border-red-800/40'
        }`}>
        {resetting ? 'Resetting...' : confirmReset ? '⚠ Confirm Reset (irreversible)' : 'Reset Portfolio'}
      </button>
      {confirmReset && (
        <button onClick={() => setConfirmReset(false)} className="text-xs text-gray-500 hover:text-gray-300 text-center">
          Cancel
        </button>
      )}
    </div>
  );
}
