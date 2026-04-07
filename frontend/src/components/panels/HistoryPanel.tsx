import { useState, useEffect } from 'react';
import { getTradeHistory, getPortfolioHistory } from '../../lib/api';
import { formatGp, tradeTypeLabel, tradeTypeBg, pnlClass, pnlSign } from '../../lib/format';
import { format } from 'date-fns';
import type { Trade, ArchivedSession } from '../../types';

type HistoryTab = 'trades' | 'sessions';

export default function HistoryPanel() {
  const [tab, setTab] = useState<HistoryTab>('trades');
  const [trades, setTrades] = useState<Trade[]>([]);
  const [sessions, setSessions] = useState<ArchivedSession[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (tab === 'trades') {
      setLoading(true);
      getTradeHistory(page).then(r => {
        setTrades(r.data.trades);
        setTotal(r.data.total);
      }).finally(() => setLoading(false));
    } else {
      getPortfolioHistory().then(r => setSessions(r.data)).catch(() => {});
    }
  }, [tab, page]);

  return (
    <div className="flex flex-col h-full">
      {/* Tabs */}
      <div className="flex gap-1 p-3 border-b border-gray-800 shrink-0">
        {(['trades', 'sessions'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded text-xs capitalize transition-colors ${
              tab === t ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40' : 'text-gray-500 hover:text-gray-300'
            }`}>
            {t === 'trades' ? 'Trade Log' : 'Past Sessions'}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto">
        {tab === 'trades' ? (
          <>
            {loading && <div className="p-4 text-gray-600 text-sm text-center">Loading...</div>}
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-gray-900 border-b border-gray-800">
                <tr>
                  <th className="text-left px-3 py-2 text-gray-500 font-medium">Time</th>
                  <th className="text-left px-3 py-2 text-gray-500 font-medium">Type</th>
                  <th className="text-left px-3 py-2 text-gray-500 font-medium">Item</th>
                  <th className="text-right px-3 py-2 text-gray-500 font-medium">Qty</th>
                  <th className="text-right px-3 py-2 text-gray-500 font-medium">Price</th>
                  <th className="text-right px-3 py-2 text-gray-500 font-medium">Total</th>
                  <th className="text-right px-3 py-2 text-gray-500 font-medium">Balance</th>
                </tr>
              </thead>
              <tbody>
                {trades.map(trade => (
                  <tr key={trade.id} className="border-b border-gray-800/50 hover:bg-gray-800/40">
                    <td className="px-3 py-2 text-gray-600">{format(new Date(trade.executedAt), 'dd/MM HH:mm')}</td>
                    <td className="px-3 py-2">
                      <span className={`px-1.5 py-0.5 rounded text-xs ${tradeTypeBg(trade.type)}`}>
                        {tradeTypeLabel(trade.type)}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-white">{trade.itemName}</td>
                    <td className="px-3 py-2 text-right font-mono text-gray-300">{trade.quantity.toLocaleString()}</td>
                    <td className="px-3 py-2 text-right font-mono text-gray-300">{formatGp(trade.pricePerItem)}</td>
                    <td className={`px-3 py-2 text-right font-mono ${trade.totalValue >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {trade.totalValue >= 0 ? '+' : ''}{formatGp(trade.totalValue)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-gray-400">{formatGp(trade.goldAfter)}</td>
                  </tr>
                ))}
                {trades.length === 0 && !loading && (
                  <tr><td colSpan={7} className="px-3 py-8 text-center text-gray-600">No trades yet</td></tr>
                )}
              </tbody>
            </table>

            {/* Pagination */}
            {total > 50 && (
              <div className="flex justify-center items-center gap-3 p-3">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                  className="text-xs text-gray-500 hover:text-white disabled:opacity-30 px-2 py-1 border border-gray-700 rounded">
                  ← Prev
                </button>
                <span className="text-xs text-gray-500">Page {page} of {Math.ceil(total / 50)}</span>
                <button onClick={() => setPage(p => p + 1)} disabled={page >= Math.ceil(total / 50)}
                  className="text-xs text-gray-500 hover:text-white disabled:opacity-30 px-2 py-1 border border-gray-700 rounded">
                  Next →
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="p-4 space-y-3">
            {sessions.length === 0 && (
              <div className="text-center text-gray-600 text-sm py-8">No past sessions yet. Reset your portfolio to archive it.</div>
            )}
            {sessions.map(s => {
              const pnl = s.pnL;
              return (
                <div key={s.id} className="bg-gray-800 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <div className="text-xs text-gray-500">
                      {format(new Date(s.startedAt), 'dd MMM yyyy')} → {format(new Date(s.endedAt), 'dd MMM yyyy')}
                    </div>
                    <div className={`text-sm font-mono font-bold ${pnlClass(pnl)}`}>
                      {pnlSign(pnl)}{formatGp(pnl)} gp
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div>
                      <div className="text-gray-500">Started</div>
                      <div className="text-white font-mono">{formatGp(s.startingGold)}</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Ended</div>
                      <div className="text-white font-mono">{formatGp(s.finalGold)}</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Trades</div>
                      <div className="text-white">{s.totalTrades}</div>
                    </div>
                  </div>
                  <div className="mt-2 text-xs">
                    <span className={`${pnlClass(pnl)}`}>
                      {pnlSign(pnl)}{s.startingGold > 0 ? ((pnl / s.startingGold) * 100).toFixed(1) : '0'}% return
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
