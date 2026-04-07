import { useNavigate } from 'react-router-dom';
import { useStore } from '../../lib/store';
import { formatGp, pnlClass, pnlSign } from '../../lib/format';

interface NavbarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const TABS = ['Market', 'Portfolio', 'Trade', 'Options', 'Orders', 'History'];

export default function Navbar({ activeTab, onTabChange }: NavbarProps) {
  const { portfolio, isConnected } = useStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    navigate('/login');
  };

  return (
    <nav className="bg-gray-900 border-b border-gray-800 px-4 h-14 flex items-center gap-4 shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-2 mr-4">
        <div className="w-7 h-7 bg-yellow-500 rounded text-black font-bold text-xs flex items-center justify-center">GE</div>
        <span className="text-white font-semibold text-sm hidden sm:block">OSRS Trader</span>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 flex-1 overflow-x-auto scrollbar-none">
        {TABS.map(tab => (
          <button key={tab} onClick={() => onTabChange(tab)}
            className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors ${
              activeTab === tab
                ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}>
            {tab}
          </button>
        ))}
      </div>

      {/* Right side stats */}
      <div className="flex items-center gap-4 shrink-0">
        {portfolio && (
          <>
            <div className="hidden md:block text-right">
              <div className="text-xs text-gray-500">Total Value</div>
              <div className="text-sm font-mono text-white">{formatGp(portfolio.totalValue)} gp</div>
            </div>
            <div className="hidden md:block text-right">
              <div className="text-xs text-gray-500">P&L</div>
              <div className={`text-sm font-mono ${pnlClass(portfolio.pnl)}`}>
                {pnlSign(portfolio.pnl)}{formatGp(portfolio.pnl)} ({pnlSign(portfolio.pnlPercent)}{portfolio.pnlPercent.toFixed(1)}%)
              </div>
            </div>
          </>
        )}

        {/* Connection dot */}
        <div className="flex items-center gap-1.5" title={isConnected ? 'Live' : 'Connecting...'}>
          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-yellow-400 animate-pulse'}`} />
          <span className="text-xs text-gray-500 hidden sm:block">{isConnected ? 'LIVE' : 'SYNC'}</span>
        </div>

        <button onClick={handleLogout}
          className="text-gray-500 hover:text-white text-xs px-2 py-1 rounded hover:bg-gray-800 transition-colors">
          Logout
        </button>
      </div>
    </nav>
  );
}
