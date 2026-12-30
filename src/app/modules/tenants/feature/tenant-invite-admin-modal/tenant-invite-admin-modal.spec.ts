import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { TenantInviteAdminModal } from './tenant-invite-admin-modal';
import { TenantAdminService } from '../../data/tenant-admin.service';

describe('TenantInviteAdminModal', () => {
  const roles = [
    { id: 'r-owner', name: 'Owner' },
    { id: 'r-viewer', name: 'Viewer' },
  ];
  let service: { listRoles: jest.Mock; inviteAdmin: jest.Mock };

  function setup(ownerOnly: boolean) {
    service = {
      listRoles: jest.fn().mockReturnValue(of(roles)),
      inviteAdmin: jest.fn().mockReturnValue(of(undefined)),
    };
    TestBed.configureTestingModule({
      imports: [TenantInviteAdminModal],
      providers: [{ provide: TenantAdminService, useValue: service }],
    });
    const fixture = TestBed.createComponent(TenantInviteAdminModal);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('tenantId', 't1');
    fixture.componentRef.setInput('ownerOnly', ownerOnly);
    fixture.detectChanges();
    return fixture;
  }

  function optionTexts(element: HTMLElement): string[] {
    return Array.from(element.querySelectorAll('option')).map((option) => option.textContent?.trim() ?? '');
  }

  it('offers only Owner, already chosen, for a tenant in provisioning', () => {
    const fixture = setup(true);

    expect(optionTexts(fixture.nativeElement)).toEqual(['Select a role', 'Owner']);
    expect(fixture.componentInstance['form'].controls.roleId.value).toBe('r-owner');
  });

  it('offers every role, none chosen, for a live tenant', () => {
    const fixture = setup(false);

    expect(optionTexts(fixture.nativeElement)).toEqual(['Select a role', 'Owner', 'Viewer']);
    expect(fixture.componentInstance['form'].controls.roleId.value).toBe('');
  });

  it('sends the chosen role and shows the reason when the server refuses', () => {
    const fixture = setup(false);
    service.inviteAdmin.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 409, error: { detail: 'Already invited.' } })),
    );
    fixture.componentInstance['form'].setValue({
      email: 'second@acme.test',
      firstName: 'Second',
      lastName: 'Admin',
      roleId: 'r-viewer',
    });

    fixture.componentInstance['submit']();
    fixture.detectChanges();

    expect(service.inviteAdmin).toHaveBeenCalledWith('t1', expect.objectContaining({ roleId: 'r-viewer' }));
    expect(fixture.nativeElement.textContent).toContain('Already invited.');
  });
});
