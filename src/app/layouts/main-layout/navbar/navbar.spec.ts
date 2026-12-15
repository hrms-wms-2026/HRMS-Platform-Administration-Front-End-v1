import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { By } from '@angular/platform-browser';
import { Navbar } from './navbar';
import { AuthService } from '../../../core/auth/auth.service';
import { SessionService } from '../../../core/auth/session.service';
import { MobileNavService } from '../mobile-nav.service';
import { PermissionStore } from '../../../core/permissions/permission.store';
import { SupportTicketsService } from '../../../modules/support/data/support-tickets.service';
import { NEVER, of } from 'rxjs';

describe('Navbar', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Navbar],
      providers: [
        { provide: AuthService, useValue: { logout: jest.fn() } },
        provideRouter([]),
        SessionService,
        {
          provide: SupportTicketsService,
          useValue: {
            getSummary: jest.fn().mockReturnValue(of({ awaitingSupport: 2, awaitingSupportAssignedToMe: 0, openUnassigned: 1 })),
            changed$: NEVER,
          },
        },
      ],
    }).compileComponents();
  });

  it('renders the profile menu', () => {
    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-profile-menu')).toBeTruthy();
  });

  it('renders the CROWNUS logo icon and wordmark', () => {
    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();

    const images = fixture.debugElement.queryAll(By.css('img'));
    const srcs = images.map((img) => img.nativeElement.getAttribute('src'));

    expect(srcs).toContain('crownus-logo-icon.svg');
    expect(srcs).toContain('crownus-logo-text.svg');
  });

  it('renders the breadcrumb', () => {
    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-breadcrumb')).toBeTruthy();
  });

  it('renders a disabled search input with placeholder text', () => {
    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();

    const input = fixture.debugElement.query(By.css('input[type="text"]'));
    expect(input).toBeTruthy();
    expect(input.nativeElement.disabled).toBe(true);
    expect(input.nativeElement.getAttribute('placeholder')).toBe('Search tenants, users, settings...');
  });

  it('renders a disabled notification button', () => {
    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();

    const button = fixture.debugElement.query(By.css('button[aria-label="Notifications"]'));
    expect(button).toBeTruthy();
    expect(button.nativeElement.disabled).toBe(true);
  });

  it('renders a hamburger button with an aria-label', () => {
    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();

    const button = fixture.debugElement.query(By.css('button[aria-label="Open navigation menu"]'));
    expect(button).toBeTruthy();
  });

  it('toggles the mobile nav open state when the hamburger is clicked', () => {
    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();
    const mobileNav = TestBed.inject(MobileNavService);

    expect(mobileNav.open()).toBe(false);

    const button = fixture.debugElement.query(By.css('button[aria-label="Open navigation menu"]'));
    button.nativeElement.click();

    expect(mobileNav.open()).toBe(true);
  });

  it('replaces the placeholder with the live support bell for support staff', () => {
    TestBed.inject(PermissionStore).setAuthorizationContext({
      userId: 'u1',
      email: 'staff@example.com',
      platformRole: 'Support',
      expiresAt: '',
      mfaRequired: false,
      permissions: ['platform.support.read'],
      scopes: {},
      entitlements: [],
    });
    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-support-bell')).toBeTruthy();
    expect(fixture.debugElement.query(By.css('button[aria-label="Notifications"]'))).toBeNull();
    fixture.destroy();
  });
});
