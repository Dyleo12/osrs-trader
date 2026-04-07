import { useState, useEffect } from 'react';
import { buyOption, getOptionQuote } from '../../lib/api';
import { useStore } from '../../lib/store';
import { formatGp, formatGpFull } from '../../lib/format';
import type { ItemPrice, OptionQuote } from '../../types';

interface OptionsPanelProps {
  item: ItemPrice | null;
  onDone: () => void;
}

const EXPIRY_OPTIONS = [
  { label: '24h', hours: 24 },
  { label: '72h', hours: 72 },
  { label: '7 days', hours: 168 },
];

export default function OptionsPanel({ item, onDone }: OptionsPanelProps) {
  const { portfolio, prices } = useStore();
  const [optionType, setOptionType] = useState<'call' | 'put'>('call');
  const [expiryHours, setExpiryHours] = useState(24);
  const [qty, setQty] = useState('1');
  const [strikeInput, setStrikeInput] = useState('');
  const [quote, setQuote] = useState<OptionQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const mid = item ? (prices[item.id]?.mid ?? item.mid) : 0;
  const strike = parseInt(strikeInput) || mid;
  const quantity = Math.max(1, parseInt(qty) || 1);

  useEffect(() => {
    if (!item || !mid) return;
    setStrikeInput(mid.toString());
  }, [item?.id, mid]);

  useEffect(() => {
    if (!item || !strike || !mid) return;
    const t = setTimeout(async () => {
      try {
        const res = await getOptionQuote(item.id, strike, expiryHours, optionType);
        setQuote(res.data);
      } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [item?.id, strike, expiryHours, optionType]);

  const handleBuy = async () => {
    if (!item) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await buyOption(item.id, strike, quantity, expiryHours, optionType);
      setResult({ ok: true, msg: `Option bought! Premium paid: ${formatGpFull(res.data.totalPremium)}` });
      onDone();
    } catch (err: any) {
      setResult({ ok: false, msg: err.response?.data?.error ?? 'Failed to buy option' });
    } finally {
      setLoading(false);
    }
  };

  if (!item) return (
    <div className="flex items-center justify-center h-full text-gray-600 text-sm">
      Select an item from the Market tab to trade options
    </div>
  );

  const totalPremium = quote ? quote.premium * quantity : 0;
  const breakeven = optionType === 'call'
    ? strike + (quote?.premium ?? 0)
    : strike - (quote?.premium ?? 0);

  const inTheMoney = optionType === 'call' ? mid > strike : mid < strike;
  const moneyness = inTheMoney ? 'ITM' : mid === strike ? 'ATM' : 'OTM';
  const moneynessColor = inTheMoney ? 'text-green-400' : 'text-gray-500';

  return (
    <div className="p-4 flex flex-col gap-4 overflow-y-auto h-full">
      {/* Item */}
      <div className="bg-gray-800 rounded-lg p-3 flex justify-between">
        <div>
          <div className="text-white font-semibold">{item.name}</div>
          <div className="text-xs text-gray-500">Spot: <span className="text-yellow-400 font-mono">{formatGp(mid)} gp</span></div>
        </div>
        {quote && (
          <div className="text-right text-xs">
            <div className="text-gray-500">Volatility</div>
            <div className="text-purple-400 font-mono">{(quote.vol * 100).toFixed(0)}%</div>
          </div>
        )}
      </div>

      {/* Call / Put */}
      <div className="flex gap-2">
        {(['call', 'put'] as const).map(t => (
          <button key={t} onClick={() => setOptionType(t)}
            className={`flex-1 py-2 rounded border text-sm font-medium transition-colors capitalize ${
              optionType === t
                ? t === 'call' ? 'bg-green-500/20 text-green-400 border-green-500/40' : 'bg-red-500/20 text-red-400 border-red-500/40'
                : 'border-gray-700 text-gray-500 hover:text-gray-300'
            }`}>
            {t === 'call' ? '▲ Call' : '▼ Put'}
          </button>
        ))}
      </div>

      <div className="bg-gray-800/50 rounded p-2 text-xs text-gray-400">
        {optionType === 'call'
          ? 'Right to BUY items at strike price. Profitable if price rises above strike + premium.'
          : 'Right to SELL items at strike price. Profitable if price falls below strike - premium.'}
      </div>

      {/* Strike price */}
      <div>
        <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">
          Strike Price (gp) — <span className={moneynessColor}>{moneyness}</span>
        </label>
        <input type="number" value={strikeInput} onChange={e => setStrikeInput(e.target.value)}
          className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-yellow-500" />
        <div className="flex gap-1 mt-1">
          {[-20, -10, 0, +10, +20].map(pct => (
            <button key={pct} onClick={() => setStrikeInput(Math.round(mid * (1 + pct / 100)).toString())}
              className="flex-1 text-xs py-0.5 bg-gray-800 hover:bg-gray-700 rounded text-gray-500">
              {pct === 0 ? 'ATM' : `${pct > 0 ? '+' : ''}${pct}%`}
            </button>
          ))}
        </div>
      </div>

      {/* Expiry */}
      <div>
        <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">Expiry</label>
        <div className="flex gap-2">
          {EXPIRY_OPTIONS.map(e => (
            <button key={e.hours} onClick={() => setExpiryHours(e.hours)}
              className={`flex-1 py-1.5 rounded border text-xs transition-colors ${
                expiryHours === e.hours
                  ? 'bg-purple-500/20 text-purple-400 border-purple-500/40'
                  : 'border-gray-700 text-gray-500 hover:text-gray-300'
              }`}>
              {e.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quantity */}
      <div>
        <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">Quantity</label>
        <div className="flex gap-2">
          <input type="number" value={qty} onChange={e => setQty(e.target.value)} min="1"
            className="flex-1 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-yellow-500" />
          {[1, 5, 10, 50].map(n => (
            <button key={n} onClick={() => setQty(String(n))}
              className="px-2 py-1 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded text-xs text-gray-400">
              {n}
            </button>
          ))}
        </div>
      </div>

      {/* Quote summary */}
      {quote && (
        <div className="bg-gray-800 rounded-lg p-3 space-y-1 text-sm">
          <div className="flex justify-between text-gray-400">
            <span>Premium/unit</span>
            <span className="font-mono text-purple-400">{formatGpFull(quote.premium)}</span>
          </div>
          <div className="flex justify-between text-gray-400">
            <span>Total premium</span>
            <span className="font-mono text-white">{formatGpFull(totalPremium)}</span>
          </div>
          <div className="flex justify-between text-gray-400">
            <span>Breakeven</span>
            <span className="font-mono text-yellow-400">{formatGpFull(breakeven)}</span>
          </div>
          <div className="border-t border-gray-700 pt-2 mt-2 grid grid-cols-2 gap-2 text-xs text-gray-500">
            <div>Δ Delta: <span className="text-white">{quote.greeks.delta.toFixed(3)}</span></div>
            <div>Γ Gamma: <span className="text-white">{quote.greeks.gamma.toFixed(5)}</span></div>
            <div>ν Vega: <span className="text-white">{quote.greeks.vega.toFixed(1)}</span></div>
            <div>Θ Theta: <span className="text-white">{quote.greeks.theta.toFixed(1)}/day</span></div>
          </div>
        </div>
      )}

      {result && (
        <div className={`text-sm p-3 rounded ${result.ok ? 'bg-green-900/30 text-green-400 border border-green-800/40' : 'bg-red-900/30 text-red-400 border border-red-800/40'}`}>
          {result.msg}
        </div>
      )}

      <button onClick={handleBuy} disabled={loading || !quote}
        className="w-full py-3 rounded font-medium text-sm transition-colors disabled:opacity-40 bg-purple-600 hover:bg-purple-500 text-white">
        {loading ? 'Processing...' : `Buy ${optionType === 'call' ? '▲ Call' : '▼ Put'} — ${formatGp(totalPremium)} gp`}
      </button>

      <div className="text-xs text-gray-600 text-center">
        Options are priced using the Black-Scholes model with live volatility
      </div>
    </div>
  );
}
