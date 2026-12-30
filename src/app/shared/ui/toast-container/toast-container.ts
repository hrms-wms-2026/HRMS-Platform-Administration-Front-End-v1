import { Component, inject, signal } from '@angular/core';
import { NotificationService, NotificationType } from '../../../core/services/notification.service';

const TONE_CLASSES: Record<NotificationType, string> = {
  success: 'border-green-200 bg-green-50 text-green-700',
  error: 'border-red-200 bg-red-50 text-red-700',
  warning: 'border-amber-200 bg-amber-50 text-amber-700',
  info: 'border-blue-200 bg-blue-50 text-blue-700',
};

@Component({
  selector: 'app-toast-container',
  template: `
    <div class="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      @for (notification of notificationService.notifications(); track notification.id) {
        <div
          class="pointer-events-auto flex items-center gap-3 rounded-lg border px-4 py-3 text-sm font-medium shadow-md"
          [class]="toneClasses(notification.type)"
          role="status"
        >
          <span>{{ notification.message }}</span>
          @if (notification.reference; as reference) {
            <button
              type="button"
              class="whitespace-nowrap text-xs font-semibold underline opacity-70 hover:opacity-100"
              [title]="reference"
              (click)="copyReference(reference)"
            >
              {{ copied() === reference ? 'Copied' : 'Copy reference' }}
            </button>
          }
          <button
            type="button"
            class="text-xs font-semibold opacity-70 hover:opacity-100"
            (click)="notificationService.dismiss(notification.id)"
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainer {
  protected readonly notificationService = inject(NotificationService);

  protected readonly copied = signal<string | null>(null);

  protected async copyReference(reference: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(reference);
      this.copied.set(reference);
    } catch {
      this.notificationService.info(`Reference: ${reference}`);
    }
  }

  protected toneClasses(type: NotificationType): string {
    return TONE_CLASSES[type];
  }
}
