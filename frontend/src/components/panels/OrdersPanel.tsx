import { useState, useEffect } from 'react';
import { cancelOrder } from '../../lib/api';
import { useStore } from '../../lib/store';
import { formatGp } from '../../lib/format';
import { format } from 'date-fns';

interface OrdersPanelProps {
  onRefresh: () => void;
}

export default function OrdersPanel({ onRefresh }: OrdersPanelProps) {
  const { portfolio, prices } = useStore();
  const orders = portfolio?.orders ?? [];

  const handleCancel = async (id: number) => {
    await cancelOrder(id);
    onRefresh();
  };

  if (orders.length === 0) return (
    <div className="flex flex-col items-center justify-center h-full text-gray-600 text-sm gap-2">
      <div className="text-2xl">📋</div>
      <div>No pending orders</div>
      <div className="text-xs text-gray-700">Use the Trade tab to place limit orders and stop losses</div>
    </div>
  );

  return (
    <div className="p-4 flex flex-col gap-3 overflow-y-auto">
      <h3 className="text-xs text-gray-500 uppercase tracking-wider">Active Orders ({orders.length})</h3>
      {orders.map(order => {
        const mid = prices[order.itemId]?.mid ?? 0;
        const distancePct = mid > 0 ? ((order.triggerPrice - mid) / mid * 100) : null;
        return (
          <div key={order.id} className="bg-gray-800 rounded-lg p-3">
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                    order.type === 'StopLoss' ? 'bg-red-900/60 text-red-300' :
                    order.side === 'Buy' ? 'bg-green-900/60 text-green-300' : 'bg-red-900/60 text-red-300'
                  }`}>
                    {order.type === 'StopLoss' ? 'STOP LOSS' : `LIMIT ${order.side.toUpperCase()}`}
                  </span>
                  <span className="text-white text-sm font-medium">{order.itemName}</span>
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {order.quantity.toLocaleString()}x at <span className="text-yellow-400 font-mono">{formatGp(order.triggerPrice)} gp</span>
                  {distancePct !== null && (
                    <span className={`ml-2 ${Math.abs(distancePct) < 5 ? 'text-yellow-400' : 'text-gray-600'}`}>
                      ({distancePct > 0 ? '+' : ''}{distancePct.toFixed(1)}% from mid)
                    </span>
                  )}
                </div>
              </div>
              <button onClick={() => handleCancel(order.id)}
                className="text-xs text-red-400 hover:text-red-300 border border-red-800/40 px-2 py-1 rounded hover:bg-red-900/20 transition-colors">
                Cancel
              </button>
            </div>
            <div className="text-xs text-gray-600 mt-1">
              Placed {format(new Date(order.createdAt), 'dd MMM HH:mm')}
              {mid > 0 && <span className="ml-2">Current: {formatGp(mid)}</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
