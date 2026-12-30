import { Component, OnInit, inject, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { PlatformRolesService } from '../../data/platform-roles.service';
import { PlatformPermission, PlatformRoleDetail } from '../../data/platform-role.model';
import { Button } from '../../../../shared/ui/button/button';
import { PermissionPicker } from '../permission-picker/permission-picker';

@Component({
  selector: 'app-create-role-modal',
  imports: [ReactiveFormsModule, Button, PermissionPicker],
  templateUrl: './create-role-modal.html',
})
export class CreateRoleModal implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly rolesService = inject(PlatformRolesService);

  readonly created = output<PlatformRoleDetail>();
  readonly closed = output<void>();

  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly permissions = signal<PlatformPermission[]>([]);
  protected readonly checkedCodes = signal<Set<string>>(new Set());

  /** Same limits as the backend. */
  protected readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
    description: ['', Validators.maxLength(500)],
  });

  ngOnInit(): void {
    this.rolesService.listPermissions().subscribe({
      next: (permissions) => this.permissions.set(permissions),
      error: () => this.errorMessage.set('Could not load the permissions. Please close this and try again.'),
    });
  }

  protected get invalid(): boolean {
    return this.form.invalid || this.checkedCodes().size === 0;
  }

  protected submit(): void {
    if (this.invalid || this.saving()) {
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);
    const { name, description } = this.form.getRawValue();

    this.rolesService
      .createRole({
        name: name.trim(),
        description: description.trim() || null,
        permissions: Array.from(this.checkedCodes()),
      })
      .subscribe({
        next: (role) => this.created.emit(role),
        error: (error: HttpErrorResponse) => {
          this.saving.set(false);
          this.errorMessage.set(error.error?.detail ?? 'Could not create the role.');
        },
      });
  }
}
