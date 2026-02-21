// Shared WebSocket utilities to avoid circular dependencies
import type { Event } from '../shared/schema';

let broadcastFunction: ((event: Event) => void) | null = null;

export function setBroadcastEvent(fn: (event: Event) => void) {
  broadcastFunction = fn;
}

export function broadcastEvent(event: Event) {
  if (broadcastFunction) {
    broadcastFunction(event);
  }
}
