import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { API_ENDPOINTS } from '../../../core/config/api-endpoints';
import {
  EvidenceFilters,
  EvidencePage,
  EvidenceQuery,
  LegalAcceptance,
  MonitoringConsent,
} from './compliance-evidence.model';

/** Evidence of what users agreed to, across all tenants. Read only. */
@Injectable({ providedIn: 'root' })
export class ComplianceEvidenceService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  listAcceptances(query: EvidenceQuery): Observable<EvidencePage<LegalAcceptance>> {
    return this.list(API_ENDPOINTS.complianceEvidence.acceptances, query);
  }

  listMonitoringConsents(query: EvidenceQuery): Observable<EvidencePage<MonitoringConsent>> {
    return this.list(API_ENDPOINTS.complianceEvidence.monitoringConsents, query);
  }

  /** The rows that match the filters, as CSV. 422 when too many rows match for one file. */
  exportAcceptances(filters: EvidenceFilters): Observable<Blob> {
    return this.download(API_ENDPOINTS.complianceEvidence.exportAcceptances, {
      ...this.commonBody(filters),
      documentType: filters.documentType || null,
      documentVersion: filters.documentVersion || null,
    });
  }

  /** The rows that match the filters, as CSV. 422 when too many rows match for one file. */
  exportMonitoringConsents(filters: EvidenceFilters): Observable<Blob> {
    return this.download(API_ENDPOINTS.complianceEvidence.exportMonitoringConsents, this.commonBody(filters));
  }

  private list<T>(path: string, query: EvidenceQuery): Observable<EvidencePage<T>> {
    let params = new HttpParams().set('page', query.page).set('page_size', query.pageSize);
    const optional: Record<string, string | undefined> = {
      tenant_id: query.tenantId,
      document_type: query.documentType,
      document_version: query.documentVersion,
      search: query.search,
      from: query.from?.toISOString(),
      to: query.to?.toISOString(),
    };
    for (const [name, value] of Object.entries(optional)) {
      if (value) {
        params = params.set(name, value);
      }
    }
    return this.http.get<EvidencePage<T>>(`${this.baseUrl}${path}`, { params, withCredentials: true });
  }

  private download(path: string, body: object): Observable<Blob> {
    return this.http.post(`${this.baseUrl}${path}`, body, { withCredentials: true, responseType: 'blob' });
  }

  private commonBody(filters: EvidenceFilters) {
    return {
      tenantId: filters.tenantId || null,
      search: filters.search || null,
      from: filters.from ?? null,
      to: filters.to ?? null,
    };
  }
}
