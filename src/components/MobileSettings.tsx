import { LogOut } from 'lucide-react';

interface MobileSettingsProps {
  deviceName: string;
  wsUrl: string;
  peersCount: number;
  disconnect: () => void;
}

export function MobileSettings({
  deviceName,
  wsUrl,
  peersCount,
  disconnect,
}: MobileSettingsProps) {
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
    <div className="mx-6 mb-8 p-6 flex flex-col gap-5 bg-gray-50 dark:bg-gray-900/50 rounded-[32px] animate-fade-in lg:hidden border border-gray-100 dark:border-gray-800/50 shadow-sm">
      <div className="flex flex-col gap-4">
        {settingsItems.map(([label, value]) => (
          <div key={label} className="flex justify-between items-center">
            <span className="text-[0.65rem] font-black uppercase tracking-[0.1em] text-gray-400 dark:text-gray-500">
              {label}
            </span>
            <span className="font-mono text-[0.8rem] font-bold text-gray-900 dark:text-gray-50">
              {value}
            </span>
          </div>
        ))}
      </div>
      <div className="h-px bg-gray-100 dark:bg-gray-800/50" />
      <button
        className="flex items-center justify-center gap-2 px-4 py-4 rounded-2xl bg-white dark:bg-gray-800 text-red-500 dark:text-red-400 text-xs font-black uppercase tracking-widest hover:bg-red-50 dark:hover:bg-red-950/30 transition-all cursor-pointer border border-gray-100 dark:border-gray-700 shadow-sm"
        onClick={handleReset}
      >
        <LogOut size={16} />
        <span>Disconnect & Reset</span>
      </button>
    </div>
  );
}
