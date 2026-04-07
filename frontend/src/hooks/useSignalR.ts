import { useEffect, useRef } from 'react';
import * as signalR from '@microsoft/signalr';
import { useStore } from '../lib/store';

export function useSignalR() {
  const connectionRef = useRef<signalR.HubConnection | null>(null);
  const { updatePrices, setConnected } = useStore();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl('/hubs/prices', { accessTokenFactory: () => token })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    connection.on('PriceUpdate', (prices) => {
      updatePrices(prices);
    });

    connection.onclose(() => setConnected(false));
    connection.onreconnected(() => setConnected(true));

    connection.start()
      .then(() => setConnected(true))
      .catch(err => console.error('SignalR connection failed:', err));

    connectionRef.current = connection;

    return () => {
      connection.stop();
    };
  }, []);
}
