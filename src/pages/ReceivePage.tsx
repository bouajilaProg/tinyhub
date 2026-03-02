import {
  CheckCircle,
  XCircle,
  Loader,
  Download,
  Check,
  X,
} from 'lucide-react';
import type { IncomingTransferRequest, TransferProgress } from '../types';
import { formatSize } from '../utils/format';

interface ReceivePageProps {
  incoming: IncomingTransferRequest[];
  incomingProgress: TransferProgress[];
  onAccept: (id: string, fromId: string) => void;
  onReject: (id: string, fromId: string) => void;
  onClearCompleted: () => void;
}

export default function ReceivePage({
  incoming,
  incomingProgress,
  onAccept,
  onReject,
  onClearCompleted,
}: ReceivePageProps) {
  const pendingRequests = incoming.filter((r) => r.status === 'pending');
  const hasActivity = incoming.length > 0 || incomingProgress.length > 0;
  const hasCompleted = incomingProgress.some(
    (t) => t.status === 'completed' || t.status === 'failed'
  );

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      {/* Pending requests */}
      {pendingRequests.length > 0 && (
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider">Incoming</span>
            <span className="font-mono text-[0.65rem] text-accent-500">{pendingRequests.length} pending</span>
          </div>
          {pendingRequests.map((req) => (
            <div
              className="flex items-center justify-between gap-4 py-3 animate-slide-up"
              key={req.id}
            >
              <div className="flex-1 min-w-0">
                <span className="text-[0.82rem] font-medium truncate block">{req.fileName}</span>
                <span className="font-mono text-[0.6rem] text-gray-400 dark:text-gray-600">
                  {formatSize(req.fileSize)} from {req.peerName}
                </span>
              </div>
              <div className="flex gap-1 shrink-0">
                <button
                  className="flex items-center justify-center w-8 h-8 rounded-full bg-accent-500 text-white hover:bg-accent-600 transition-colors cursor-pointer border-none"
                  onClick={() => onAccept(req.id, req.peerId)}
                  aria-label="Accept transfer"
                >
                  <Check size={16} />
                </button>
                <button
                  className="flex items-center justify-center w-8 h-8 rounded-full text-gray-300 dark:text-gray-600 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer bg-transparent border-none"
                  onClick={() => onReject(req.id, req.peerId)}
                  aria-label="Reject transfer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Active transfers */}
      {incomingProgress.length > 0 && (
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider">Transfers</span>
            {hasCompleted && (
              <button
                className="font-mono text-[0.6rem] text-gray-400 dark:text-gray-600 bg-transparent border-none hover:text-gray-900 dark:hover:text-gray-50 transition-colors cursor-pointer"
                onClick={onClearCompleted}
              >
                Clear
              </button>
            )}
          </div>
          {incomingProgress.map((t) => (
            <div className="py-2 flex flex-col gap-1.5 min-h-[56px]" key={t.id}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 min-w-0">
                  {t.status === 'completed' && <CheckCircle size={14} className="shrink-0 text-accent-500" />}
                  {t.status === 'failed' && <XCircle size={14} className="shrink-0 text-red-500" />}
                  {t.status === 'transferring' && <Loader size={14} className="shrink-0 text-accent-500 animate-spin" />}
                  <span className="text-[0.8rem] font-medium truncate">{t.fileName}</span>
                </div>
                <span className="font-mono text-[0.6rem] text-gray-400 dark:text-gray-600 shrink-0">{t.progress}%</span>
              </div>
              <div className="w-full h-0.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width] duration-300 ${
                    t.status === 'failed' ? 'bg-red-500' : 'bg-accent-500'
                  }`}
                  style={{ width: `${t.progress}%` }}
                />
              </div>
              <div className="flex justify-between font-mono text-[0.6rem] text-gray-400 dark:text-gray-600">
                <span>{formatSize(t.transferred)} / {formatSize(t.fileSize)}</span>
                <span className={t.status === 'completed' ? 'text-accent-500' : t.status === 'failed' ? 'text-red-500' : ''}>
                  {t.status === 'completed' ? 'Saved' : t.status === 'failed' ? 'Failed' : 'Receiving...'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!hasActivity && (
        <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
          <div className="relative w-[80px] h-[80px] mb-4 flex items-center justify-center">
            <div className="absolute w-[40px] h-[40px] rounded-full border border-gray-100 dark:border-gray-800 animate-pulse-ring" />
            <div className="absolute w-[60px] h-[60px] rounded-full border border-gray-100 dark:border-gray-800 animate-pulse-ring [animation-delay:0.5s]" />
            <div className="absolute w-[80px] h-[80px] rounded-full border border-gray-100 dark:border-gray-800 animate-pulse-ring [animation-delay:1s]" />
            <Download size={20} className="relative z-10 text-gray-300 dark:text-gray-600" />
          </div>
          <p className="text-sm text-gray-400 dark:text-gray-600">No incoming transfers</p>
        </div>
      )}
    </div>
  );
}
