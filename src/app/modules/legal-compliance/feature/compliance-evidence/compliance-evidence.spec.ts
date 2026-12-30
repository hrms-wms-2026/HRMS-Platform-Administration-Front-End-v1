import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { PermissionStore } from '../../../../core/permissions/permission.store';
import { EvidencePage, LegalAcceptance, MonitoringConsent } from '../../data/compliance-evidence.model';
import { ComplianceEvidenceService } from '../../data/compliance-evidence.service';
import { ComplianceEvidence } from './compliance-evidence';

const JANE: LegalAcceptance = {
  id: 'a1', decidedAt: '2026-12-30T10:00:00Z', tenantId: 't1', tenantName: 'Acme Ltd', userId: 'u1', userName: 'Jane Doe',
  userEmail: 'jane@acme.test', documentType: 'terms', documentVersion: '2.0', decision: 'accepted', required: true,
  ipAddress: '10.0.0.1', userAgent: null, source: 'web',
};
const DELETED: LegalAcceptance = { ...JANE, id: 'a2', userId: 'u-gone', userName: null, userEmail: null };
const RAVI: MonitoringConsent = {
  id: 'c1', acceptedAt: '2026-12-29T10:00:00Z', tenantId: 't2', tenantName: 'Globex', employeeId: 'e1', employeeNumber: 'GX-7',
  employeeName: 'Ravi Kumar', employeeEmail: 'ravi@globex.test', deviceRegistrationId: 'd1', deviceName: 'RAVI-LAPTOP',
  deviceOs: 'Windows 11', screenMonitoring: true, appTracking: true, locationAccess: false, cameraAccess: false,
  notifications: false, keyboardMouse: false,
};

function pageOf<T>(items: T[], totalCount = items.length): EvidencePage<T> {
  return { items, totalCount, page: 1, pageSize: 25 };
}

describe('ComplianceEvidence', () => {
  let service: Record<'listAcceptances' | 'listMonitoringConsents' | 'exportAcceptances' | 'exportMonitoringConsents', jest.Mock>;
  let allowed: boolean;

  beforeEach(() => {
    allowed = true;
    URL.createObjectURL = jest.fn(() => 'blob:evidence');
    URL.revokeObjectURL = jest.fn();
    jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    service = {
      listAcceptances: jest.fn(() => of(pageOf([JANE, DELETED], 60))),
      listMonitoringConsents: jest.fn(() => of(pageOf([RAVI]))),
      exportAcceptances: jest.fn(() => of(new Blob())),
      exportMonitoringConsents: jest.fn(() => of(new Blob())),
    };
    TestBed.configureTestingModule({
      imports: [ComplianceEvidence],
      providers: [
        provideRouter([]),
        { provide: ComplianceEvidenceService, useValue: service },
        {
          provide: PermissionStore,
          useValue: { hasPermission: (code: string) => allowed && code === 'platform.compliance.read' },
        },
      ],
    });
  });

  afterEach(() => jest.restoreAllMocks());

  function open(): ComponentFixture<ComplianceEvidence> {
    const fixture = TestBed.createComponent(ComplianceEvidence);
    fixture.detectChanges();
    return fixture;
  }

  function text(fixture: ComponentFixture<ComplianceEvidence>): string {
    return fixture.nativeElement.textContent;
  }

  function press(fixture: ComponentFixture<ComplianceEvidence>, label: string): void {
    const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    buttons.find((button) => (button.getAttribute('aria-label') ?? button.textContent)!.trim() === label)!.click();
    fixture.detectChanges();
  }

  function fill(fixture: ComponentFixture<ComplianceEvidence>, id: string, value: string, event = 'input'): void {
    const field = fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;
    field.value = value;
    field.dispatchEvent(new Event(event));
  }

  it('shows who accepted what, and keeps the id of a deleted user', () => {
    const shown = text(open());

    expect(shown).toContain('Jane Doe');
    expect(shown).toContain('Terms of Service v2.0');
    expect(shown).toContain('Deleted user');
    expect(shown).toContain('u-gone');
    expect(shown).toContain('60 records');
  });

  it('loads nothing without the permission', () => {
    allowed = false;

    expect(text(open())).toContain('No permission to view page');
    expect(service.listAcceptances).not.toHaveBeenCalled();
  });

  it('sends the filters only when they are applied, from page 1', () => {
    const fixture = open();
    fill(fixture, 'evidenceSearch', ' jane ');
    fill(fixture, 'evidenceDocument', 'terms', 'change');
    fill(fixture, 'evidenceVersion', '2.0');
    expect(service.listAcceptances).toHaveBeenCalledTimes(1);

    press(fixture, 'Apply');

    expect(service.listAcceptances).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, search: 'jane', documentType: 'terms', documentVersion: '2.0' }),
    );
  });

  it('shows one company when its name is chosen, until the filter is removed', () => {
    const fixture = open();
    press(fixture, 'Acme Ltd');
    expect(service.listAcceptances).toHaveBeenLastCalledWith(expect.objectContaining({ tenantId: 't1' }));
    expect(text(fixture)).toContain('Company: Acme Ltd');

    press(fixture, 'Remove company filter Acme Ltd');
    expect(service.listAcceptances).toHaveBeenLastCalledWith(expect.objectContaining({ tenantId: undefined }));
  });

  it('switches to monitoring consents without the document filters', () => {
    const fixture = open();
    fill(fixture, 'evidenceDocument', 'terms', 'change');
    press(fixture, 'Monitoring consents');

    expect(service.listMonitoringConsents).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, documentType: '' }));
    expect(text(fixture)).toContain('Ravi Kumar');
    expect(text(fixture)).toContain('Screen, Apps');
    expect(fixture.nativeElement.querySelector('#evidenceDocument')).toBeNull();
  });

  it('exports the list on screen with the filters now applied', () => {
    const fixture = open();
    press(fixture, 'Acme Ltd');
    press(fixture, 'Export CSV');
    expect(service.exportAcceptances).toHaveBeenCalledWith(expect.objectContaining({ tenantId: 't1' }));

    press(fixture, 'Monitoring consents');
    press(fixture, 'Export CSV');
    expect(service.exportMonitoringConsents).toHaveBeenCalledWith(expect.objectContaining({ tenantId: 't1' }));
  });

  it('drops the answer to an older request', () => {
    const slow = new Subject<EvidencePage<LegalAcceptance>>();
    service.listAcceptances.mockReturnValueOnce(slow);
    const fixture = open();
    press(fixture, 'Monitoring consents');

    slow.next(pageOf([JANE], 99));
    fixture.detectChanges();

    expect(text(fixture)).toContain('1 record');
    expect(text(fixture)).toContain('Ravi Kumar');
  });

  it('offers to try again after a failure, and says when nothing matches', () => {
    service.listAcceptances.mockReturnValueOnce(throwError(() => new Error('down'))).mockReturnValue(of(pageOf([])));
    const fixture = open();
    expect(text(fixture)).toContain('Something went wrong');

    fill(fixture, 'evidenceSearch', 'nobody');
    press(fixture, 'Apply');
    expect(text(fixture)).toContain('No records match your filters');
  });
});
