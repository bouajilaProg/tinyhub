import { WebSocketServer, WebSocket } from 'ws';
import type { RawData } from 'ws';
import mdns from 'multicast-dns';
import { networkInterfaces } from 'os';
import { randomUUID } from 'crypto';

type ClientInfo = {
  id: string;
  name: string;
};

type PeerMessage = {
  type: 'peers';
  peers: Array<{
    id: string;
    name: string;
    address: string;
    port: number;
    lastSeen: number;
  }>;
};

type IncomingMessage =
  | { type: 'register'; name: string }
  | {
      type: 'transfer-request';
      id: string;
      fileName: string;
      fileSize: number;
      toId: string;
    }
  | {
      type: 'transfer-accept' | 'transfer-reject' | 'transfer-complete' | 'transfer-error';
      toId: string;
      [key: string]: unknown;
    };

const WS_PORT = Number.parseInt(process.env.WS_PORT ?? '8787', 10);
const SERVICE_NAME = 'tinyhub';
const SERVICE_TYPE = `_${SERVICE_NAME}._tcp.local`;

// ── Get local IP ──────────────────────────────────────────────────────────────
function getLocalIP() {
  const nets = networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] ?? []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return '127.0.0.1';
}

const LOCAL_IP = getLocalIP();
const HOST_ID = randomUUID();

// ── Connected peers ───────────────────────────────────────────────────────────
const clients = new Map<WebSocket, ClientInfo>();

function broadcastPeers() {
  const peerList: PeerMessage['peers'] = [];
  for (const [, info] of clients) {
    peerList.push({
      id: info.id,
      name: info.name,
      address: LOCAL_IP,
      port: WS_PORT,
      lastSeen: Date.now(),
    });
  }

  const message: PeerMessage = { type: 'peers', peers: peerList };
  const payload = JSON.stringify(message);
  for (const [ws] of clients) {
    if (ws.readyState === 1) {
      ws.send(payload);
    }
  }
}

// ── WebSocket Server ──────────────────────────────────────────────────────────
const wss = new WebSocketServer({ port: WS_PORT });

wss.on('listening', () => {
  console.log(`[tinyHub] WebSocket server listening on ws://${LOCAL_IP}:${WS_PORT}`);
});

wss.on('connection', (ws) => {
  const clientId = randomUUID();
  clients.set(ws, { id: clientId, name: `device-${clientId.slice(0, 6)}` });
  console.log(`[tinyHub] Client connected: ${clientId}`);

  // Send the client their ID
  ws.send(JSON.stringify({ type: 'welcome', id: clientId }));
  broadcastPeers();

  ws.on('message', (raw: RawData, isBinary) => {
    // Binary messages are file chunks — relay them
    if (isBinary) {
      try {
        // Binary frame layout: first 4 bytes = header length, then JSON header, then chunk data
        const buf = Array.isArray(raw)
          ? Buffer.concat(raw)
          : Buffer.isBuffer(raw)
            ? raw
            : Buffer.from(raw);
        const headerLen = buf.readUInt32BE(0);
        const header = JSON.parse(buf.subarray(4, 4 + headerLen).toString('utf-8')) as {
          toId: string;
        };

        // Find the target client
        for (const [targetWs, info] of clients) {
          if (info.id === header.toId && targetWs.readyState === 1) {
            targetWs.send(buf);
            break;
          }
        }
      } catch (err) {
        console.error('[tinyHub] Error relaying binary message:', err);
      }
      return;
    }

    try {
      const msg = JSON.parse(raw.toString()) as IncomingMessage;

      switch (msg.type) {
        case 'register': {
          const info = clients.get(ws);
          if (info) {
            info.name = msg.name;
            clients.set(ws, info);
            console.log(`[tinyHub] Client registered as: ${msg.name} (${info.id})`);
            broadcastPeers();
          }
          break;
        }

        case 'transfer-request': {
          // Relay to the target peer
          const fromInfo = clients.get(ws);
          if (!fromInfo) break;
          for (const [targetWs, info] of clients) {
            if (info.id === msg.toId && targetWs.readyState === 1) {
              targetWs.send(
                JSON.stringify({
                  type: 'transfer-request',
                  id: msg.id,
                  fileName: msg.fileName,
                  fileSize: msg.fileSize,
                  fromId: fromInfo.id,
                  fromName: fromInfo.name,
                })
              );
              break;
            }
          }
          break;
        }

        case 'transfer-accept':
        case 'transfer-reject':
        case 'transfer-complete':
        case 'transfer-error': {
          // Relay to the target peer
          for (const [targetWs, info] of clients) {
            if (info.id === msg.toId && targetWs.readyState === 1) {
              targetWs.send(JSON.stringify(msg));
              break;
            }
          }
          break;
        }

        default:
          console.log(`[tinyHub] Unknown message type: ${(msg as { type: string }).type}`);
      }
    } catch (err) {
      console.error('[tinyHub] Error parsing message:', err);
    }
  });

  ws.on('close', () => {
    const info = clients.get(ws);
    console.log(`[tinyHub] Client disconnected: ${info?.name} (${info?.id})`);
    clients.delete(ws);
    broadcastPeers();
  });

  ws.on('error', (err) => {
    console.error('[tinyHub] WebSocket error:', err);
  });
});

// ── mDNS Advertising ─────────────────────────────────────────────────────────
const mdnsInstance = mdns();

// Respond to queries for our service
mdnsInstance.on('query', (query) => {
  const dominated = query.questions.some(
    (q) => q.name === SERVICE_TYPE || q.name === `${SERVICE_NAME}.local`
  );
  if (dominated) {
    mdnsInstance.respond({
      answers: [
        {
          name: SERVICE_TYPE,
          type: 'SRV',
          data: {
            port: WS_PORT,
            target: `${SERVICE_NAME}.local`,
            weight: 0,
            priority: 0,
          },
        },
        {
          name: `${SERVICE_NAME}.local`,
          type: 'A',
          data: LOCAL_IP,
        },
        {
          name: SERVICE_TYPE,
          type: 'TXT',
          data: [`id=${HOST_ID}`, `port=${WS_PORT}`],
        },
      ],
    });
  }
});

// Advertise ourselves on startup
function advertise() {
  mdnsInstance.respond({
    answers: [
      {
        name: SERVICE_TYPE,
        type: 'SRV',
        data: {
          port: WS_PORT,
          target: `${SERVICE_NAME}.local`,
          weight: 0,
          priority: 0,
        },
      },
      {
        name: `${SERVICE_NAME}.local`,
        type: 'A',
        data: LOCAL_IP,
      },
      {
        name: SERVICE_TYPE,
        type: 'TXT',
        data: [`id=${HOST_ID}`, `port=${WS_PORT}`],
      },
    ],
  });
}

// Advertise on startup and periodically
advertise();
setInterval(advertise, 10000);

// Also query for other instances
function discoverPeers() {
  mdnsInstance.query({
    questions: [{ name: SERVICE_TYPE, type: 'SRV' }],
  });
}

mdnsInstance.on('response', (response) => {
  const answers = response.answers as Array<{ type: string; name: string; data?: unknown }>;
  const srvRecords = answers.filter(
    (a) => a.type === 'SRV' && a.name === SERVICE_TYPE
  );
  const aRecords = answers.filter(
    (a) => a.type === 'A' && a.name === `${SERVICE_NAME}.local`
  );

  if (srvRecords.length > 0 && aRecords.length > 0) {
    const ip = aRecords[0].data as string;
    const port = (srvRecords[0].data as { port: number }).port;

    // Don't log our own advertisements
    if (ip !== LOCAL_IP || port !== WS_PORT) {
      console.log(`[tinyHub] Discovered peer at ${ip}:${port}`);
    }
  }
});

discoverPeers();
setInterval(discoverPeers, 15000);

console.log(`[tinyHub] mDNS advertising on ${LOCAL_IP} as ${SERVICE_TYPE}`);
console.log(`[tinyHub] Server host ID: ${HOST_ID}`);

// ── Graceful shutdown ─────────────────────────────────────────────────────────
process.on('SIGINT', () => {
  console.log('\n[tinyHub] Shutting down...');
  mdnsInstance.destroy();
  wss.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n[tinyHub] Shutting down...');
  mdnsInstance.destroy();
  wss.close();
  process.exit(0);
});
