import { Injectable, signal } from '@angular/core';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface Notification {
  id: string;
  type: NotificationType;
  message: string;
  /** Id that support can look up in the server logs. */
  reference?: string;
}

const VISIBLE_MS = 5000;
/** Long enough to read the toast and copy the reference. */
const VISIBLE_WITH_REFERENCE_MS = 15000;

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly _notifications = signal<Notification[]>([]);
  readonly notifications = this._notifications.asReadonly();

  show(type: NotificationType, message: string, reference?: string): void {
    const notification: Notification = { id: crypto.randomUUID(), type, message, reference };
    this._notifications.update((list) => [...list, notification]);
    setTimeout(
      () => this.dismiss(notification.id),
      reference ? VISIBLE_WITH_REFERENCE_MS : VISIBLE_MS,
    );
  }

  success(message: string): void {
    this.show('success', message);
  }

  error(message: string, reference?: string): void {
    this.show('error', message, reference);
  }

  warning(message: string): void {
    this.show('warning', message);
  }

  info(message: string): void {
    this.show('info', message);
  }

  dismiss(id: string): void {
    this._notifications.update((list) => list.filter((n) => n.id !== id));
  }
}