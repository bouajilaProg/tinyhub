export interface Peer {
  id: string;
  name: string;
  address: string;
  port: number;
  lastSeen: number;
}

export interface FileEntry {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
}

export interface TransferProgress {
  id: string;
  fileName: string;
  fileSize: number;
  transferred: number;
  progress: number; // 0-100
  status: 'pending' | 'transferring' | 'completed' | 'failed' | 'rejected';
  direction: 'send' | 'receive';
  peerId: string;
  peerName: string;
}

export interface IncomingTransferRequest {
  id: string;
  fileName: string;
  fileSize: number;
  peerId: string;
  peerName: string;
  status: 'pending' | 'accepted' | 'rejected';
}

// ── WebSocket message types ───────────────────────────────────────────────

export interface WelcomeMessage {
  type: 'welcome';
  id: string;
}

export interface PeersMessage {
  type: 'peers';
  peers: Peer[];
}

export interface TransferRequestMessage {
  type: 'transfer-request';
  id: string;
  fileName: string;
  fileSize: number;
  fromId: string;
  fromName: string;
}

export interface TransferAcceptMessage {
  type: 'transfer-accept';
  id: string;
  toId: string;
}

export interface TransferRejectMessage {
  type: 'transfer-reject';
  id: string;
  toId: string;
}

export interface TransferChunkMessage {
  type: 'transfer-chunk';
  id: string;
  offset: number;
  totalSize: number;
  fileName: string;
  chunk: Uint8Array;
}

export interface TransferCompleteMessage {
  type: 'transfer-complete';
  id: string;
  toId: string;
}

export interface TransferErrorMessage {
  type: 'transfer-error';
  id: string;
  error: string;
}

export interface ConnectionEvent {
  status: 'connected' | 'disconnected' | 'error';
}

export type WSMessage =
  | WelcomeMessage
  | PeersMessage
  | TransferRequestMessage
  | TransferAcceptMessage
  | TransferRejectMessage
  | TransferChunkMessage
  | TransferCompleteMessage
  | TransferErrorMessage;

// ── Event map for typed event handlers ────────────────────────────────────

export interface WSEventMap {
  welcome: WelcomeMessage;
  connection: ConnectionEvent;
  peers: PeersMessage;
  'transfer-request': TransferRequestMessage;
  'transfer-accept': TransferAcceptMessage;
  'transfer-reject': TransferRejectMessage;
  'transfer-chunk': TransferChunkMessage;
  'transfer-complete': TransferCompleteMessage;
  'transfer-error': TransferErrorMessage;
}
