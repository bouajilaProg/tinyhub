import { useState, useEffect } from 'react';
import { Send, Download, Settings, Sun, Moon } from 'lucide-react';
import { useConnection } from './hooks/useConnection';
import { useTransfers } from './hooks/useTransfers';
import SetupScreen from './components/SetupScreen';
import SendPage from './pages/SendPage';
import ReceivePage from './pages/ReceivePage';
import { Sidebar } from './components/Sidebar';
import { MobileSettings } from './components/MobileSettings';

type Tab = 'send' | 'receive';

function useTheme() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem('tinyhub-theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('tinyhub-theme', dark ? 'dark' : 'light');
  }, [dark]);

  return { dark, toggle: () => setDark((d) => !d) };
}

function App() {
  const {
    peers,
    deviceName,
    wsUrl,
    connect,
    disconnect,
  } = useConnection();

  const {
    outgoing,
    incoming,
    incomingProgress,
    sendFiles,
    acceptTransfer,
    rejectTransfer,
    clearCompleted,
  } = useTransfers();

  const [activeTab, setActiveTab] = useState<Tab>('send');
  const [showSettings, setShowSettings] = useState(false);
  const { dark, toggle: toggleTheme } = useTheme();

  if (!deviceName) {
    return (
      <SetupScreen
        onComplete={(name, url) => connect(name, url)}
        defaultWsUrl={wsUrl}
      />
    );
  }

  const pendingCount = incoming.filter((r) => r.status === 'pending').length;

  return (
    <div className="min-h-dvh w-full bg-white dark:bg-gray-950">
      <div className="flex min-h-dvh flex-col">
        <div className="flex flex-1 lg:grid lg:grid-cols-[280px_1fr]">
          <Sidebar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            dark={dark}
            toggleTheme={toggleTheme}
            pendingCount={pendingCount}
            deviceName={deviceName}
            wsUrl={wsUrl}
            peersCount={peers.length}
            disconnect={disconnect}
          />

          <div className="flex min-h-dvh w-full flex-col lg:min-h-0">
            {/* Header */}
            <header className="flex items-center justify-between px-6 py-5 sticky top-0 z-50 bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl lg:hidden">
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-black tracking-tight text-gray-900 dark:text-gray-50">tinyHub</h1>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={toggleTheme}
                  aria-label="Toggle theme"
                  className="flex items-center justify-center size-11 rounded-full bg-gray-50 dark:bg-gray-900 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-50 transition-all cursor-pointer border-none shadow-xs"
                >
                  {dark ? <Sun size={20} /> : <Moon size={20} />}
                </button>
                <button
                  onClick={() => setShowSettings(!showSettings)}
                  aria-label="Settings"
                  className={`flex items-center justify-center size-11 rounded-full transition-all cursor-pointer border-none shadow-xs ${showSettings ? 'bg-accent-500 text-white shadow-accent-500/20 shadow-lg' : 'bg-gray-50 dark:bg-gray-900 text-gray-500 dark:text-gray-400'}`}
                >
                  <Settings size={20} />
                </button>
              </div>
            </header>

            {/* Settings dropdown */}
            {showSettings && (
              <MobileSettings
                deviceName={deviceName}
                wsUrl={wsUrl}
                peersCount={peers.length}
                disconnect={disconnect}
              />
            )}

            {/* Tab navigation */}
            <nav className="flex px-6 mb-6 sticky top-[84px] z-40 bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl lg:hidden">
              <div className="flex w-full bg-gray-50 dark:bg-gray-900 p-1.5 rounded-[28px] shadow-inner">
                {(['send', 'receive'] as const).map((tab) => (
                  <button
                    key={tab}
                    className={`flex-1 flex items-center justify-center gap-3 py-4 px-4 rounded-[22px] text-sm font-black transition-all cursor-pointer border-none ${activeTab === tab
                      ? 'bg-white dark:bg-gray-800 text-accent-500 shadow-md shadow-black/[0.03]'
                      : 'text-gray-400 dark:text-gray-500'
                      }`}
                    onClick={() => setActiveTab(tab)}
                  >
                    {tab === 'send' ? <Send size={20} /> : <Download size={20} />}
                    <span className="capitalize">{tab}</span>
                    {tab === 'receive' && pendingCount > 0 && (
                      <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1 rounded-full bg-accent-500 text-white text-[0.7rem] font-bold leading-none">
                        {pendingCount}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </nav>

            {/* Content */}
            <main className="flex-1 px-4 py-6 overflow-y-auto lg:px-12 lg:py-12">
              <div className="lg:max-w-5xl mx-auto w-full">
                {activeTab === 'send' ? (
                  <SendPage
                    peers={peers}
                    outgoing={outgoing}
                    onSend={sendFiles}
                    onClearCompleted={clearCompleted}
                  />
                ) : (
                  <ReceivePage
                    incoming={incoming}
                    incomingProgress={incomingProgress}
                    onAccept={acceptTransfer}
                    onReject={rejectTransfer}
                    onClearCompleted={clearCompleted}
                  />
                )}
              </div>
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
