import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { RolesList } from './roles-list';
import { PlatformRolesService } from '../../data/platform-roles.service';
import { PermissionStore } from '../../../../core/permissions/permission.store';

describe('RolesList', () => {
  let rolesService: { listRoles: jest.Mock };

  function setup(permissions: string[] = ['platform.roles.read']) {
    rolesService = { listRoles: jest.fn() };

    TestBed.configureTestingModule({
      imports: [RolesList],
      providers: [provideRouter([]), { provide: PlatformRolesService, useValue: rolesService }],
    }).compileComponents();

    const fixture = TestBed.createComponent(RolesList);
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

    expect(rolesService.listRoles).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('No permission to view page');
  });

  it('loads roles on init when authorized', () => {
    const fixture = setup();
    rolesService.listRoles.mockReturnValue(
      of([
        {
          id: 'r1',
          name: 'Platform Super Admin',
          description: 'Full access',
          isSystemRole: true,
          createdAt: '2026-01-01T00:00:00Z',
        },
      ]),
    );
    fixture.detectChanges();

    expect(rolesService.listRoles).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Platform Super Admin');
  });

  it('offers "Create role" only with platform.roles.manage', () => {
    const fixture = setup();
    rolesService.listRoles.mockReturnValue(of([]));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Create role');
  });

  it('opens the new role after it is created', () => {
    const fixture = setup(['platform.roles.read', 'platform.roles.manage']);
    rolesService.listRoles.mockReturnValue(of([]));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Create role');
    const navigate = jest.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const component = fixture.componentInstance;

    component['creating'].set(true);
    component['onCreated']({
      id: 'r9',
      name: 'Support Lead',
      description: null,
      isSystemRole: false,
      createdAt: '2026-01-01T00:00:00Z',
      permissions: ['platform.accounts.read'],
    });

    expect(component['creating']()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/roles', 'r9']);
  });
});
