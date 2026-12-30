import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { PermissionStore } from '../../../../core/permissions/permission.store';
import { NotificationService } from '../../../../core/services/notification.service';
import { Button } from '../../../../shared/ui/button/button';

/** Downloads a list as CSV with the filters now applied. Hidden without the permission to export it. */
@Component({
  selector: 'app-log-export-button',
  imports: [Button],
  template: `
    @if (canExport()) {
      <app-button
        label="Export CSV"
        variant="secondary"
        loadingText="Exporting…"
        [loading]="exporting()"
        [disabled]="disabled()"
        (clicked)="export()"
      />
    }
  `,
})
export class LogExportButton {
  private readonly permissionStore = inject(PermissionStore);
  private readonly notifications = inject(NotificationService);

  /** Starts the request. Called on every click, so it reads the current filters. */
  readonly request = input.required<() => Observable<Blob>>();
  /** File name without the date and the extension. */
  readonly fileName = input.required<string>();
  readonly disabled = input(false);
  readonly permission = input('platform.audit.export');

  protected readonly canExport = computed(() => this.permissionStore.hasPermission(this.permission()));
  protected readonly exporting = signal(false);

  protected export(): void {
    this.exporting.set(true);
    this.request()().subscribe({
      next: (file) => {
        this.exporting.set(false);
        this.save(file);
      },
      error: (error: unknown) => {
        this.exporting.set(false);
        // The error interceptor already shows a message for every other failure.
        if (error instanceof HttpErrorResponse && error.status === 422) {
          this.notifications.error('Too many rows for one file. Choose a shorter date range and try again.');
        }
      },
    });
  }

  private save(file: Blob): void {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${this.fileName()}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
}
