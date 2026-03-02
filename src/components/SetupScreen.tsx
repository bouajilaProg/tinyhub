import { useState, useMemo } from 'react';
import { Wifi, ArrowRight } from 'lucide-react';

const ADJECTIVES = ['swift', 'bright', 'cool', 'tiny', 'bold', 'calm', 'keen', 'warm'];
const NOUNS = ['fox', 'owl', 'star', 'leaf', 'wave', 'moon', 'bear', 'hawk'];

function generateRandomName(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const num = Math.floor(Math.random() * 100);
  return `${adj}-${noun}-${num}`;
}

interface SetupScreenProps {
  onComplete: (name: string, wsUrl: string) => void;
  defaultWsUrl: string;
}

export default function SetupScreen({ onComplete, defaultWsUrl }: SetupScreenProps) {
  const [name, setName] = useState('');
  const [wsUrl, setWsUrl] = useState(defaultWsUrl);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const placeholderName = useMemo(() => generateRandomName(), []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = name.trim() || generateRandomName();
    onComplete(finalName, wsUrl);
  };

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-6 bg-white dark:bg-gray-950 relative overflow-hidden">
      {/* Gradient background */}
      <div className="absolute -top-[40%] -left-[20%] w-[140%] h-[80%] bg-[radial-gradient(ellipse_at_center,var(--color-accent-50)_0%,transparent_70%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.08)_0%,transparent_70%)] pointer-events-none opacity-60" />

      <div className="relative w-full max-w-[380px] flex flex-col items-center animate-slide-up">
        {/* Logo */}
        <div className="mb-5">
          <div className="w-16 h-16 rounded-2xl bg-accent-500 text-white flex items-center justify-center shadow-[0_8px_30px_rgba(16,185,129,0.3)]">
            <Wifi size={28} strokeWidth={1.5} />
          </div>
        </div>

        <h1 className="text-3xl font-extrabold tracking-tighter text-gray-900 dark:text-gray-50 mb-1.5">tinyHub</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-[280px] mb-8 leading-relaxed">
          Share files across your devices on the local network
        </p>

        <form className="w-full flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="device-name" className="text-[0.78rem] font-semibold text-gray-900 dark:text-gray-50 tracking-tight">
              Device name
            </label>
            <input
              id="device-name"
              type="text"
              className="w-full px-3.5 py-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-50 text-sm placeholder:text-gray-400 dark:placeholder:text-gray-600 outline-none focus:border-accent-500 focus:ring-[3px] focus:ring-accent-100 dark:focus:ring-accent-500/15 transition-all"
              placeholder={placeholderName}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              autoComplete="off"
              spellCheck={false}
            />
            <p className="font-mono text-[0.65rem] text-gray-400 dark:text-gray-600">Leave blank for a random name</p>
          </div>

          <button
            type="button"
            className="font-mono text-[0.7rem] text-gray-500 dark:text-gray-400 bg-transparent border-none p-0 text-left hover:text-accent-500 transition-colors cursor-pointer"
            onClick={() => setShowAdvanced(!showAdvanced)}
          >
            {showAdvanced ? 'Hide' : 'Show'} server settings
          </button>

          {showAdvanced && (
            <div className="flex flex-col gap-1.5 animate-fade-in">
              <label htmlFor="ws-url" className="text-[0.78rem] font-semibold text-gray-900 dark:text-gray-50 tracking-tight">
                Server URL
              </label>
              <input
                id="ws-url"
                type="text"
                className="w-full px-3.5 py-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-50 font-mono text-[0.8rem] placeholder:text-gray-400 dark:placeholder:text-gray-600 outline-none focus:border-accent-500 focus:ring-[3px] focus:ring-accent-100 dark:focus:ring-accent-500/15 transition-all"
                placeholder="ws://localhost:8787"
                value={wsUrl}
                onChange={(e) => setWsUrl(e.target.value)}
                autoComplete="off"
                spellCheck={false}
              />
            </div>
          )}

          <button
            type="submit"
            className="flex items-center justify-center gap-2 w-full py-3.5 px-6 mt-2 rounded-lg bg-accent-500 text-white text-sm font-semibold tracking-tight hover:bg-accent-600 hover:-translate-y-px hover:shadow-[0_6px_20px_rgba(16,185,129,0.3)] active:translate-y-0 transition-all cursor-pointer border-none"
          >
            <span>Get started</span>
            <ArrowRight size={18} />
          </button>
        </form>
      </div>

      <p className="relative mt-8 font-mono text-[0.65rem] text-gray-400 dark:text-gray-600">
        All data stays on your local network
      </p>
    </div>
  );
}
