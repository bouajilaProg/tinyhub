import { useState, useEffect } from 'react';
import { Send, Download, Settings, Sun, Moon } from 'lucide-react';
import SendPage from './pages/SendPage';
import ReceivePage from './pages/ReceivePage';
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
  const { dark, toggle: toggleTheme } = useTheme();
  if (!deviceName) {
    return (
      <SetupScreen
        onComplete={(name, url) => connect(name, url)}
        defaultWsUrl={wsUrl}
      />
    );
  }
  );
}

export default App;
