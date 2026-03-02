import type { WSEventMap } from '../types';

const CHUNK_SIZE = 64 * 1024; // 64KB chunks

type EventName = keyof WSEventMap;
type MessageHandler<K extends EventName> = (data: WSEventMap[K]) => void;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyHandler = (data: any) => void;

class WebSocketService {
  private ws: WebSocket | null = null;
  private url: string = '';
  private handlers: Map<string, Set<AnyHandler>> = new Map();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private myId: string = '';
  private myName: string = '';

  get id() {
    return this.myId;
  }

  get connected() {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  connect(url: string, name: string) {
    this.url = url;
    this.myName = name;

    if (this.ws) {
      this.ws.close();
    }

    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      console.log('[tinyHub] WebSocket connected');
      this.emit('connection', { status: 'connected' });
      // Register our name
      this.send({ type: 'register', name });
    };

    this.ws.onmessage = (event) => {
      if (event.data instanceof Blob) {
        // Binary message (file chunk)
        this.handleBinaryMessage(event.data);
        return;
      }

      try {
        const msg = JSON.parse(event.data);

        if (msg.type === 'welcome') {
          this.myId = msg.id;
          this.emit('welcome', msg);
          return;
        }

        this.emit(msg.type, msg);
      } catch (err) {
        console.error('[tinyHub] Error parsing message:', err);
      }
    };

    this.ws.onclose = () => {
      console.log('[tinyHub] WebSocket disconnected');
      this.emit('connection', { status: 'disconnected' });
      this.scheduleReconnect();
    };

    this.ws.onerror = (err) => {
      console.error('[tinyHub] WebSocket error:', err);
      this.emit('connection', { status: 'error' });
    };
  }

  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.url && this.myName) {
        console.log('[tinyHub] Reconnecting...');
        this.connect(this.url, this.myName);
      }
    }, 3000);
  }

  private send(data: Record<string, unknown>) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  private async handleBinaryMessage(blob: Blob) {
    const buf = await blob.arrayBuffer();
    const view = new DataView(buf);
    const headerLen = view.getUint32(0);
    const headerBytes = new Uint8Array(buf, 4, headerLen);
    const header = JSON.parse(new TextDecoder().decode(headerBytes));
    const chunkData = new Uint8Array(buf, 4 + headerLen);

    this.emit('transfer-chunk', {
      type: 'transfer-chunk' as const,
      id: header.id,
      offset: header.offset,
      totalSize: header.totalSize,
      fileName: header.fileName,
      chunk: chunkData,
    });
  }

  // ── Public API ────────────────────────────────────────────────────────────

  on<K extends EventName>(event: K, handler: MessageHandler<K>): () => void {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, new Set());
    }
    this.handlers.get(event)!.add(handler as AnyHandler);
    return () => {
      this.handlers.get(event)?.delete(handler as AnyHandler);
    };
  }

  private emit<K extends EventName>(event: K, data: WSEventMap[K]): void {
    this.handlers.get(event)?.forEach((handler) => handler(data));
  }

  requestTransfer(toId: string, id: string, fileName: string, fileSize: number) {
    this.send({
      type: 'transfer-request',
      id,
      toId,
      fileName,
      fileSize,
    });
  }

  acceptTransfer(id: string, toId: string) {
    this.send({ type: 'transfer-accept', id, toId });
  }

  rejectTransfer(id: string, toId: string) {
    this.send({ type: 'transfer-reject', id, toId });
  }

  completeTransfer(id: string, toId: string) {
    this.send({ type: 'transfer-complete', id, toId });
  }

  async sendFile(
    file: File,
    transferId: string,
    toId: string,
    onProgress: (transferred: number) => void
  ) {
    const BACKPRESSURE_THRESHOLD = 1024 * 1024; // 1MB buffer limit
    let offset = 0;
    const totalSize = file.size;

    while (offset < totalSize) {
      const end = Math.min(offset + CHUNK_SIZE, totalSize);
      const slice = file.slice(offset, end);
      const chunkData = await slice.arrayBuffer();

      // Build binary frame: [4-byte header length][JSON header][chunk data]
      const header = JSON.stringify({
        id: transferId,
        offset,
        totalSize,
        fileName: file.name,
        toId,
      });
      const headerBytes = new TextEncoder().encode(header);
      const frame = new Uint8Array(4 + headerBytes.length + chunkData.byteLength);
      const view = new DataView(frame.buffer);
      view.setUint32(0, headerBytes.length);
      frame.set(headerBytes, 4);
      frame.set(new Uint8Array(chunkData), 4 + headerBytes.length);

      if (this.ws?.readyState === WebSocket.OPEN) {
        // Wait for send buffer to drain if backpressure is high
        while (this.ws.bufferedAmount > BACKPRESSURE_THRESHOLD) {
          await new Promise((r) => setTimeout(r, 50));
          if (this.ws?.readyState !== WebSocket.OPEN) {
            throw new Error('WebSocket disconnected during transfer');
          }
        }
        this.ws.send(frame);
      } else {
        throw new Error('WebSocket not connected');
      }

      offset = end;
      onProgress(offset);

      // Yield to event loop to avoid blocking
      await new Promise((r) => setTimeout(r, 0));
    }
  }
}

// Singleton
export const wsService = new WebSocketService();
