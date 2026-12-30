import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { correlationInterceptor } from './correlation.interceptor';
import { errorInterceptor } from './error.interceptor';
import { ErrorHandlerService } from '../services/error-handler.service';
import { LoggerService } from '../services/logger.service';
import { NotificationService } from '../services/notification.service';

describe('errorInterceptor reference', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let notifications: NotificationService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([correlationInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: LoggerService, useValue: { error: jest.fn() } },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    notifications = TestBed.inject(NotificationService);
    jest.spyOn(TestBed.inject(ErrorHandlerService), 'isRetryable').mockReturnValue(false);
  });

  function fail(status: number, headers: Record<string, string> = {}): string | null {
    http.get('/x').subscribe({ error: () => undefined });
    const request = backend.expectOne('/x');
    request.flush(null, { status, statusText: 'Failed', headers });
    return request.request.headers.get('X-Correlation-Id');
  }

  it('shows the id the server answered with', () => {
    fail(500, { 'X-Correlation-Id': 'from-server' });

    expect(notifications.notifications()[0].reference).toBe('from-server');
  });

  it('falls back to the id that was sent', () => {
    const sent = fail(502);

    expect(sent).toBeTruthy();
    expect(notifications.notifications()[0].reference).toBe(sent);
  });

  it('shows no reference for an error the user can solve', () => {
    fail(409, { 'X-Correlation-Id': 'from-server' });

    expect(notifications.notifications()[0].reference).toBeUndefined();
  });
});
