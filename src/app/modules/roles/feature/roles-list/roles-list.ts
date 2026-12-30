import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { PlatformRolesService } from '../../data/platform-roles.service';
import { PlatformRole, PlatformRoleDetail } from '../../data/platform-role.model';
import { CreateRoleModal } from '../create-role-modal/create-role-modal';
import { PermissionStore } from '../../../../core/permissions/permission.store';
import { NotificationService } from '../../../../core/services/notification.service';
import { Button } from '../../../../shared/ui/button/button';
import { StatusBadge } from '../../../../shared/ui/status-badge/status-badge';
import { TableSkeleton } from '../../../../shared/ui/table-skeleton/table-skeleton';
import { ErrorBanner } from '../../../../shared/ui/error-banner/error-banner';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';

@Component({
  selector: 'app-roles-list',
  imports: [RouterLink, Button, StatusBadge, TableSkeleton, ErrorBanner, EmptyState, DatePipe, CreateRoleModal],
  templateUrl: './roles-list.html',
})
export class RolesList implements OnInit {
  private readonly rolesService = inject(PlatformRolesService);
  private readonly router = inject(Router);
  private readonly notificationService = inject(NotificationService);
  protected readonly permissionStore = inject(PermissionStore);

  protected readonly canView = computed(() => this.permissionStore.hasPermission('platform.roles.read'));

  protected readonly canManage = computed(() => this.permissionStore.hasPermission('platform.roles.manage'));

  protected readonly creating = signal(false);
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly roles = signal<PlatformRole[]>([]);

  ngOnInit(): void {
    if (!this.canView()) {
      return;
    }
    this.loadRoles();
  }

  protected onCreated(role: PlatformRoleDetail): void {
    this.creating.set(false);
    this.notificationService.success(`Role "${role.name}" created.`);
    void this.router.navigate(['/roles', role.id]);
  }

  protected loadRoles(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.rolesService.listRoles().subscribe({
      next: (roles) => {
        this.roles.set(roles);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Something went wrong. Please try again.');
        this.loading.set(false);
      },
    });
  }
}
