import { useEffect, useState } from 'react';
import { getPrices } from '../../lib/api';
import { useStore } from '../../lib/store';
import { formatGp } from '../../lib/format';
import type { ItemPrice } from '../../types';

const CATEGORIES = ['All', 'Runes', 'Herbs', 'Potions', 'Ores', 'Bars', 'Logs', 'Planks', 'Food', 'Gear', 'Seeds', 'Tools'];

interface MarketPanelProps {
  onSelectItem: (item: ItemPrice) => void;
}

export default function MarketPanel({ onSelectItem }: MarketPanelProps) {
  const { prices } = useStore();
  const [items, setItems] = useState<ItemPrice[]>([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    getPrices().then(r => setItems(r.data)).catch(() => {});
  }, []);

  const merged = items.map(item => ({
    ...item,
    mid: prices[item.id]?.mid ?? item.mid,
    high: prices[item.id]?.high ?? item.high,
    low: prices[item.id]?.low ?? item.low,
  }));

  const filtered = merged
    .filter(i => category === 'All' || i.category === category)
    .filter(i => !search || i.name.toLowerCase().includes(search.toLowerCase()))
    .filter(i => i.mid > 0);

  return (
    <div className="flex flex-col h-full">
      {/* Filters */}
      <div className="p-3 border-b border-gray-800 space-y-2 shrink-0">
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search items..."
          className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-1.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-yellow-500"
        />
        <div className="flex gap-1 flex-wrap">
          {CATEGORIES.map(c => (
            <button key={c} onClick={() => setCategory(c)}
              className={`px-2 py-0.5 rounded text-xs transition-colors ${
                category === c ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40' : 'text-gray-500 hover:text-gray-300'
              }`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-y-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-gray-900 border-b border-gray-800">
            <tr>
              <th className="text-left px-3 py-2 text-gray-500 font-medium">Item</th>
              <th className="text-right px-3 py-2 text-gray-500 font-medium">Buy</th>
              <th className="text-right px-3 py-2 text-gray-500 font-medium">Sell</th>
              <th className="text-right px-3 py-2 text-gray-500 font-medium">Mid</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(item => (
              <tr key={item.id} onClick={() => onSelectItem(item)}
                className="border-b border-gray-800/50 hover:bg-gray-800/60 cursor-pointer transition-colors">
                <td className="px-3 py-2">
                  <div className="text-white font-medium">{item.name}</div>
                  <div className="text-gray-600 text-xs">{item.category}</div>
                </td>
                <td className="px-3 py-2 text-right text-green-400 font-mono">{formatGp(item.high)}</td>
                <td className="px-3 py-2 text-right text-red-400 font-mono">{formatGp(item.low)}</td>
                <td className="px-3 py-2 text-right text-yellow-400 font-mono font-medium">{formatGp(item.mid)}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={4} className="px-3 py-8 text-center text-gray-600 text-sm">No items found</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
