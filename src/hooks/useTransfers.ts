import { useState, useCallback, useEffect, useRef } from 'react';
import { wsService } from '../services/websocket';
import type { TransferProgress, IncomingTransferRequest } from '../types';

export function useTransfers() {
  const [outgoing, setOutgoing] = useState<TransferProgress[]>([]);
  const [incoming, setIncoming] = useState<IncomingTransferRequest[]>([]);
  const [incomingProgress, setIncomingProgress] = useState<TransferProgress[]>([]);
  const chunksRef = useRef<Map<string, { chunks: Uint8Array[]; totalSize: number; fileName: string; received: number }>>(
    new Map()
  );

  useEffect(() => {
    const unsubs = [
      // Incoming transfer requests
      wsService.on('transfer-request', (msg) => {
        setIncoming((prev) => [
          ...prev,
          {
            id: msg.id,
            fileName: msg.fileName,
            fileSize: msg.fileSize,
            peerId: msg.fromId,
            peerName: msg.fromName,
            status: 'pending',
          },
        ]);
      }),

      // Transfer accepted by receiver
      wsService.on('transfer-accept', (msg) => {
        setOutgoing((prev) =>
          prev.map((t) =>
            t.id === msg.id ? { ...t, status: 'transferring' as const } : t
          )
        );
      }),

      // Transfer rejected by receiver
      wsService.on('transfer-reject', (msg) => {
        setOutgoing((prev) =>
          prev.map((t) =>
            t.id === msg.id ? { ...t, status: 'rejected' as const } : t
          )
        );
      }),

      // Incoming file chunks
      wsService.on('transfer-chunk', (msg) => {
        const { id, totalSize, fileName, chunk } = msg;

        if (!chunksRef.current.has(id)) {
          chunksRef.current.set(id, { chunks: [], totalSize, fileName, received: 0 });
        }

        const transfer = chunksRef.current.get(id)!;
        transfer.chunks.push(chunk);
        transfer.received += chunk.byteLength;

        const progress = Math.round((transfer.received / totalSize) * 100);

        setIncomingProgress((prev) => {
          const existing = prev.find((t) => t.id === id);
          if (existing) {
            return prev.map((t) =>
              t.id === id
                ? { ...t, transferred: transfer.received, progress, status: 'transferring' as const }
                : t
            );
          }
          return [
            ...prev,
            {
              id,
              fileName,
              fileSize: totalSize,
              transferred: transfer.received,
              progress,
              status: 'transferring' as const,
              direction: 'receive' as const,
              peerId: '',
              peerName: '',
            },
          ];
        });

        // Check if transfer is complete
        if (transfer.received >= totalSize) {
          const blob = new Blob(transfer.chunks as BlobPart[]);
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          a.click();
          URL.revokeObjectURL(url);

          chunksRef.current.delete(id);

          setIncomingProgress((prev) =>
            prev.map((t) =>
              t.id === id ? { ...t, status: 'completed' as const, progress: 100 } : t
            )
          );

          // Update the incoming request status
          setIncoming((prev) =>
            prev.map((t) => (t.id === id ? { ...t, status: 'accepted' as const } : t))
          );
        }
      }),

      // Transfer complete notification
      wsService.on('transfer-complete', (msg) => {
        setOutgoing((prev) =>
          prev.map((t) =>
            t.id === msg.id ? { ...t, status: 'completed' as const, progress: 100 } : t
          )
        );
      }),

      // Transfer error
      wsService.on('transfer-error', (msg) => {
        setOutgoing((prev) =>
          prev.map((t) =>
            t.id === msg.id ? { ...t, status: 'failed' as const } : t
          )
        );
        setIncomingProgress((prev) =>
          prev.map((t) =>
            t.id === msg.id ? { ...t, status: 'failed' as const } : t
          )
        );
      }),
    ];

    return () => unsubs.forEach((unsub) => unsub());
  }, []);

  const sendFiles = useCallback(
    async (files: File[], peerId: string, peerName: string) => {
      for (const file of files) {
        const transferId = crypto.randomUUID();

        // Add to outgoing
        const transfer: TransferProgress = {
          id: transferId,
          fileName: file.name,
          fileSize: file.size,
          transferred: 0,
          progress: 0,
          status: 'pending',
          direction: 'send',
          peerId,
          peerName,
        };
        setOutgoing((prev) => [...prev, transfer]);

        // Request transfer
        wsService.requestTransfer(peerId, transferId, file.name, file.size);

        // Wait for acceptance and then send
        const accepted = await new Promise<boolean>((resolve) => {
          let resolved = false;
          const cleanup = () => {
            checkAccept();
            checkReject();
          };
          const checkAccept = wsService.on('transfer-accept', (msg) => {
            if (msg.id === transferId && !resolved) {
              resolved = true;
              cleanup();
              resolve(true);
            }
          });
          const checkReject = wsService.on('transfer-reject', (msg) => {
            if (msg.id === transferId && !resolved) {
              resolved = true;
              cleanup();
              resolve(false);
            }
          });

          // Timeout after 60 seconds
          setTimeout(() => {
            if (!resolved) {
              resolved = true;
              cleanup();
              resolve(false);
            }
          }, 60000);
        });

        if (!accepted) continue;

        try {
          await wsService.sendFile(file, transferId, peerId, (transferred) => {
            const progress = Math.round((transferred / file.size) * 100);
            setOutgoing((prev) =>
              prev.map((t) =>
                t.id === transferId
                  ? { ...t, transferred, progress, status: 'transferring' as const }
                  : t
              )
            );
          });

          wsService.completeTransfer(transferId, peerId);
          setOutgoing((prev) =>
            prev.map((t) =>
              t.id === transferId
                ? { ...t, status: 'completed' as const, progress: 100, transferred: file.size }
                : t
            )
          );
        } catch (err) {
          setOutgoing((prev) =>
            prev.map((t) =>
              t.id === transferId ? { ...t, status: 'failed' as const } : t
            )
          );
        }
      }
    },
    []
  );

  const acceptTransfer = useCallback((id: string, fromId: string) => {
    wsService.acceptTransfer(id, fromId);
    setIncoming((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: 'accepted' as const } : t))
    );
  }, []);

  const rejectTransfer = useCallback((id: string, fromId: string) => {
    wsService.rejectTransfer(id, fromId);
    setIncoming((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: 'rejected' as const } : t))
    );
  }, []);

  const clearCompleted = useCallback(() => {
    setOutgoing((prev) => prev.filter((t) => t.status !== 'completed' && t.status !== 'failed' && t.status !== 'rejected'));
    setIncoming((prev) => prev.filter((t) => t.status === 'pending'));
    setIncomingProgress((prev) => prev.filter((t) => t.status !== 'completed' && t.status !== 'failed'));
  }, []);

  return {
    outgoing,
    incoming,
    incomingProgress,
    sendFiles,
    acceptTransfer,
    rejectTransfer,
    clearCompleted,
  };
}
