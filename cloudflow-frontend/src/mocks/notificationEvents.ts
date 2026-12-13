export type NotificationEventKind =
  | "NOTIFICATION_CREATED"
  | "NOTIFICATION_UPDATED"
  | "NOTIFICATION_CLEARED"
  | "PREFERENCES_UPDATED";

export interface SimulatedNotificationEvent {
  type: NotificationEventKind;
  recipientUserId: number;
  notificationId?: string;
  timestamp: string;
}

type NotificationEventListener = (event: SimulatedNotificationEvent) => void;

const listeners = new Set<NotificationEventListener>();

/**
 * Lightweight simulated frontend subscription channel for local mock updates.
 * Not a production WebSocket/Socket.IO transport and uses no polling/timers.
 */
export function subscribeNotificationUpdates(
  listener: NotificationEventListener
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitNotificationEvent(event: SimulatedNotificationEvent): void {
  listeners.forEach((listener) => {
    try {
      listener(event);
    } catch {
      // Ignore individual subscriber errors so other listeners continue cleanly.
    }
  });
}

export function getActiveNotificationListenerCount(): number {
  return listeners.size;
}
