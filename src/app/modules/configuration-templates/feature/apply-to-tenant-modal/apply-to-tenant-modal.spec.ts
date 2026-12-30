import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { TenantsService } from '../../../tenants/data/tenants.service';
import { ConfigurationTemplatesService } from '../../data/configuration-templates.service';
import { ApplyToTenantModal } from './apply-to-tenant-modal';

describe('ApplyToTenantModal', () => {
  let fixture: ComponentFixture<ApplyToTenantModal>;
  let applyToTenant: jest.Mock;

  const setUp = async (warnings: string[]) => {
    applyToTenant = jest.fn(() => of({ applicationId: 'app-1', appliedVersion: 1, warnings }));
    await TestBed.configureTestingModule({
      imports: [ApplyToTenantModal],
      providers: [
        {
          provide: TenantsService,
          useValue: {
            list: () => of({ items: [{ id: 't-1', name: 'Acme', slug: 'acme', status: 'Active' }], total: 1, page: 1, pageSize: 25 }),
          },
        },
        { provide: ConfigurationTemplatesService, useValue: { applyToTenant } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ApplyToTenantModal);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('templateId', 'tpl-1');
    fixture.detectChanges();
    await fixture.whenStable();
  };

  const apply = async () => {
    const component = fixture.componentInstance as unknown as {
      selectedTenantId: { set(v: string): void };
      applyToTenant(): void;
    };
    component.selectedTenantId.set('t-1');
    component.applyToTenant();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  it('lists the skips after applying, stays open, and reports the apply on Done', async () => {
    await setUp(['Leave type AL skipped: a leave type with this code already exists.', 'Nothing new was created.']);
    const applied = jest.fn();
    const closed = jest.fn();
    fixture.componentInstance.applied.subscribe(applied);
    fixture.componentInstance.closed.subscribe(closed);

    await apply();

    expect(applyToTenant).toHaveBeenCalledWith('t-1', 'tpl-1', false);
    // Not yet: the parent reloads the page on `applied`, which would remove the panel.
    expect(applied).not.toHaveBeenCalled();
    expect(closed).not.toHaveBeenCalled();
    const panel = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="apply-warnings"]');
    expect(panel?.querySelectorAll('li')).toHaveLength(2);
    expect(panel?.textContent).toContain('Leave type AL skipped');

    panel?.querySelector('button')?.click();

    expect(applied).toHaveBeenCalledTimes(1);
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it('reports the apply and closes straight away when there is nothing to report', async () => {
    await setUp([]);
    const applied = jest.fn();
    const closed = jest.fn();
    fixture.componentInstance.applied.subscribe(applied);
    fixture.componentInstance.closed.subscribe(closed);

    await apply();

    expect(applied).toHaveBeenCalledTimes(1);
    expect(closed).toHaveBeenCalledTimes(1);
    expect((fixture.nativeElement as HTMLElement).querySelector('[data-testid="apply-warnings"]')).toBeNull();
  });
});
