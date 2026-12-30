import { TestBed } from '@angular/core/testing';
import { NEVER, Subject, of, throwError } from 'rxjs';
import { AuditLogsList } from './audit-logs-list';
import { AuditLogsService } from '../../data/audit-logs.service';
import { PermissionStore } from '../../../../core/permissions/permission.store';

describe('AuditLogsList', () => {
  let auditLogsService: { listSignInEvents: jest.Mock; exportSignInEvents: jest.Mock };

  const sampleEvents = [
    {
      id: 'event-1',
      userId: 'user-1',
      userEmail: 'admin@example.com',
      userFullName: 'Platform Admin',
      eventType: 'login_succeeded',
      sourceIp: '127.0.0.1',
      userAgent: 'Mozilla/5.0 Chrome',
      createdAt: '2026-08-12T10:00:00Z',
    },
    {
      id: 'event-2',
      userId: 'user-2',
      userEmail: 'other@example.com',
      userFullName: 'Other User',
      eventType: 'login_failed',
      sourceIp: '10.0.0.5',
      userAgent: 'curl/8.21.0',
      createdAt: '2026-08-11T10:00:00Z',
    },
  ];

  function page(items: unknown[], totalCount = items.length) {
    return { items, totalCount, page: 1, pageSize: 25 };
  }

  function lastQuery() {
    return auditLogsService.listSignInEvents.mock.calls.at(-1)![0];
  }

  function setup(permissions: string[] = ['platform.audit.read']) {
    auditLogsService = { listSignInEvents: jest.fn(), exportSignInEvents: jest.fn() };

    TestBed.configureTestingModule({
      imports: [AuditLogsList],
      providers: [{ provide: AuditLogsService, useValue: auditLogsService }],
    }).compileComponents();

    const fixture = TestBed.createComponent(AuditLogsList);
    const store = TestBed.inject(PermissionStore);
    store.setAuthorizationContext({
      userId: 'u1',
      email: 'admin@example.com',
      platformRole: 'Platform Super Admin',
      expiresAt: '',
      mfaRequired: false,
      mfaEnrollmentRequired: false,
      permissions,
      scopes: {},
      entitlements: [],
    });
    return fixture;
  }

  it('does not call the API and shows the no-permission message when unauthorized', () => {
    const fixture = setup([]);
    fixture.detectChanges();

    expect(auditLogsService.listSignInEvents).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('No permission to view page');
  });

  it('shows a table skeleton while loading', () => {
    const fixture = setup();
    auditLogsService.listSignInEvents.mockReturnValue(NEVER);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[aria-label="Loading content"]')).toBeTruthy();
  });

  it('loads and displays events on init when authorized', () => {
    const fixture = setup();
    auditLogsService.listSignInEvents.mockReturnValue(of(page([sampleEvents[0]])));
    fixture.detectChanges();

    expect(auditLogsService.listSignInEvents).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Login Succeeded');
  });

  it('renders an em dash for null fields', () => {
    const fixture = setup();
    auditLogsService.listSignInEvents.mockReturnValue(
      of(page([
        {
          id: 'event-1',
          userId: null,
          userEmail: null,
          userFullName: null,
          eventType: 'login_failed',
          sourceIp: null,
          userAgent: null,
          createdAt: '2026-01-01T00:00:00Z',
        },
      ])),
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('—');
  });

  it('shows the empty state when there are no events', () => {
    const fixture = setup();
    auditLogsService.listSignInEvents.mockReturnValue(of(page([])));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No audit log events yet');
  });

  interface Filters {
    onSearchDraftChange: (value: string) => void;
    onEventTypeDraftChange: (value: string) => void;
    onDateRangeDraftChange: (value: string) => void;
    applyFilters: () => void;
    resetFilters: () => void;
    goToPage: (page: number) => void;
    applyQuickChip: (chip: { id: string; label: string; eventType: string; dateRange: string }) => void;
    removeActiveFilterChip: (id: string) => void;
  }

  function loaded(items: unknown[] = sampleEvents, totalCount?: number) {
    const fixture = setup();
    auditLogsService.listSignInEvents.mockReturnValue(of(page(items, totalCount)));
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance as unknown as Filters };
  }

  it('sends the chosen filters to the server and restarts at page 1', () => {
    const { component } = loaded(sampleEvents, 60);
    component.goToPage(2);
    expect(lastQuery()).toEqual(expect.objectContaining({ page: 2, pageSize: 25 }));

    component.onEventTypeDraftChange('login_failed');
    component.onSearchDraftChange('  curl ');
    component.onDateRangeDraftChange('7d');
    expect(auditLogsService.listSignInEvents).toHaveBeenCalledTimes(2);
    component.applyFilters();

    expect(lastQuery()).toEqual(expect.objectContaining({ page: 1, eventType: 'login_failed', search: 'curl' }));
    expect(lastQuery().from).toBeInstanceOf(Date);

    component.removeActiveFilterChip('search');
    expect(lastQuery()).toEqual(expect.objectContaining({ eventType: 'login_failed', search: '' }));

    component.resetFilters();
    expect(lastQuery()).toEqual({ page: 1, pageSize: 25, eventType: '', search: '', from: null, to: null });
  });

  it('shows the server count, not the number of rows on the page', () => {
    const { fixture } = loaded(sampleEvents, 60);

    expect(fixture.nativeElement.textContent).toContain('60 events');
    expect(fixture.nativeElement.textContent).toContain('Page 1 of 3');
  });

  it('applies quick chips immediately', () => {
    const { component } = loaded();
    component.applyQuickChip({ id: 'failed-login', label: 'Failed Login', eventType: 'login_failed', dateRange: '' });

    expect(lastQuery()).toEqual(expect.objectContaining({ page: 1, eventType: 'login_failed' }));
  });

  it('shows a no-match empty state when filters exclude all events', () => {
    const { fixture, component } = loaded();
    auditLogsService.listSignInEvents.mockReturnValue(of(page([])));
    component.onSearchDraftChange('does-not-exist');
    component.applyFilters();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No events match your filters');
    expect(fixture.nativeElement.textContent).toContain('0 events');
  });

  it('ignores a slow answer that arrives after a newer one', () => {
    const { fixture, component } = loaded();
    const slow = new Subject<unknown>();
    auditLogsService.listSignInEvents.mockReturnValueOnce(slow);
    component.goToPage(2);
    auditLogsService.listSignInEvents.mockReturnValueOnce(of(page([sampleEvents[1]])));
    component.applyFilters();
    slow.next(page([sampleEvents[0]]));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Other User');
    expect(fixture.nativeElement.textContent).not.toContain('Platform Admin');
  });

  it('shows an error banner and retries', () => {
    const { fixture, component } = loaded();
    auditLogsService.listSignInEvents.mockReturnValueOnce(throwError(() => new Error('boom')));
    component.applyFilters();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Something went wrong. Please try again.');
  });

  it('exports with the applied filters, not the ones still being typed', () => {
    const { fixture, component } = loaded();
    component.onSearchDraftChange('curl');
    component.applyFilters();
    component.onSearchDraftChange('not applied yet');

    fixture.componentInstance['exportRequest']();

    expect(auditLogsService.exportSignInEvents).toHaveBeenCalledWith({
      eventType: '',
      search: 'curl',
      from: null,
      to: null,
    });
  });
});
