import { DatePipe, TitleCasePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { PermissionStore } from '../../../../core/permissions/permission.store';
import { Button } from '../../../../shared/ui/button/button';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { ErrorBanner } from '../../../../shared/ui/error-banner/error-banner';
import { Pagination } from '../../../../shared/ui/pagination/pagination';
import { TableSkeleton } from '../../../../shared/ui/table-skeleton/table-skeleton';
import {
  AUDIT_LOG_DATE_RANGE_OPTIONS,
  AuditDateRange,
  resolveAuditDateRange,
} from '../../../audit-logs/data/audit-log-options';
import { LogExportButton } from '../../../audit-logs/ui/log-export-button/log-export-button';
import {
  EvidenceFilters,
  LegalAcceptance,
  MonitoringConsent,
  allowedPermissionsLabel,
} from '../../data/compliance-evidence.model';
import { ComplianceEvidenceService } from '../../data/compliance-evidence.service';
import { LEGAL_DOCUMENT_TYPE_OPTIONS, legalDocumentTypeLabel } from '../../data/legal-document.model';
import { LegalTabs } from '../../ui/legal-tabs/legal-tabs';

const PAGE_SIZE = 25;

export type EvidenceKind = 'acceptances' | 'consents';

/** Who accepted which legal document, and what employees allowed for tray monitoring. Read only. */
@Component({
  selector: 'app-compliance-evidence',
  imports: [Button, DatePipe, EmptyState, ErrorBanner, LegalTabs, LogExportButton, Pagination, TableSkeleton, TitleCasePipe],
  templateUrl: './compliance-evidence.html',
})
export class ComplianceEvidence implements OnInit {
  private readonly evidence = inject(ComplianceEvidenceService);
  private readonly permissionStore = inject(PermissionStore);

  protected readonly canView = computed(() => this.permissionStore.hasPermission('platform.compliance.read'));
  protected readonly documentTypeOptions = LEGAL_DOCUMENT_TYPE_OPTIONS;
  protected readonly dateRangeOptions = AUDIT_LOG_DATE_RANGE_OPTIONS;
  protected readonly documentTypeLabel = legalDocumentTypeLabel;
  protected readonly allowedLabel = allowedPermissionsLabel;
  protected readonly pageSize = PAGE_SIZE;
  protected readonly kinds: { id: EvidenceKind; label: string }[] = [
    { id: 'acceptances', label: 'Document acceptances' },
    { id: 'consents', label: 'Monitoring consents' },
  ];

  protected readonly kind = signal<EvidenceKind>('acceptances');
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly acceptances = signal<LegalAcceptance[]>([]);
  protected readonly consents = signal<MonitoringConsent[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly currentPage = signal(1);

  protected readonly searchDraft = signal('');
  protected readonly documentTypeDraft = signal('');
  protected readonly versionDraft = signal('');
  protected readonly dateRangeDraft = signal<AuditDateRange>('');

  /** The filters now applied. The drafts above are only what is typed in the form. */
  private readonly applied = signal({ search: '', documentType: '', documentVersion: '', dateRange: '' as AuditDateRange });
  /** Set by choosing a company name in the table. */
  protected readonly company = signal<{ id: string; name: string } | null>(null);

  protected readonly hasActiveFilters = computed(
    () => this.company() !== null || Object.values(this.applied()).some((value) => value !== ''),
  );

  protected readonly exportRequest = (): Observable<Blob> =>
    this.kind() === 'acceptances'
      ? this.evidence.exportAcceptances(this.filters())
      : this.evidence.exportMonitoringConsents(this.filters());

  /** Responses for an older request are dropped, so a slow page never overwrites a newer one. */
  private requestSequence = 0;

  ngOnInit(): void {
    if (this.canView()) {
      this.load();
    }
  }

  protected selectKind(kind: EvidenceKind): void {
    if (kind === this.kind()) {
      return;
    }
    this.kind.set(kind);
    this.totalCount.set(0);
    this.applyFilters();
  }

  protected applyFilters(): void {
    const documents = this.kind() === 'acceptances';
    this.applied.set({
      search: this.searchDraft().trim(),
      documentType: documents ? this.documentTypeDraft() : '',
      documentVersion: documents ? this.versionDraft().trim() : '',
      dateRange: this.dateRangeDraft(),
    });
    this.goToPage(1);
  }

  protected resetFilters(): void {
    this.searchDraft.set('');
    this.documentTypeDraft.set('');
    this.versionDraft.set('');
    this.dateRangeDraft.set('');
    this.company.set(null);
    this.applyFilters();
  }

  protected filterByCompany(id: string, name: string | null): void {
    this.company.set({ id, name: name ?? id });
    this.goToPage(1);
  }

  protected clearCompany(): void {
    this.company.set(null);
    this.goToPage(1);
  }

  protected goToPage(page: number): void {
    this.currentPage.set(page);
    this.load();
  }

  protected load(): void {
    if (this.kind() === 'acceptances') {
      this.read(this.evidence.listAcceptances(this.query()), this.acceptances);
    } else {
      this.read(this.evidence.listMonitoringConsents(this.query()), this.consents);
    }
  }

  private read<T>(
    request: Observable<{ items: T[]; totalCount: number }>,
    target: { set(items: T[]): void },
  ): void {
    const sequence = ++this.requestSequence;
    this.loading.set(true);
    this.errorMessage.set(null);

    request.subscribe({
      next: (page) => {
        if (sequence !== this.requestSequence) return;
        target.set(page.items);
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

  private query() {
    return { page: this.currentPage(), pageSize: PAGE_SIZE, ...this.filters() };
  }

  private filters(): EvidenceFilters {
    const { search, documentType, documentVersion, dateRange } = this.applied();
    return { tenantId: this.company()?.id, search, documentType, documentVersion, ...resolveAuditDateRange(dateRange) };
  }
}
