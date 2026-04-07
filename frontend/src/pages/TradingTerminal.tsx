import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import MarketPanel from '../components/panels/MarketPanel';
import PortfolioPanel from '../components/panels/PortfolioPanel';
import TradePanel from '../components/panels/TradePanel';
import OptionsPanel from '../components/panels/OptionsPanel';
import OrdersPanel from '../components/panels/OrdersPanel';
import HistoryPanel from '../components/panels/HistoryPanel';
import PriceChart from '../components/charts/PriceChart';
import { useStore } from '../lib/store';
import { useSignalR } from '../hooks/useSignalR';
import { usePortfolio } from '../hooks/usePortfolio';
import { getPrices } from '../lib/api';
import type { ItemPrice } from '../types';
import SetupPage from './SetupPage';

export default function TradingTerminal() {
  const [activeTab, setActiveTab] = useState('Market');
  const [selectedItem, setSelectedItem] = useState<ItemPrice | null>(null);
  const { portfolio, refresh } = usePortfolio();
  const { prices } = useStore();
  const navigate = useNavigate();

  useSignalR();

  // Load initial prices into store
  const { updatePrices } = useStore();
  useEffect(() => {
    getPrices().then(r => {
      updatePrices(r.data.map(i => ({ id: i.id, high: i.high, low: i.low, mid: i.mid })));
    }).catch(() => {});
  }, []);

  // Auth check
  useEffect(() => {
    if (!localStorage.getItem('token')) navigate('/login');
  }, []);

  if (portfolio === null) {
    return <SetupPage />;
  }

  const handleSelectItem = (item: ItemPrice) => {
    setSelectedItem(item);
    setActiveTab('Trade');
  };

  const liveItem = selectedItem && prices[selectedItem.id]
    ? { ...selectedItem, mid: prices[selectedItem.id].mid, high: prices[selectedItem.id].high, low: prices[selectedItem.id].low }
    : selectedItem;

  return (
    <div className="h-screen bg-gray-950 flex flex-col overflow-hidden">
      <Navbar activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="flex-1 flex overflow-hidden">
        {/* Left panel — always visible on desktop */}
        <div className="hidden lg:flex lg:w-72 xl:w-80 border-r border-gray-800 flex-col shrink-0">
          <div className="text-xs text-gray-600 px-3 py-2 border-b border-gray-800 uppercase tracking-wider">Market</div>
          <div className="flex-1 overflow-hidden">
            <MarketPanel onSelectItem={handleSelectItem} />
          </div>
        </div>

        {/* Centre — chart + main tab */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Chart */}
          {liveItem && activeTab !== 'History' && activeTab !== 'Portfolio' && (
            <div className="p-3 border-b border-gray-800 shrink-0">
              <PriceChart item={liveItem} onTrade={() => setActiveTab('Trade')} />
            </div>
          )}

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto">
            {activeTab === 'Market' && (
              <div className="lg:hidden h-full">
                <MarketPanel onSelectItem={handleSelectItem} />
              </div>
            )}
            {activeTab === 'Market' && (
              <div className="hidden lg:flex h-full items-center justify-center text-gray-700 text-sm">
                ← Select an item to see its chart
              </div>
            )}
            {activeTab === 'Portfolio' && <PortfolioPanel onSelectItem={handleSelectItem} onRefresh={refresh} />}
            {activeTab === 'Trade' && <TradePanel item={liveItem} onDone={refresh} />}
            {activeTab === 'Options' && <OptionsPanel item={liveItem} onDone={refresh} />}
            {activeTab === 'Orders' && <OrdersPanel onRefresh={refresh} />}
            {activeTab === 'History' && <HistoryPanel />}
          </div>
        </div>

        {/* Right sidebar — portfolio summary on desktop */}
        <div className="hidden xl:flex xl:w-72 border-l border-gray-800 flex-col shrink-0">
          <div className="text-xs text-gray-600 px-3 py-2 border-b border-gray-800 uppercase tracking-wider">Portfolio</div>
          <div className="flex-1 overflow-y-auto">
            <PortfolioPanel onSelectItem={handleSelectItem} onRefresh={refresh} />
          </div>
        </div>
      </div>
    </div>
  );
}
