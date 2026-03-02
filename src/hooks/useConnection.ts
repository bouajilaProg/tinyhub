import { useState, useEffect, useCallback } from 'react';
import { wsService } from '../services/websocket';
import type { Peer } from '../types';

const DEVICE_NAME_KEY = 'tinyhub-device-name';
const WS_URL_KEY = 'tinyhub-ws-url';

function getDefaultWsUrl() {
  const host = window.location.hostname || 'localhost';
  return `ws://${host}:8787`;
}

export function useConnection() {
  const [peers, setPeers] = useState<Peer[]>([]);
  const [status, setStatus] = useState<'disconnected' | 'connected' | 'error'>('disconnected');
  const [myId, setMyId] = useState('');
  const [deviceName, setDeviceName] = useState(() => {
    return localStorage.getItem(DEVICE_NAME_KEY) || '';
  });
  const [wsUrl, setWsUrl] = useState(() => {
    return localStorage.getItem(WS_URL_KEY) || getDefaultWsUrl();
  });

  const connect = useCallback((name: string, url?: string) => {
    const finalUrl = url || wsUrl;
    localStorage.setItem(DEVICE_NAME_KEY, name);
    localStorage.setItem(WS_URL_KEY, finalUrl);
    setDeviceName(name);
    setWsUrl(finalUrl);
    wsService.connect(finalUrl, name);
  }, [wsUrl]);

  useEffect(() => {
    const unsubs = [
      wsService.on('connection', (data) => {
        setStatus(data.status);
      }),
      wsService.on('welcome', (data) => {
        setMyId(data.id);
      }),
      wsService.on('peers', (data) => {
        // Filter out ourselves
        setPeers(data.peers.filter((p) => p.id !== wsService.id));
      }),
    ];

    return () => unsubs.forEach((unsub) => unsub());
  }, []);

  // Auto-connect if we have saved credentials
  useEffect(() => {
    if (deviceName && !wsService.connected) {
      wsService.connect(wsUrl, deviceName);
    }
  }, []);

  return {
    peers,
    status,
    myId,
    deviceName,
    wsUrl,
    connect,
    disconnect: () => wsService.disconnect(),
  };
}
