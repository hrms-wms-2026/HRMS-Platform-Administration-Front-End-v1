import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { UserProfileDrawer } from './user-profile-drawer';
import { PlatformUsersService } from '../../data/platform-users.service';
import { PermissionStore } from '../../../../core/permissions/permission.store';
import { NotificationService } from '../../../../core/services/notification.service';
import { SessionService } from '../../../../core/auth/session.service';

describe('UserProfileDrawer', () => {
  let usersService: {
    getUserById: jest.Mock;
    listRoles: jest.Mock;
    updateUserRoles: jest.Mock;
    listSessions: jest.Mock;
    revokeSession: jest.Mock;
    revokeAllSessions: jest.Mock;
    resetMfa: jest.Mock;
    setActive: jest.Mock;
  };
  let notificationService: { success: jest.Mock; error: jest.Mock };

  const userDetail = {
    id: 'user-1',
    email: 'a@onevo.io',
    fullName: 'Arun Selvan',
    status: 'active' as const,
    createdAt: '2026-08-01T00:00:00Z',
    lastLoginAt: null,
    roles: [{ id: 'role-1', name: 'Security Auditor' }],
    mfaStatus: 'enrolled',
    inviteStatus: 'accepted' as const,
  };

  const allRoles = [
    { id: 'role-1', name: 'Security Auditor' },
    { id: 'role-2', name: 'Billing Manager' },
  ];

  const sessions = [
    {
      id: 'session-1',
      userId: 'user-1',
      deviceInfo: 'Chrome on Windows',
      ipAddress: '127.0.0.1',
      expiresAt: '2099-01-01T00:00:00Z',
      createdAt: '2026-08-01T00:00:00Z',
      revokedAt: null,
      isRevoked: false,
    },
  ];

  function setup(userId: string, permissions: string[] = ['platform.accounts.read', 'platform.roles.manage']) {
    usersService = {
      getUserById: jest.fn().mockReturnValue(of(userDetail)),
      listRoles: jest.fn().mockReturnValue(of(allRoles)),
      updateUserRoles: jest.fn(),
      listSessions: jest.fn().mockReturnValue(of(sessions)),
      revokeSession: jest.fn().mockReturnValue(of(undefined)),
      revokeAllSessions: jest.fn().mockReturnValue(of(undefined)),
      resetMfa: jest.fn().mockReturnValue(of(undefined)),
      setActive: jest.fn().mockReturnValue(of(undefined)),
    };
    notificationService = { success: jest.fn(), error: jest.fn() };

    TestBed.configureTestingModule({
      imports: [UserProfileDrawer],
      providers: [
        { provide: PlatformUsersService, useValue: usersService },
        { provide: NotificationService, useValue: notificationService },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(UserProfileDrawer);
    fixture.componentRef.setInput('userId', userId);
    const store = TestBed.inject(PermissionStore);
    store.setAuthorizationContext({
      userId: 'admin-1',
      email: 'admin@example.com',
      platformRole: 'Platform Super Admin',
      expiresAt: '',
      mfaRequired: false,
      mfaEnrollmentRequired: false,
      permissions,
      scopes: {},
      entitlements: [],
    });
    fixture.detectChanges();
    return fixture;
  }

  it('loads the user detail and full role list on open', () => {
    const fixture = setup('user-1');
    const component = fixture.componentInstance;

    expect(usersService.getUserById).toHaveBeenCalledWith('user-1');
    expect(usersService.listRoles).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Arun Selvan');
    expect(component['allRoles']()).toEqual(allRoles);
  });

  it("pre-checks the user's current roles", () => {
    const fixture = setup('user-1');
    const component = fixture.componentInstance;

    expect(component['checkedRoleIds']().has('role-1')).toBe(true);
    expect(component['checkedRoleIds']().has('role-2')).toBe(false);
  });

  it('tracks unsaved changes as role checkboxes are toggled', () => {
    const fixture = setup('user-1');
    const component = fixture.componentInstance;

    expect(component['hasChanges']()).toBe(false);
    component['toggleRole']('role-2');
    expect(component['hasChanges']()).toBe(true);
    component['toggleRole']('role-2');
    expect(component['hasChanges']()).toBe(false);
  });

  it('reports canManageRoles as false without platform.roles.manage', () => {
    const fixture = setup('user-1', ['platform.accounts.read']);
    const component = fixture.componentInstance;

    expect(component['canManageRoles']()).toBe(false);
  });

  it('saves the checked role ids, reloads, and emits updated on success', () => {
    const fixture = setup('user-1');
    usersService.updateUserRoles.mockReturnValue(of(undefined));
    const component = fixture.componentInstance;
    let updated = false;
    component.updated.subscribe(() => (updated = true));

    component['toggleRole']('role-2');
    component['save']();

    expect(usersService.updateUserRoles).toHaveBeenCalledWith('user-1', ['role-1', 'role-2']);
    expect(notificationService.success).toHaveBeenCalledWith('User roles updated.');
    expect(usersService.getUserById).toHaveBeenCalledTimes(2);
    expect(updated).toBe(true);
  });

  it('shows the backend error detail message when save fails', () => {
    const fixture = setup('user-1');
    usersService.updateUserRoles.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { detail: 'Cannot remove the last active admin.' },
          }),
      ),
    );
    const component = fixture.componentInstance;

    component['save']();

    expect(notificationService.error).toHaveBeenCalledWith('Cannot remove the last active admin.');
  });

  it('emits closed when the close button is used', () => {
    const fixture = setup('user-1');
    const component = fixture.componentInstance;
    let closed = false;
    component.closed.subscribe(() => (closed = true));

    component['close']();

    expect(closed).toBe(true);
  });

  it('loads sessions when platform.security.read is granted', () => {
    const fixture = setup('user-1', ['platform.accounts.read', 'platform.roles.manage', 'platform.security.read']);
    fixture.detectChanges();

    expect(usersService.listSessions).toHaveBeenCalledWith('user-1');
    expect(fixture.nativeElement.textContent).toContain('Chrome on Windows');
    expect(fixture.nativeElement.textContent).toContain('Sessions');
  });

  it('does not load sessions without platform.security.read', () => {
    setup('user-1', ['platform.accounts.read', 'platform.roles.manage']);

    expect(usersService.listSessions).not.toHaveBeenCalled();
  });

  it('revokes a session and reloads the session list', () => {
    const fixture = setup('user-1', [
      'platform.accounts.read',
      'platform.roles.manage',
      'platform.security.read',
      'platform.security.manage',
    ]);
    const component = fixture.componentInstance;

    component['revokeSession']('session-1');

    expect(usersService.revokeSession).toHaveBeenCalledWith('user-1', 'session-1');
    expect(notificationService.success).toHaveBeenCalledWith('Session revoked.');
    expect(usersService.listSessions).toHaveBeenCalledTimes(2);
  });

  describe('MFA reset (F-02, D2)', () => {
    const manage = ['platform.accounts.read', 'platform.accounts.manage'];

    function resetButton(fixture: ReturnType<typeof setup>): HTMLButtonElement | null {
      const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
      return buttons.find((b) => b.textContent?.includes('Reset MFA')) ?? null;
    }

    it('shows the enrollment state and a reset button for another enrolled admin', () => {
      const fixture = setup('user-1', manage);
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain('Two-factor authentication');
      expect(fixture.nativeElement.textContent).toContain('Enabled');
      expect(resetButton(fixture)).toBeTruthy();
    });

    it('hides the reset button without platform.accounts.manage', () => {
      const fixture = setup('user-1', ['platform.accounts.read']);
      fixture.detectChanges();

      expect(resetButton(fixture)).toBeNull();
    });

    it('hides the reset button on the signed-in admin own account', () => {
      const fixture = setup('user-1', manage);
      TestBed.inject(SessionService).setSession({
        userId: 'user-1',
        email: 'a@onevo.io',
        platformRole: 'Platform Super Admin',
        expiresAt: '',
        mfaRequired: false,
        mfaEnrollmentRequired: false,
        permissions: manage,
        scopes: {},
        entitlements: [],
      });
      fixture.detectChanges();

      expect(resetButton(fixture)).toBeNull();
    });

    it('hides the reset button and says "Not set up" when the admin has not enrolled', () => {
      const fixture = setup('user-1', manage);
      usersService.getUserById.mockReturnValue(of({ ...userDetail, mfaStatus: 'not_enrolled' }));
      fixture.componentRef.setInput('userId', 'user-2');
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain('Not set up');
      expect(resetButton(fixture)).toBeNull();
    });

    it('resets only after confirmation, then reloads the user', () => {
      const fixture = setup('user-1', manage);
      fixture.detectChanges();
      const component = fixture.componentInstance;

      resetButton(fixture)!.click();
      fixture.detectChanges();
      expect(usersService.resetMfa).not.toHaveBeenCalled();
      expect(component['confirmingMfaReset']()).toBe(true);

      component['confirmMfaReset']();

      expect(usersService.resetMfa).toHaveBeenCalledWith('user-1');
      expect(notificationService.success).toHaveBeenCalled();
      expect(usersService.getUserById).toHaveBeenCalledTimes(2);
      expect(component['confirmingMfaReset']()).toBe(false);
    });

    it('shows the server message when the reset is refused', () => {
      const fixture = setup('user-1', manage);
      usersService.resetMfa.mockReturnValue(
        throwError(() => new HttpErrorResponse({ status: 403, error: { detail: 'You cannot reset your own two-factor authentication.' } })),
      );
      const component = fixture.componentInstance;

      component['askMfaReset']();
      component['confirmMfaReset']();

      expect(notificationService.error).toHaveBeenCalledWith('You cannot reset your own two-factor authentication.');
      expect(component['resettingMfa']()).toBe(false);
    });
  });

  describe('account status', () => {
    const manage = ['platform.accounts.read', 'platform.accounts.manage'];

    function button(fixture: ReturnType<typeof setup>, label: string): HTMLButtonElement | undefined {
      const all: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
      return all.find((b) => b.textContent?.trim() === label);
    }

    function showUser(fixture: ReturnType<typeof setup>, change: object): void {
      usersService.getUserById.mockReturnValue(of({ ...userDetail, ...change }));
      fixture.componentRef.setInput('userId', 'user-2');
      fixture.detectChanges();
    }

    it('deactivates only after confirmation, then reloads the user', () => {
      const fixture = setup('user-1', manage);
      const updated = jest.fn();
      fixture.componentInstance.updated.subscribe(updated);

      button(fixture, 'Deactivate')!.click();
      fixture.detectChanges();
      expect(usersService.setActive).not.toHaveBeenCalled();
      expect(fixture.nativeElement.textContent).toContain('signed out of every session');

      fixture.componentInstance['setActive'](false);

      expect(usersService.setActive).toHaveBeenCalledWith('user-1', false);
      expect(usersService.getUserById).toHaveBeenCalledTimes(2);
      expect(updated).toHaveBeenCalled();
    });

    it('offers "Reactivate" on a deactivated account', () => {
      const fixture = setup('user-1', manage);
      showUser(fixture, { status: 'inactive' });

      expect(button(fixture, 'Deactivate')).toBeUndefined();
      button(fixture, 'Reactivate')!.click();

      expect(usersService.setActive).toHaveBeenCalledWith('user-2', true);
    });

    it.each(['pending', 'revoked'])('offers nothing when the invitation is %s', (inviteStatus) => {
      const fixture = setup('user-1', manage);
      showUser(fixture, { status: 'inactive', inviteStatus });

      expect(button(fixture, 'Reactivate')).toBeUndefined();
    });

    it('offers nothing without platform.accounts.manage', () => {
      expect(button(setup('user-1', ['platform.accounts.read']), 'Deactivate')).toBeUndefined();
    });

    it('offers nothing on the signed-in admin own account', () => {
      const fixture = setup('user-1', manage);
      TestBed.inject(SessionService).setSession({
        userId: 'user-1',
        email: 'a@onevo.io',
        platformRole: 'Platform Super Admin',
        expiresAt: '',
        mfaRequired: false,
        mfaEnrollmentRequired: false,
        permissions: manage,
        scopes: {},
        entitlements: [],
      });
      fixture.detectChanges();

      expect(button(fixture, 'Deactivate')).toBeUndefined();
    });

    it('shows the server message when the change is refused', () => {
      const fixture = setup('user-1', manage);
      usersService.setActive.mockReturnValue(
        throwError(() => new HttpErrorResponse({ status: 422, error: { detail: 'The last admin.' } })),
      );

      fixture.componentInstance['setActive'](false);

      expect(notificationService.error).toHaveBeenCalledWith('The last admin.');
      expect(fixture.componentInstance['changingStatus']()).toBe(false);
    });
  });
});
