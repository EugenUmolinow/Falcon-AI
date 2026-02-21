import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';
import type { Event } from '../shared/schema';
import { setBroadcastEvent } from './websocket-utils';

interface ExtendedWebSocket extends WebSocket {
  isAlive?: boolean;
  userId?: number;
  organizationId?: number;
}

let wss: WebSocketServer | null = null;
const clients = new Set<ExtendedWebSocket>();

function broadcastEventImpl(event: Event) {
  if (!wss) {
    console.warn('WebSocket server not initialized');
    return;
  }

  const message = JSON.stringify({
    type: 'event',
    event: event,
  });

  let sentCount = 0;
  clients.forEach((client: ExtendedWebSocket) => {
    if (client.readyState === WebSocket.OPEN) {
      // Multi-tenant isolation: only send events to clients in the same organization
      if (event.organizationId && client.organizationId && event.organizationId !== client.organizationId) {
        return; // Skip clients from different organizations
      }
      client.send(message);
      sentCount++;
    }
  });

  console.log(`Broadcasted event ${event.type} to ${sentCount} clients (org: ${event.organizationId || 'all'})`);
}

export function initWebSocketServer(server: Server) {
  wss = new WebSocketServer({ server, path: '/ws' });

  // Register the broadcast function to avoid circular dependencies
  setBroadcastEvent(broadcastEventImpl);

  console.log('WebSocket server initialized on /ws');

  wss.on('connection', (ws: ExtendedWebSocket) => {
    console.log('New WebSocket connection');
    
    ws.isAlive = true;
    clients.add(ws);

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', (message: string) => {
      try {
        const data = JSON.parse(message.toString());
        
        if (data.type === 'auth' && data.userId) {
          ws.userId = data.userId;
          ws.organizationId = data.organizationId; // Store organization ID for filtering
          console.log(`WebSocket authenticated for user ${data.userId} (org: ${data.organizationId || 'unknown'})`);
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    });

    ws.on('close', () => {
      console.log('WebSocket connection closed');
      clients.delete(ws);
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      clients.delete(ws);
    });
  });

  const heartbeatInterval = setInterval(() => {
    clients.forEach((ws: ExtendedWebSocket) => {
      if (ws.isAlive === false) {
        clients.delete(ws);
        return ws.terminate();
      }

      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  return wss;
}

export function getConnectedClientsCount(): number {
  return clients.size;
}
