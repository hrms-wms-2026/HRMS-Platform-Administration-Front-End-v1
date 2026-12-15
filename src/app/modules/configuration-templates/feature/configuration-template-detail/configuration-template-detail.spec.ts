import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { TenantsService } from '../../../tenants/data/tenants.service';
import { PermissionStore } from '../../../../core/permissions/permission.store';
import { NotificationService } from '../../../../core/services/notification.service';
import { ConfigurationTemplatesService } from '../../data/configuration-templates.service';
import { ConfigurationTemplateDetail } from './configuration-template-detail';

const detail = {
  template: {
    id: 'tpl-1',
    templateKey: 'time_off.lk_standard.v1',
    templateType: 'time_off_policy',
    name: 'Sri Lanka standard leave',
    description: null,
    version: 1,
    moduleKeys: ['time_off'],
    industryProfileTag: null,
    payloadJson: {
      schema_version: 1,
      leave_types: [
        {
          code: 'AL', name: 'Annual Leave', color: '#2563EB', is_paid: true, applicable_gender: 'all',
          requires_document: false, document_required_after_hours: null,
          policies: [{ name: 'Annual Leave - standard', amount_hours: 112, amount_period: 'year', eligible_from: 'after_probation',
            minimum_notice_days: 3, approval_mode: 'any_one', carry_forward_cap_hours: 56, carry_forward_expiry_months: 3 }],
        },
      ],
    },
    isSystem: true,
    isActive: true,
    createdById: 'u-1',
    createdAt: '2026-11-30T00:00:00Z',
    updatedAt: null,
  },
  applyHistory: [],
};

describe('ConfigurationTemplateDetail', () => {
  let fixture: ComponentFixture<ConfigurationTemplateDetail>;
  let getById: jest.Mock;
  const success = jest.fn();

  beforeEach(async () => {
    getById = jest.fn(() => of(detail));
    await TestBed.configureTestingModule({
      imports: [ConfigurationTemplateDetail],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => 'tpl-1' } } } },
        { provide: PermissionStore, useValue: { hasPermission: () => true } },
        { provide: NotificationService, useValue: { success, error: jest.fn() } },
        {
          provide: ConfigurationTemplatesService,
          useValue: {
            getById,
            applyToTenant: () => of({ applicationId: 'app-1', appliedVersion: 1, warnings: ['Leave type AL skipped: already exists.'] }),
          },
        },
        {
          provide: TenantsService,
          useValue: { list: () => of({ items: [{ id: 't-1', name: 'Acme', slug: 'acme', status: 'Active' }], total: 1, page: 1, pageSize: 25 }) },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ConfigurationTemplateDetail);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('shows a readable preview of a time-off payload', () => {
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[data-testid="time-off-preview"]')).not.toBeNull();
    expect(host.textContent).toContain('112 h (14 d) / year');
  });

  it('keeps the apply warnings on screen until Done, then reloads the template', async () => {
    const component = fixture.componentInstance as unknown as { openApplyModal(): void };
    component.openApplyModal();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    host.querySelector<HTMLInputElement>('input[type="radio"][name="tenant"]')!.click();
    fixture.detectChanges();
    const applyButton = Array.from(host.querySelectorAll('button')).find((b) => b.textContent?.includes('Apply Template'));
    applyButton!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const panel = host.querySelector('[data-testid="apply-warnings"]');
    expect(panel?.textContent).toContain('Leave type AL skipped');
    expect(getById).toHaveBeenCalledTimes(1);

    panel!.querySelector('button')!.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(success).toHaveBeenCalledWith('Template applied to tenant.');
    expect(getById).toHaveBeenCalledTimes(2);
  });
});
