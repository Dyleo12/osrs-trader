import { useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { getPriceHistory, getItemPrice } from '../../lib/api';
import { useStore } from '../../lib/store';
import { formatGp } from '../../lib/format';
import type { ItemPrice, PriceSnapshot } from '../../types';
import { format } from 'date-fns';

interface PriceChartProps {
  item: ItemPrice;
  onTrade?: () => void;
}

export default function PriceChart({ item, onTrade }: PriceChartProps) {
  const { prices } = useStore();
  const [history, setHistory] = useState<PriceSnapshot[]>([]);
  const [itemData, setItemData] = useState<ItemPrice>(item);

  const livePrice = prices[item.id];
  const mid = livePrice?.mid ?? itemData.mid;

  useEffect(() => {
    setItemData(item);
    getPriceHistory(item.id).then(r => setHistory(r.data)).catch(() => {});
    getItemPrice(item.id).then(r => setItemData(r.data)).catch(() => {});
  }, [item.id]);

  const chartData = history.map(h => ({
    time: format(new Date(h.timestamp), 'HH:mm'),
    price: h.price,
  }));

  const minPrice = chartData.length ? Math.min(...chartData.map(d => d.price)) * 0.995 : 0;
  const maxPrice = chartData.length ? Math.max(...chartData.map(d => d.price)) * 1.005 : 0;

  const priceChange = chartData.length >= 2
    ? mid - chartData[0].price : 0;
  const isUp = priceChange >= 0;

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-white font-bold text-lg">{item.name}</h2>
            <span className="text-xs text-gray-600 bg-gray-800 px-2 py-0.5 rounded">{item.category}</span>
          </div>
          <div className="flex items-baseline gap-3 mt-1">
            <span className="text-2xl font-mono font-bold text-white">{formatGp(mid)} gp</span>
            {chartData.length >= 2 && (
              <span className={`text-sm font-mono ${isUp ? 'text-green-400' : 'text-red-400'}`}>
                {isUp ? '▲' : '▼'} {formatGp(Math.abs(priceChange))} ({((priceChange / (mid - priceChange)) * 100).toFixed(2)}%)
              </span>
            )}
          </div>
        </div>
        <div className="text-right text-xs text-gray-500 space-y-1">
          <div>Buy: <span className="text-green-400 font-mono">{formatGp(livePrice?.high ?? item.high)}</span></div>
          <div>Sell: <span className="text-red-400 font-mono">{formatGp(livePrice?.low ?? item.low)}</span></div>
          {(itemData as any).volatility != null && (
            <div>Vol: <span className="text-yellow-400 font-mono">{((itemData as any).volatility * 100).toFixed(0)}%</span></div>
          )}
        </div>
      </div>

      {/* Chart */}
      <div className="h-48">
        {chartData.length > 1 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={`grad-${item.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={isUp ? '#4ade80' : '#f87171'} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={isUp ? '#4ade80' : '#f87171'} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
              <XAxis dataKey="time" tick={{ fill: '#6b7280', fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis domain={[minPrice, maxPrice]} tick={{ fill: '#6b7280', fontSize: 10 }} tickLine={false} axisLine={false}
                tickFormatter={v => formatGp(v)} width={60} />
              <Tooltip
                contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '6px' }}
                labelStyle={{ color: '#9ca3af', fontSize: 11 }}
                formatter={(v: number) => [`${v.toLocaleString()} gp`, 'Price']}
                itemStyle={{ color: '#facc15' }}
              />
              <Area type="monotone" dataKey="price" stroke={isUp ? '#4ade80' : '#f87171'}
                strokeWidth={2} fill={`url(#grad-${item.id})`} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-gray-600 text-sm">
            {history.length === 0 ? 'Collecting price history...' : 'Not enough data for chart'}
          </div>
        )}
      </div>

      {onTrade && (
        <button onClick={onTrade}
          className="w-full bg-yellow-500/10 hover:bg-yellow-500/20 border border-yellow-500/30 text-yellow-400 text-sm py-2 rounded transition-colors">
          Trade this item →
        </button>
      )}
    </div>
  );
}
