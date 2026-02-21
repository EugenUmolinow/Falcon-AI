import { useEffect, useRef, useState, useCallback } from 'react';
import type { Event } from '../../../shared/schema';

interface WebSocketMessage {
  type: string;
  event?: Event;
}

type EventHandler = (event: Event) => void;

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttempts = useRef(0);
  const shouldReconnectRef = useRef(true);
  const [isConnected, setIsConnected] = useState(false);
  const [events, setEvents] = useState<Event[]>([]);
  const eventHandlersRef = useRef<Set<EventHandler>>(new Set());

  const connect = useCallback(() => {
    // Reset reconnect flag to allow reconnections
    shouldReconnectRef.current = true;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = async () => {
        console.log('WebSocket connected');
        setIsConnected(true);
        reconnectAttempts.current = 0;

        // Fetch current user and send auth message
        try {
          const response = await fetch('/api/auth/me');
          if (response.ok) {
            const data = await response.json();
            if (data.user) {
              ws.send(JSON.stringify({
                type: 'auth',
                userId: data.user.id,
                organizationId: data.user.organizationId,
              }));
              console.log(`WebSocket authenticated: user ${data.user.id}, org ${data.user.organizationId}`);
            }
          }
        } catch (error) {
          console.error('Failed to authenticate WebSocket:', error);
        }
      };

      ws.onmessage = (messageEvent) => {
        try {
          const data: WebSocketMessage = JSON.parse(messageEvent.data);
          
          if (data.type === 'event' && data.event) {
            setEvents((prev) => [...prev, data.event!]);
            
            // Notify all registered handlers
            eventHandlersRef.current.forEach((handler) => {
              handler(data.event!);
            });
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        setIsConnected(false);
        wsRef.current = null;

        // Only reconnect if shouldReconnect flag is true
        if (!shouldReconnectRef.current) {
          console.log('Intentional disconnect - not reconnecting');
          return;
        }

        // Attempt to reconnect with exponential backoff
        const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
        reconnectAttempts.current++;
        
        reconnectTimeoutRef.current = setTimeout(() => {
          console.log(`Reconnecting... (attempt ${reconnectAttempts.current})`);
          connect();
        }, delay);
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
      };
    } catch (error) {
      console.error('Error creating WebSocket:', error);
    }
  }, []);

  const disconnect = useCallback(() => {
    // Set flag to prevent reconnection
    shouldReconnectRef.current = false;

    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    setIsConnected(false);
  }, []);

  const subscribe = useCallback((handler: EventHandler) => {
    eventHandlersRef.current.add(handler);
    
    return () => {
      eventHandlersRef.current.delete(handler);
    };
  }, []);

  const clearEvents = useCallback(() => {
    setEvents([]);
  }, []);

  useEffect(() => {
    connect();

    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    isConnected,
    events,
    subscribe,
    clearEvents,
  };
}
