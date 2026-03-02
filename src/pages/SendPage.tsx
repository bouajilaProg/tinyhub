import { useState, useRef, useCallback } from 'react';
import {
  Upload,
  X,
  File as FileIcon,
  Image,
  Film,
  Music,
  FileText,
  Archive,
  Send,
  CheckCircle,
  XCircle,
  Loader,
} from 'lucide-react';
import type { FileEntry, Peer, TransferProgress } from '../types';
import { formatSize } from '../utils/format';

function getFileIcon(type: string) {
  if (type.startsWith('image/')) return <Image size={16} />;
  if (type.startsWith('video/')) return <Film size={16} />;
  if (type.startsWith('audio/')) return <Music size={16} />;
  if (type.startsWith('text/')) return <FileText size={16} />;
  if (type.includes('zip') || type.includes('archive') || type.includes('tar') || type.includes('rar'))
    return <Archive size={16} />;
  return <FileIcon size={16} />;
}

function StatusIcon({ status }: { status: TransferProgress['status'] }) {
  switch (status) {
    case 'completed':
      return <CheckCircle size={14} className="shrink-0 text-accent-500" />;
    case 'failed':
    case 'rejected':
      return <XCircle size={14} className="shrink-0 text-red-500" />;
    case 'transferring':
      return <Loader size={14} className="shrink-0 text-accent-500 animate-spin" />;
    default:
      return null;
  }
}

interface SendPageProps {
  peers: Peer[];
  outgoing: TransferProgress[];
  onSend: (files: File[], peerId: string, peerName: string) => void;
  onClearCompleted: () => void;
}

export default function SendPage({ peers, outgoing, onSend, onClearCompleted }: SendPageProps) {
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [selectedPeer, setSelectedPeer] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback((fileList: FileList | File[]) => {
    const newFiles: FileEntry[] = Array.from(fileList).map((file) => ({
      id: crypto.randomUUID(),
      file,
      name: file.name,
      size: file.size,
      type: file.type,
    }));
    setFiles((prev) => [...prev, ...newFiles]);
  }, []);

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      if (e.dataTransfer.files.length > 0) {
        addFiles(e.dataTransfer.files);
      }
    },
    [addFiles]
  );

  const handleSend = useCallback(() => {
    if (files.length === 0 || !selectedPeer) return;
    const peer = peers.find((p) => p.id === selectedPeer);
    if (!peer) return;
    onSend(
      files.map((f) => f.file),
      peer.id,
      peer.name
    );
  }, [files, selectedPeer, peers, onSend]);

  const hasCompleted = outgoing.some(
    (t) => t.status === 'completed' || t.status === 'failed' || t.status === 'rejected'
  );

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      {/* Drop zone */}
      <div
        className={`relative text-center cursor-pointer transition-all rounded-xl border-2 border-dashed ${isDragging
          ? 'border-accent-500/50 bg-accent-500/5'
          : 'border-gray-200/60 dark:border-gray-800/60 hover:border-accent-500/40 hover:bg-accent-500/5'
          } ${files.length > 0 ? 'px-5 py-5' : 'px-5 py-8'}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        aria-label="Drop files here or click to browse"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="flex flex-col items-center">
          <Upload size={24} strokeWidth={1.5} className={`text-gray-300 dark:text-gray-600 mb-2.5 transition-transform ${isDragging ? '-translate-y-0.5 scale-105' : ''}`} />
          <p className="text-sm font-medium text-gray-700 dark:text-gray-400">
            {isDragging ? 'Drop files here' : 'Drag & drop, or tap to browse'}
          </p>
        </div>
      </div>

      {/* File list */}
      {files.length > 0 && (
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider">Files</span>
            <span className="font-mono text-[0.65rem] text-gray-400 dark:text-gray-600">{files.length}</span>
          </div>
          {files.map((file, i) => (
            <div
              className="flex items-center gap-2.5 py-2 animate-fade-in group"
              key={file.id}
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <div className="text-gray-300 dark:text-gray-600 shrink-0">
                {getFileIcon(file.type)}
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[0.82rem] font-medium truncate block">{file.name}</span>
              </div>
              <span className="font-mono text-[0.65rem] text-gray-400 dark:text-gray-600 shrink-0">{formatSize(file.size)}</span>
              <button
                className="flex items-center justify-center w-6 h-6 rounded-full text-gray-300 dark:text-gray-700 opacity-0 group-hover:opacity-100 hover:text-red-500 dark:hover:text-red-400 transition-all shrink-0 cursor-pointer bg-transparent border-none"
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile(file.id);
                }}
                aria-label={`Remove ${file.name}`}
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Peer selection */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider">Send to</span>
          {peers.length > 0 && (
            <span className="font-mono text-[0.65rem] text-gray-400 dark:text-gray-600">{peers.length} device{peers.length !== 1 ? 's' : ''}</span>
          )}
        </div>
        {peers.length === 0 ? (
          <div className="py-6 text-center">
            <p className="text-sm text-gray-400 dark:text-gray-600">No devices on the network</p>
          </div>
        ) : (
          <div className="flex flex-col">
            {peers.map((peer) => (
              <button
                key={peer.id}
                className={`flex items-center gap-2.5 py-2.5 text-left w-full transition-colors cursor-pointer font-[inherit] bg-transparent border-none ${selectedPeer === peer.id
                  ? 'text-accent-500'
                  : 'text-inherit hover:text-accent-500'
                  }`}
                onClick={() => setSelectedPeer(peer.id)}
              >
                <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-[0.7rem] shrink-0 transition-colors ${selectedPeer === peer.id
                  ? 'bg-accent-500 text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500'
                  }`}>
                  {peer.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-[0.85rem] font-medium flex-1 min-w-0 truncate">{peer.name}</span>
                {selectedPeer === peer.id && (
                  <CheckCircle size={16} className="shrink-0 text-accent-500" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Send button */}
      <button
        className="flex items-center justify-center gap-2 py-3 px-6 rounded-lg bg-accent-500 text-white text-sm font-semibold tracking-tight hover:bg-accent-600 active:bg-accent-700 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer border-none"
        disabled={files.length === 0 || !selectedPeer}
        onClick={handleSend}
      >
        <Send size={16} />
        <span>Send{files.length > 0 ? ` ${files.length} file${files.length !== 1 ? 's' : ''}` : ''}</span>
      </button>

      {/* Transfer progress */}
      {outgoing.length > 0 && (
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
          {outgoing.map((t) => (
            <div className="py-2 flex flex-col gap-1.5 min-h-[56px]" key={t.id}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <StatusIcon status={t.status} />
                  <span className="text-[0.8rem] font-medium truncate">{t.fileName}</span>
                </div>
                <span className="font-mono text-[0.6rem] text-gray-400 dark:text-gray-600 shrink-0">{t.progress}%</span>
              </div>
              <div className="w-full h-0.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width] duration-300 ${t.status === 'failed' || t.status === 'rejected' ? 'bg-red-500' : 'bg-accent-500'
                    }`}
                  style={{ width: `${t.progress}%` }}
                />
              </div>
              <div className="flex justify-between font-mono text-[0.6rem] text-gray-400 dark:text-gray-600">
                <span>{formatSize(t.transferred)} / {formatSize(t.fileSize)}</span>
                <span>{t.peerName}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
