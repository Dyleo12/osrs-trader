import { useState } from 'react';
import { spotBuy, spotSell, openShort, closeShort, placeOrder } from '../../lib/api';
import { useStore } from '../../lib/store';
import { formatGp, formatGpFull } from '../../lib/format';
import type { ItemPrice } from '../../types';

interface TradePanelProps {
  item: ItemPrice | null;
  onDone: () => void;
}

type Mode = 'buy' | 'sell' | 'short' | 'limit' | 'stoploss';

export default function TradePanel({ item, onDone }: TradePanelProps) {
  const { portfolio, prices } = useStore();
  const [mode, setMode] = useState<Mode>('buy');
  const [qty, setQty] = useState('1');
  const [price, setPrice] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  if (!item) return (
    <div className="flex items-center justify-center h-full text-gray-600 text-sm">
      Select an item from the Market tab to trade
    </div>
  );

  const mid = prices[item.id]?.mid ?? item.mid;
  const quantity = Math.max(1, parseInt(qty) || 1);
  const triggerPrice = parseInt(price) || mid;
  const totalCost = mid * quantity;
  const pos = portfolio?.positions.find(p => p.itemId === item.id);
  const shorts = portfolio?.shorts.filter(s => s.itemId === item.id) ?? [];

  const execute = async () => {
    setLoading(true);
    setResult(null);
    try {
      let res: any;
      if (mode === 'buy') res = await spotBuy(item.id, quantity);
      else if (mode === 'sell') res = await spotSell(item.id, quantity);
      else if (mode === 'short') res = await openShort(item.id, quantity);
      else if (mode === 'limit' || mode === 'stoploss') {
        const orderType = mode === 'limit' ? 'limit' : 'stoploss';
        const side = mode === 'limit' ? 'buy' : 'sell';
        res = await placeOrder(item.id, quantity, triggerPrice, orderType, side);
      }
      setResult({ ok: true, msg: res.data.message ?? 'Order executed' });
      onDone();
    } catch (err: any) {
      setResult({ ok: false, msg: err.response?.data?.error ?? 'Trade failed' });
    } finally {
      setLoading(false);
    }
  };

  const MODES: { key: Mode; label: string; color: string }[] = [
    { key: 'buy', label: 'Buy', color: 'green' },
    { key: 'sell', label: 'Sell', color: 'red' },
    { key: 'short', label: 'Short', color: 'orange' },
    { key: 'limit', label: 'Limit', color: 'blue' },
    { key: 'stoploss', label: 'Stop Loss', color: 'yellow' },
  ];

  const modeColors: Record<string, string> = {
    green: 'bg-green-500/20 text-green-400 border-green-500/40',
    red: 'bg-red-500/20 text-red-400 border-red-500/40',
    orange: 'bg-orange-500/20 text-orange-400 border-orange-500/40',
    blue: 'bg-blue-500/20 text-blue-400 border-blue-500/40',
    yellow: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40',
  };

  return (
    <div className="p-4 flex flex-col gap-4 overflow-y-auto">
      {/* Item header */}
      <div className="bg-gray-800 rounded-lg p-3 flex justify-between items-center">
        <div>
          <div className="text-white font-semibold">{item.name}</div>
          <div className="text-xs text-gray-500">{item.category}</div>
        </div>
        <div className="text-right">
          <div className="text-yellow-400 font-mono font-bold">{formatGp(mid)} gp</div>
          {pos && <div className="text-xs text-gray-500">Holding: {pos.quantity.toLocaleString()}</div>}
        </div>
      </div>

      {/* Mode tabs */}
      <div className="grid grid-cols-5 gap-1">
        {MODES.map(m => (
          <button key={m.key} onClick={() => setMode(m.key)}
            className={`py-1.5 text-xs rounded border transition-colors ${
              mode === m.key ? modeColors[m.color] + ' border' : 'border-gray-700 text-gray-500 hover:text-gray-300'
            }`}>
            {m.label}
          </button>
        ))}
      </div>

      {/* Mode descriptions */}
      {mode === 'short' && (
        <div className="bg-orange-900/20 border border-orange-800/40 rounded p-2 text-xs text-orange-300">
          Borrow & sell items now, buy back later at a lower price. Requires 150% collateral. Daily borrow fee: 0.5%.
          Margin call at 80% loss.
        </div>
      )}
      {mode === 'limit' && (
        <div className="bg-blue-900/20 border border-blue-800/40 rounded p-2 text-xs text-blue-300">
          Buy order will execute automatically when price drops to or below your target price.
        </div>
      )}
      {mode === 'stoploss' && (
        <div className="bg-yellow-900/20 border border-yellow-800/40 rounded p-2 text-xs text-yellow-300">
          Sell order will execute automatically when price drops to or below your stop price. Protects against losses.
        </div>
      )}

      {/* Inputs */}
      <div className="space-y-3">
        <div>
          <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">Quantity</label>
          <div className="flex gap-2">
            <input type="number" value={qty} onChange={e => setQty(e.target.value)} min="1"
              className="flex-1 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-yellow-500" />
            {[1, 10, 100, 1000].map(n => (
              <button key={n} onClick={() => setQty(String(n))}
                className="px-2 py-1 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded text-xs text-gray-400">
                {n}
              </button>
            ))}
          </div>
        </div>

        {(mode === 'limit' || mode === 'stoploss') && (
          <div>
            <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">
              {mode === 'limit' ? 'Buy at price (gp)' : 'Stop at price (gp)'}
            </label>
            <input type="number" value={price} onChange={e => setPrice(e.target.value)}
              placeholder={mid.toString()}
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-yellow-500" />
          </div>
        )}
      </div>

      {/* Cost summary */}
      <div className="bg-gray-800 rounded p-3 text-sm space-y-1">
        {mode === 'buy' && (
          <>
            <div className="flex justify-between text-gray-400"><span>Cost</span><span className="font-mono text-white">{formatGpFull(totalCost)}</span></div>
            <div className="flex justify-between text-gray-400"><span>Balance after</span>
              <span className={`font-mono ${(portfolio?.currentGold ?? 0) - totalCost < 0 ? 'text-red-400' : 'text-white'}`}>
                {formatGpFull((portfolio?.currentGold ?? 0) - totalCost)}
              </span>
            </div>
          </>
        )}
        {mode === 'sell' && (
          <>
            <div className="flex justify-between text-gray-400"><span>Proceeds</span><span className="font-mono text-green-400">{formatGpFull(totalCost)}</span></div>
            {pos && <div className="flex justify-between text-gray-400"><span>P&L estimate</span>
              <span className={`font-mono ${(mid - pos.averageBuyPrice) * quantity >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {formatGpFull((mid - pos.averageBuyPrice) * quantity)}
              </span>
            </div>}
          </>
        )}
        {mode === 'short' && (
          <>
            <div className="flex justify-between text-gray-400"><span>Collateral (150%)</span><span className="font-mono text-orange-400">{formatGpFull(Math.ceil(totalCost * 1.5))}</span></div>
            <div className="flex justify-between text-gray-400"><span>Sale proceeds</span><span className="font-mono text-white">{formatGpFull(totalCost)}</span></div>
          </>
        )}
        {(mode === 'limit' || mode === 'stoploss') && (
          <div className="flex justify-between text-gray-400"><span>Trigger price</span><span className="font-mono text-white">{formatGpFull(triggerPrice)}</span></div>
        )}
        <div className="flex justify-between text-gray-500 pt-1 border-t border-gray-700">
          <span>Available gold</span><span className="font-mono">{formatGpFull(portfolio?.currentGold ?? 0)}</span>
        </div>
      </div>

      {/* Open shorts list */}
      {shorts.length > 0 && (
        <div>
          <div className="text-xs text-gray-500 mb-2 uppercase tracking-wider">Open Shorts</div>
          {shorts.map(s => (
            <div key={s.id} className="bg-gray-800 rounded p-2 flex justify-between items-center mb-1">
              <div className="text-xs">
                <span className="text-orange-400">{s.quantity.toLocaleString()}x</span>
                <span className="text-gray-400 ml-2">@ {formatGp(s.entryPrice)}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs font-mono ${s.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {s.pnl >= 0 ? '+' : ''}{formatGp(s.pnl)}
                </span>
                <button onClick={async () => { await closeShort(s.id); onDone(); }}
                  className="text-xs bg-red-900/40 text-red-400 border border-red-800/40 px-2 py-0.5 rounded hover:bg-red-900/60">
                  Close
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {result && (
        <div className={`text-sm p-3 rounded ${result.ok ? 'bg-green-900/30 text-green-400 border border-green-800/40' : 'bg-red-900/30 text-red-400 border border-red-800/40'}`}>
          {result.msg}
        </div>
      )}

      <button onClick={execute} disabled={loading}
        className={`w-full py-3 rounded font-medium text-sm transition-colors disabled:opacity-40 ${
          mode === 'buy' ? 'bg-green-600 hover:bg-green-500 text-white' :
          mode === 'sell' ? 'bg-red-600 hover:bg-red-500 text-white' :
          mode === 'short' ? 'bg-orange-600 hover:bg-orange-500 text-white' :
          'bg-blue-600 hover:bg-blue-500 text-white'
        }`}>
        {loading ? 'Processing...' : `Confirm ${mode.charAt(0).toUpperCase() + mode.slice(1)}`}
      </button>
    </div>
  );
}
