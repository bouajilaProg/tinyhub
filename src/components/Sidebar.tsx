import { Send, Download, LogOut, Sun, Moon } from 'lucide-react';

interface SidebarProps {
  activeTab: 'send' | 'receive';
  setActiveTab: (tab: 'send' | 'receive') => void;
  dark: boolean;
  toggleTheme: () => void;
  pendingCount: number;
  deviceName: string;
  wsUrl: string;
  peersCount: number;
  disconnect: () => void;
}

export function Sidebar({
  activeTab,
  setActiveTab,
  dark,
  toggleTheme,
  pendingCount,
  deviceName,
  wsUrl,
  peersCount,
  disconnect,
}: SidebarProps) {
  const settingsItems = [
    ['Device', deviceName],
    ['Server', wsUrl],
    ['Peers', `${peersCount} online`],
  ] as const;

  const handleReset = () => {
    disconnect();
    localStorage.removeItem('tinyhub-device-name');
    window.location.reload();
  };

  return (
    <aside className="hidden lg:flex flex-col gap-8 p-8 border-r border-gray-100 dark:border-gray-900 bg-gray-50/50 dark:bg-gray-900/20">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black tracking-tighter text-gray-900 dark:text-gray-50">tinyHub</h1>
        <button
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="flex items-center justify-center size-9 rounded-xl bg-white dark:bg-gray-900 shadow-sm border border-gray-100 dark:border-gray-800 text-gray-400 dark:text-gray-500 hover:text-gray-900 dark:hover:text-gray-50 transition-all cursor-pointer"
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {(['send', 'receive'] as const).map((tab) => (
          <button
            key={tab}
            className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all cursor-pointer border-none ${
              activeTab === tab
                ? 'bg-accent-500 text-white shadow-lg shadow-accent-500/20'
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800/50 hover:text-gray-900 dark:hover:text-gray-50'
            }`}
            onClick={() => setActiveTab(tab)}
          >
            <span className="flex items-center gap-3">
              {tab === 'send' ? <Send size={18} /> : <Download size={18} />}
              <span className="capitalize">{tab}</span>
            </span>
            {tab === 'receive' && pendingCount > 0 && (
              <span
                className={`inline-flex items-center justify-center min-w-[20px] h-[20px] px-1 rounded-full text-[0.65rem] font-bold leading-none ${
                  activeTab === tab ? 'bg-white text-accent-500' : 'bg-accent-500 text-white'
                }`}
              >
                {pendingCount}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-3 p-4 rounded-2xl bg-white dark:bg-gray-900/50 border border-gray-100 dark:border-gray-800/50 shadow-sm">
        <h3 className="text-[0.65rem] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-1">
          System Info
        </h3>
        {settingsItems.map(([label, value]) => (
          <div key={label} className="flex justify-between items-center">
            <span className="text-xs font-medium text-gray-400 dark:text-gray-500">{label}</span>
            <span className="font-mono text-[0.7rem] font-bold text-gray-900 dark:text-gray-50">
              {value}
            </span>
          </div>
        ))}
      </div>

      <button
        className="mt-auto flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-gray-400 dark:text-gray-500 text-xs font-bold hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-500 dark:hover:text-red-400 transition-all cursor-pointer bg-transparent border-none"
        onClick={handleReset}
      >
        <LogOut size={16} />
        <span>Disconnect & Reset</span>
      </button>
    </aside>
  );
}
