import { Component, computed, input, output } from '@angular/core';
import { PlatformPermission } from '../../data/platform-role.model';

interface PermissionGroup {
  moduleKey: string;
  permissions: PlatformPermission[];
}

/** The platform permission catalog as checkboxes, grouped by module. The parent holds the selection. */
@Component({
  selector: 'app-permission-picker',
  templateUrl: './permission-picker.html',
})
export class PermissionPicker {
  readonly permissions = input.required<PlatformPermission[]>();
  readonly checkedCodes = input.required<ReadonlySet<string>>();
  readonly disabled = input(false);
  readonly checkedCodesChange = output<Set<string>>();

  protected readonly groups = computed<PermissionGroup[]>(() => {
    const byModule = new Map<string, PlatformPermission[]>();
    for (const permission of this.permissions()) {
      const list = byModule.get(permission.moduleKey) ?? [];
      list.push(permission);
      byModule.set(permission.moduleKey, list);
    }
    return Array.from(byModule.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([moduleKey, permissions]) => ({ moduleKey, permissions }));
  });

  protected toggle(code: string): void {
    const next = new Set(this.checkedCodes());
    if (!next.delete(code)) {
      next.add(code);
    }
    this.checkedCodesChange.emit(next);
  }
}
