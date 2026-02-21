import { useEffect, useRef, useCallback, useState } from 'react';

export interface WebSocketEvent {
  type: string;
  entityType?: string;
  entityId?: number;
  data?: any;
  createdAt?: Date;
}

interface WebSocketMessage {
  type: 'event';
  event: WebSocketEvent;
}

interface UseWebSocketOptions {
  onEvent?: (event: WebSocketEvent) => void;
  userId?: number;
  organizationId?: number;
  reconnect?: boolean;
  reconnectInterval?: number;
}

export function useWebSocket(options: UseWebSocketOptions = {}) {
  const {
    onEvent,
    userId,
    organizationId,
    reconnect = true,
    reconnectInterval = 5000,
  } = options;

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const shouldReconnectRef = useRef(reconnect);
  const onEventRef = useRef(onEvent);
  const [isConnected, setIsConnected] = useState(false);

  // Keep onEvent ref up to date without triggering reconnects
  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    console.log('[WebSocket] Connecting to:', wsUrl);
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log('[WebSocket] Connected');
      setIsConnected(true);
      
      // Authenticate if userId provided
      if (userId) {
        ws.send(JSON.stringify({ type: 'auth', userId, organizationId }));
        console.log(`[WebSocket] Authenticated with userId: ${userId}, organizationId: ${organizationId}`);
      }
    };

    ws.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        
        if (message.type === 'event' && message.event) {
          console.log('[WebSocket] Received event:', message.event.type);
          onEventRef.current?.(message.event);
        }
      } catch (error) {
        console.error('[WebSocket] Error parsing message:', error);
      }
    };

    ws.onerror = (error) => {
      console.error('[WebSocket] Error:', error);
    };

    ws.onclose = () => {
      console.log('[WebSocket] Disconnected');
      wsRef.current = null;
      setIsConnected(false);

      // Attempt reconnection if enabled
      if (shouldReconnectRef.current) {
        console.log(`[WebSocket] Reconnecting in ${reconnectInterval}ms...`);
        reconnectTimeoutRef.current = setTimeout(() => {
          // Double-check shouldReconnect before attempting to reconnect
          if (shouldReconnectRef.current) {
            connect();
          }
        }, reconnectInterval);
      }
    };

    wsRef.current = ws;
  }, [userId, organizationId, reconnectInterval]);

  useEffect(() => {
    shouldReconnectRef.current = reconnect;
  }, [reconnect]);

  useEffect(() => {
    connect();

    return () => {
      shouldReconnectRef.current = false;
      
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect]);

  const disconnect = useCallback(() => {
    shouldReconnectRef.current = false;
    
    // Clear any pending reconnect timeout
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    if (wsRef.current) {
      wsRef.current.close();
    }
  }, []);

  return {
    disconnect,
    isConnected,
  };
}
