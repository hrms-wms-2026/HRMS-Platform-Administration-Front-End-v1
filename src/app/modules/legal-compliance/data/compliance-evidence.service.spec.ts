import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { MonitoringConsent, allowedPermissionsLabel } from './compliance-evidence.model';
import { ComplianceEvidenceService } from './compliance-evidence.service';

describe('ComplianceEvidenceService', () => {
  const base = `${environment.apiUrl}/compliance`;
  const from = new Date('2026-12-01T00:00:00Z');
  let service: ComplianceEvidenceService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ComplianceEvidenceService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends only the filters that are set', () => {
    service
      .listAcceptances({ page: 2, pageSize: 25, tenantId: 't1', search: '', documentType: 'terms', documentVersion: '2.0', from, to: null })
      .subscribe();

    const request = http.expectOne((r) => r.url === `${base}/acceptances`).request;
    expect(request.params.keys().sort()).toEqual(['document_type', 'document_version', 'from', 'page', 'page_size', 'tenant_id']);
    expect(request.params.get('from')).toBe('2026-12-01T00:00:00.000Z');
    expect(request.withCredentials).toBe(true);
  });

  it('reads monitoring consents from their own address', () => {
    service.listMonitoringConsents({ page: 1, pageSize: 25, search: 'ravi' }).subscribe();

    const request = http.expectOne((r) => r.url === `${base}/monitoring-consents`).request;
    expect(request.params.get('search')).toBe('ravi');
  });

  it('exports with the same filters, as a file', () => {
    service.exportAcceptances({ tenantId: 't1', documentType: 'terms', from }).subscribe();
    service.exportMonitoringConsents({ search: 'ravi' }).subscribe();

    const acceptances = http.expectOne(`${base}/acceptances/export`).request;
    expect(acceptances.method).toBe('POST');
    expect(acceptances.responseType).toBe('blob');
    expect(acceptances.body).toEqual({ tenantId: 't1', search: null, documentType: 'terms', documentVersion: null, from, to: null });
    const consents = http.expectOne(`${base}/monitoring-consents/export`).request;
    expect(consents.body).toEqual({ tenantId: null, search: 'ravi', from: null, to: null });
  });

  it('names what an employee allowed', () => {
    const consent = { screenMonitoring: true, appTracking: false, cameraAccess: true } as MonitoringConsent;

    expect(allowedPermissionsLabel(consent)).toBe('Screen, Camera');
    expect(allowedPermissionsLabel({} as MonitoringConsent)).toBe('Nothing');
  });
});
