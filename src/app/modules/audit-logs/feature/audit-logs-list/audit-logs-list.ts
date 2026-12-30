import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { AuditLogsService } from '../../data/audit-logs.service';
import { AuditLogEntry } from '../../data/audit-log.model';
import {
  AUDIT_LOG_DATE_RANGE_OPTIONS,
  AUDIT_LOG_EVENT_TYPE_OPTIONS,
  AUDIT_LOG_QUICK_CHIPS,
  ActiveAuditFilterChip,
  AuditDateRange,
  AuditQuickChip,
  auditLogDateRangeLabel,
  auditLogEventLabel,
  auditLogEventTone,
  auditLogUserPrimary,
  auditLogUserSecondary,
  isQuickChipActive,
  resolveAuditDateRange,
} from '../../data/audit-log-options';
import { PermissionStore } from '../../../../core/permissions/permission.store';
import { LogExportButton } from '../../ui/log-export-button/log-export-button';
import { ErrorBanner } from '../../../../shared/ui/error-banner/error-banner';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { TableSkeleton } from '../../../../shared/ui/table-skeleton/table-skeleton';
import { StatusBadge } from '../../../../shared/ui/status-badge/status-badge';
import { Button } from '../../../../shared/ui/button/button';
import { Pagination } from '../../../../shared/ui/pagination/pagination';

const PAGE_SIZE = 25;

@Component({
  selector: 'app-audit-logs-list',
  imports: [TableSkeleton, ErrorBanner, EmptyState, DatePipe, StatusBadge, Button, Pagination, LogExportButton],
  templateUrl: './audit-logs-list.html',
})
export class AuditLogsList implements OnInit {
  private readonly auditLogsService = inject(AuditLogsService);
  protected readonly permissionStore = inject(PermissionStore);

  /** True inside the Audit Logs page tabs, which already show the page title and card. */
  readonly embedded = input(false);

  protected readonly canView = computed(() => this.permissionStore.hasPermission('platform.audit.read'));
  protected readonly eventTypeOptions = AUDIT_LOG_EVENT_TYPE_OPTIONS;
  protected readonly dateRangeOptions = AUDIT_LOG_DATE_RANGE_OPTIONS;
  protected readonly quickChips = AUDIT_LOG_QUICK_CHIPS;
  protected readonly eventLabel = auditLogEventLabel;
  protected readonly eventTone = auditLogEventTone;
  protected readonly userPrimary = auditLogUserPrimary;
  protected readonly userSecondary = auditLogUserSecondary;
  protected readonly isQuickChipActive = isQuickChipActive;
  protected readonly pageSize = PAGE_SIZE;

  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly events = signal<AuditLogEntry[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly currentPage = signal(1);

  protected readonly searchDraft = signal('');
  protected readonly eventTypeDraft = signal('');
  protected readonly dateRangeDraft = signal<AuditDateRange>('');

  protected readonly search = signal('');
  protected readonly eventTypeFilter = signal('');
  protected readonly dateRangeFilter = signal<AuditDateRange>('');

  protected readonly hasActiveFilters = computed(
    () =>
      this.search().trim().length > 0 ||
      this.eventTypeFilter().length > 0 ||
      this.dateRangeFilter().length > 0,
  );

  protected readonly activeFilterChips = computed((): ActiveAuditFilterChip[] => {
    const chips: ActiveAuditFilterChip[] = [];
    const search = this.search().trim();

    if (search.length > 0) {
      chips.push({ id: 'search', label: `Search: ${search}` });
    }

    const eventType = this.eventTypeFilter();
    if (eventType.length > 0) {
      chips.push({ id: 'eventType', label: auditLogEventLabel(eventType) });
    }

    const dateRange = this.dateRangeFilter();
    if (dateRange.length > 0) {
      chips.push({ id: 'dateRange', label: auditLogDateRangeLabel(dateRange) });
    }

    return chips;
  });

  protected readonly exportRequest = () =>
    this.auditLogsService.exportSignInEvents({
      eventType: this.eventTypeFilter(),
      search: this.search(),
      ...resolveAuditDateRange(this.dateRangeFilter()),
    });

  /** Responses for an older request are dropped, so a slow page never overwrites a newer one. */
  private requestSequence = 0;

  ngOnInit(): void {
    if (!this.canView()) {
      return;
    }
    this.loadEvents();
  }

  protected onSearchDraftChange(value: string): void {
    this.searchDraft.set(value);
  }

  protected onEventTypeDraftChange(value: string): void {
    this.eventTypeDraft.set(value);
  }

  protected onDateRangeDraftChange(value: string): void {
    this.dateRangeDraft.set(value as AuditDateRange);
  }

  protected applyFilters(): void {
    this.search.set(this.searchDraft().trim());
    this.eventTypeFilter.set(this.eventTypeDraft());
    this.dateRangeFilter.set(this.dateRangeDraft());
    this.goToPage(1);
  }

  protected resetFilters(): void {
    this.searchDraft.set('');
    this.eventTypeDraft.set('');
    this.dateRangeDraft.set('');
    this.search.set('');
    this.eventTypeFilter.set('');
    this.dateRangeFilter.set('');
    this.goToPage(1);
  }

  protected applyQuickChip(chip: AuditQuickChip): void {
    this.searchDraft.set('');
    this.eventTypeDraft.set(chip.eventType);
    this.dateRangeDraft.set(chip.dateRange);
    this.search.set('');
    this.eventTypeFilter.set(chip.eventType);
    this.dateRangeFilter.set(chip.dateRange);
    this.goToPage(1);
  }

  protected removeActiveFilterChip(chipId: string): void {
    if (chipId === 'search') {
      this.searchDraft.set('');
      this.search.set('');
    } else if (chipId === 'eventType') {
      this.eventTypeDraft.set('');
      this.eventTypeFilter.set('');
    } else if (chipId === 'dateRange') {
      this.dateRangeDraft.set('');
      this.dateRangeFilter.set('');
    }

    this.goToPage(1);
  }

  protected goToPage(page: number): void {
    this.currentPage.set(page);
    this.loadEvents();
  }

  protected loadEvents(): void {
    const sequence = ++this.requestSequence;
    const { from, to } = resolveAuditDateRange(this.dateRangeFilter());
    this.loading.set(true);
    this.errorMessage.set(null);

    this.auditLogsService
      .listSignInEvents({
        page: this.currentPage(),
        pageSize: PAGE_SIZE,
        eventType: this.eventTypeFilter(),
        search: this.search(),
        from,
        to,
      })
      .subscribe({
        next: (page) => {
          if (sequence !== this.requestSequence) return;
          this.events.set(page.items);
          this.totalCount.set(page.totalCount);
          this.loading.set(false);
        },
        error: () => {
          if (sequence !== this.requestSequence) return;
          this.errorMessage.set('Something went wrong. Please try again.');
          this.loading.set(false);
        },
      });
  }
}
