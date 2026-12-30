import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { LogExportButton } from './log-export-button';
import { PermissionStore } from '../../../../core/permissions/permission.store';
import { NotificationService } from '../../../../core/services/notification.service';

describe('LogExportButton', () => {
  let notifications: { error: jest.Mock };
  let clicked: HTMLAnchorElement[];

  beforeEach(() => {
    clicked = [];
    URL.createObjectURL = jest.fn(() => 'blob:log');
    URL.revokeObjectURL = jest.fn();
    jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(this);
    });
  });

  afterEach(() => jest.restoreAllMocks());

  function setup(request: () => Observable<Blob>, allowed = true) {
    notifications = { error: jest.fn() };
    TestBed.configureTestingModule({
      imports: [LogExportButton],
      providers: [
        { provide: NotificationService, useValue: notifications },
        {
          provide: PermissionStore,
          useValue: { hasPermission: (code: string) => allowed && code === 'platform.audit.export' },
        },
      ],
    });
    const fixture = TestBed.createComponent(LogExportButton);
    fixture.componentRef.setInput('request', request);
    fixture.componentRef.setInput('fileName', 'sign-in-events');
    fixture.detectChanges();
    return fixture;
  }

  function button(fixture: ReturnType<typeof setup>) {
    return fixture.nativeElement.querySelector('button') as HTMLButtonElement | null;
  }

  it('is hidden without the export permission', () => {
    expect(button(setup(() => of(new Blob()), false))).toBeNull();
  });

  it('saves the file under a dated name', () => {
    const file = new Blob(['a,b']);
    const fixture = setup(() => of(file));
    button(fixture)!.click();

    expect(URL.createObjectURL).toHaveBeenCalledWith(file);
    expect(clicked).toHaveLength(1);
    expect(clicked[0].download).toMatch(/^sign-in-events-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:log');
  });

  it('cannot be pressed twice while a file is being made', () => {
    const answer = new Subject<Blob>();
    const fixture = setup(() => answer);
    button(fixture)!.click();
    fixture.detectChanges();

    expect(button(fixture)!.disabled).toBe(true);
    expect(button(fixture)!.textContent).toContain('Exporting…');
  });

  it('says what to do when too many rows match', () => {
    const fixture = setup(() => throwError(() => new HttpErrorResponse({ status: 422 })));
    button(fixture)!.click();
    fixture.detectChanges();

    expect(notifications.error).toHaveBeenCalledWith(expect.stringContaining('shorter date range'));
    expect(button(fixture)!.disabled).toBe(false);
    expect(clicked).toHaveLength(0);
  });

  it('leaves other failures to the error interceptor', () => {
    const fixture = setup(() => throwError(() => new HttpErrorResponse({ status: 500 })));
    button(fixture)!.click();

    expect(notifications.error).not.toHaveBeenCalled();
  });
});
