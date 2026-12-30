import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { CreateRoleModal } from './create-role-modal';
import { PlatformRolesService } from '../../data/platform-roles.service';

describe('CreateRoleModal', () => {
  const catalog = [
    { code: 'platform.audit.read', moduleKey: 'audit-console', description: 'Query the audit log', isHighRisk: false },
  ];
  const created = { id: 'r9', name: 'Support Lead' };
  let rolesService: { listPermissions: jest.Mock; createRole: jest.Mock };

  function setup() {
    rolesService = {
      listPermissions: jest.fn().mockReturnValue(of(catalog)),
      createRole: jest.fn().mockReturnValue(of(created)),
    };
    TestBed.configureTestingModule({
      imports: [CreateRoleModal],
      providers: [{ provide: PlatformRolesService, useValue: rolesService }],
    });
    const fixture = TestBed.createComponent(CreateRoleModal);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      typeName(value: string) {
        const input = element.querySelector<HTMLInputElement>('#role-name')!;
        input.value = value;
        input.dispatchEvent(new Event('input'));
        fixture.detectChanges();
      },
      tick() {
        element.querySelector<HTMLInputElement>('input[type=checkbox]')!.click();
        fixture.detectChanges();
      },
      submit: () => element.querySelector<HTMLButtonElement>('button[type=submit]')!,
    };
  }

  it('needs a name and at least one permission', () => {
    const page = setup();
    expect(page.submit().disabled).toBe(true);
    page.typeName('   ');
    page.tick();
    expect(page.submit().disabled).toBe(true);
    page.typeName('Support Lead');
    expect(page.submit().disabled).toBe(false);
    page.tick();
    expect(page.submit().disabled).toBe(true);
  });

  it('sends the trimmed role and hands the result to the page', () => {
    const page = setup();
    const onCreated = jest.fn();
    page.fixture.componentInstance.created.subscribe(onCreated);

    page.typeName(' Support Lead ');
    page.tick();
    page.submit().click();

    expect(rolesService.createRole).toHaveBeenCalledWith({
      name: 'Support Lead',
      description: null,
      permissions: ['platform.audit.read'],
    });
    expect(onCreated).toHaveBeenCalledWith(created);
  });

  it('stays open with the server message when the name is taken', () => {
    const page = setup();
    rolesService.createRole.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 409, error: { detail: "A role named 'Support Lead' already exists." } })),
    );

    page.typeName('Support Lead');
    page.tick();
    page.submit().click();
    page.fixture.detectChanges();

    expect(page.fixture.nativeElement.textContent).toContain('already exists');
    expect(page.submit().disabled).toBe(false);
  });
});
