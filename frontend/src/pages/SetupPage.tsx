import { useState } from 'react';
import { createPortfolio } from '../lib/api';
import { useStore } from '../lib/store';
import { getPortfolio } from '../lib/api';

const OPTIONS = [
  { label: '10M', value: 10_000_000, desc: 'Casual run — mid-game wealth' },
  { label: '100M', value: 100_000_000, desc: 'Serious trader — late-game' },
  { label: '1000M', value: 1_000_000_000, desc: 'Max cash — elite challenge' },
];

export default function SetupPage() {
  const [selected, setSelected] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { setPortfolio } = useStore();

  const handleStart = async () => {
    if (!selected) return;
    setLoading(true);
    setError('');
    try {
      await createPortfolio(selected);
      const res = await getPortfolio();
      setPortfolio(res.data);
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Failed to create portfolio');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-yellow-500 rounded-lg flex items-center justify-center text-black font-bold text-lg mx-auto mb-3">GE</div>
          <h1 className="text-white text-2xl font-bold mb-1">New Session</h1>
          <p className="text-gray-500 text-sm">Choose your starting capital</p>
        </div>

        <div className="space-y-3 mb-6">
          {OPTIONS.map(opt => (
            <button key={opt.value} onClick={() => setSelected(opt.value)}
              className={`w-full p-4 rounded-lg border text-left transition-all ${
                selected === opt.value
                  ? 'border-yellow-500 bg-yellow-500/10'
                  : 'border-gray-800 bg-gray-900 hover:border-gray-600'
              }`}>
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-white font-bold text-xl">{opt.label}</span>
                  <span className="text-gray-500 text-sm ml-2">GP</span>
                  <p className="text-gray-500 text-xs mt-0.5">{opt.desc}</p>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  selected === opt.value ? 'border-yellow-500' : 'border-gray-600'
                }`}>
                  {selected === opt.value && <div className="w-2.5 h-2.5 bg-yellow-500 rounded-full" />}
                </div>
              </div>
            </button>
          ))}
        </div>

        {error && <p className="text-red-400 text-sm text-center mb-4">{error}</p>}

        <button onClick={handleStart} disabled={!selected || loading}
          className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:opacity-40 text-black font-bold py-3 rounded-lg transition-colors">
          {loading ? 'Creating...' : 'Start Trading'}
        </button>
      </div>
    </div>
  );
}
