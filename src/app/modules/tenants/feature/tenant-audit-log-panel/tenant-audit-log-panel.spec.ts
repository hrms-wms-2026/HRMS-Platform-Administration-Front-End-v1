import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { TenantAuditLogPanel } from './tenant-audit-log-panel';
import { TenantAdminService } from '../../data/tenant-admin.service';

describe('TenantAuditLogPanel', () => {
  let tenantAdminService: { listAuditLog: jest.Mock };

  const entry = {
    id: 'entry-1',
    userId: 'user-1',
    userEmail: 'jane@acme.test',
    action: 'tenant.suspended',
    resourceType: 'tenant',
    resourceId: 'tenant-1',
    ipAddress: '10.0.0.1',
    correlationId: 'corr-1',
    createdAt: '2026-08-17T10:00:00Z',
  };

  function setup() {
    tenantAdminService = { listAuditLog: jest.fn() };

    TestBed.configureTestingModule({
      imports: [TenantAuditLogPanel],
      providers: [{ provide: TenantAdminService, useValue: tenantAdminService }],
    }).compileComponents();

    const fixture = TestBed.createComponent(TenantAuditLogPanel);
    fixture.componentRef.setInput('tenantId', 'tenant-1');
    return fixture;
  }

  it('loads the first page of audit entries on init', () => {
    const fixture = setup();
    tenantAdminService.listAuditLog.mockReturnValue(of({ items: [entry], totalCount: 1, page: 1, pageSize: 25 }));
    fixture.detectChanges();

    expect(tenantAdminService.listAuditLog).toHaveBeenCalledWith('tenant-1', {
      page: 1,
      pageSize: 25,
      search: '',
      from: null,
      to: null,
    });
    expect(fixture.nativeElement.textContent).toContain('tenant.suspended');
    expect(fixture.nativeElement.textContent).toContain('jane@acme.test');
  });

  it('shows an empty state when there are no entries', () => {
    const fixture = setup();
    tenantAdminService.listAuditLog.mockReturnValue(of({ items: [], totalCount: 0, page: 1, pageSize: 25 }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No audit entries yet');
  });

  it('shows System for entries without a user', () => {
    const fixture = setup();
    tenantAdminService.listAuditLog.mockReturnValue(
      of({ items: [{ ...entry, userId: null, userEmail: null }], totalCount: 1, page: 1, pageSize: 25 }),
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('System');
  });

  it('requests the next page on pageChange', () => {
    const fixture = setup();
    tenantAdminService.listAuditLog.mockReturnValue(
      of({ items: [entry], totalCount: 30, page: 1, pageSize: 25 }),
    );
    fixture.detectChanges();

    fixture.componentInstance['goToPage'](2);

    expect(tenantAdminService.listAuditLog).toHaveBeenLastCalledWith(
      'tenant-1',
      expect.objectContaining({ page: 2, pageSize: 25 }),
    );
  });

  function clickButton(fixture: ReturnType<typeof setup>, label: string) {
    const button = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>).find(
      (b) => b.textContent?.trim() === label,
    );
    expect(button).toBeTruthy();
    button!.click();
    fixture.detectChanges();
  }

  it('sends the filters to the server, restarts at page 1, and clears them on reset', () => {
    const fixture = setup();
    tenantAdminService.listAuditLog.mockReturnValue(of({ items: [entry], totalCount: 60, page: 1, pageSize: 25 }));
    fixture.detectChanges();
    fixture.componentInstance['goToPage'](2);

    const search = fixture.nativeElement.querySelector('#tenantAuditSearch') as HTMLInputElement;
    search.value = ' jane ';
    search.dispatchEvent(new Event('input'));
    const range = fixture.nativeElement.querySelector('#tenantAuditDateRange') as HTMLSelectElement;
    range.value = '7d';
    range.dispatchEvent(new Event('change'));
    clickButton(fixture, 'Apply');

    const query = tenantAdminService.listAuditLog.mock.calls.at(-1)![1];
    expect(query).toEqual(expect.objectContaining({ page: 1, search: 'jane' }));
    expect(query.from).toBeInstanceOf(Date);

    clickButton(fixture, 'Reset');
    expect(tenantAdminService.listAuditLog.mock.calls.at(-1)![1]).toEqual(
      expect.objectContaining({ page: 1, search: '', from: null, to: null }),
    );
  });

  it('says so when no entry matches the filters', () => {
    const fixture = setup();
    tenantAdminService.listAuditLog.mockReturnValue(of({ items: [], totalCount: 0, page: 1, pageSize: 25 }));
    fixture.detectChanges();
    fixture.componentInstance['searchDraft'].set('nothing');
    clickButton(fixture, 'Apply');

    expect(fixture.nativeElement.textContent).toContain('No audit entries match your filters');
  });

  it('shows the ids, address and correlation id when a row is expanded', () => {
    const fixture = setup();
    tenantAdminService.listAuditLog.mockReturnValue(of({ items: [entry], totalCount: 1, page: 1, pageSize: 25 }));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('corr-1');

    clickButton(fixture, 'Details');
    expect(fixture.nativeElement.textContent).toContain('corr-1');
    expect(fixture.nativeElement.textContent).toContain('10.0.0.1');

    clickButton(fixture, 'Hide');
    expect(fixture.nativeElement.textContent).not.toContain('corr-1');
  });
});
