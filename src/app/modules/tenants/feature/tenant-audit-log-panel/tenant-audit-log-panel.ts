import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { TenantAdminService } from '../../data/tenant-admin.service';
import { TenantAuditLogEntry } from '../../data/tenant-admin.model';
import {
  AUDIT_LOG_DATE_RANGE_OPTIONS,
  AuditDateRange,
  resolveAuditDateRange,
} from '../../../audit-logs/data/audit-log-options';
import { LogExportButton } from '../../../audit-logs/ui/log-export-button/log-export-button';
import { Button } from '../../../../shared/ui/button/button';
import { TableSkeleton } from '../../../../shared/ui/table-skeleton/table-skeleton';
import { ErrorBanner } from '../../../../shared/ui/error-banner/error-banner';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { Pagination } from '../../../../shared/ui/pagination/pagination';

const PAGE_SIZE = 25;

@Component({
  selector: 'app-tenant-audit-log-panel',
  imports: [DatePipe, TableSkeleton, ErrorBanner, EmptyState, Button, Pagination, LogExportButton],
  templateUrl: './tenant-audit-log-panel.html',
})
export class TenantAuditLogPanel implements OnInit {
  private readonly tenantAdminService = inject(TenantAdminService);

  readonly tenantId = input.required<string>();

  protected readonly dateRangeOptions = AUDIT_LOG_DATE_RANGE_OPTIONS;
  protected readonly pageSize = PAGE_SIZE;
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly entries = signal<TenantAuditLogEntry[]>([]);
  protected readonly total = signal(0);
  protected readonly currentPage = signal(1);

  protected readonly expandedId = signal<string | null>(null);

  protected readonly searchDraft = signal('');
  protected readonly dateRangeDraft = signal<AuditDateRange>('');
  protected readonly search = signal('');
  protected readonly dateRange = signal<AuditDateRange>('');
  protected readonly hasActiveFilters = computed(() => this.search() !== '' || this.dateRange() !== '');

  protected readonly exportRequest = () =>
    this.tenantAdminService.exportAuditLog(this.tenantId(), {
      search: this.search(),
      ...resolveAuditDateRange(this.dateRange()),
    });

  /** Responses for an older request are dropped, so a slow page never overwrites a newer one. */
  private requestSequence = 0;

  ngOnInit(): void {
    this.loadEntries();
  }

  protected onDateRangeDraftChange(value: string): void {
    this.dateRangeDraft.set(value as AuditDateRange);
  }

  protected applyFilters(): void {
    this.search.set(this.searchDraft().trim());
    this.dateRange.set(this.dateRangeDraft());
    this.goToPage(1);
  }

  protected resetFilters(): void {
    this.searchDraft.set('');
    this.dateRangeDraft.set('');
    this.applyFilters();
  }

  protected goToPage(page: number): void {
    this.currentPage.set(page);
    this.loadEntries();
  }

  protected toggleDetails(entry: TenantAuditLogEntry): void {
    this.expandedId.set(this.expandedId() === entry.id ? null : entry.id);
  }

  protected loadEntries(): void {
    const sequence = ++this.requestSequence;
    const { from, to } = resolveAuditDateRange(this.dateRange());
    this.loading.set(true);
    this.errorMessage.set(null);
    this.expandedId.set(null);

    this.tenantAdminService
      .listAuditLog(this.tenantId(), {
        page: this.currentPage(),
        pageSize: PAGE_SIZE,
        search: this.search(),
        from,
        to,
      })
      .subscribe({
        next: (response) => {
          if (sequence !== this.requestSequence) return;
          this.entries.set(response.items);
          this.total.set(response.totalCount);
          this.loading.set(false);
        },
        error: () => {
          if (sequence !== this.requestSequence) return;
          this.errorMessage.set('Could not load the audit log.');
          this.loading.set(false);
        },
      });
  }
}
