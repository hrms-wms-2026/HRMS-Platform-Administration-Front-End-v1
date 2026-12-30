import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { TenantDetailComponent } from './tenant-detail';
import { TenantsService } from '../../data/tenants.service';
import { TenantAdminService } from '../../data/tenant-admin.service';
import { PermissionStore } from '../../../../core/permissions/permission.store';
import { NotificationService } from '../../../../core/services/notification.service';
import { TenantSubscriptionService } from '../../data/tenant-subscription.service';
import { InvoicesService } from '../../../invoices/data/invoices.service';

describe('TenantDetail', () => {
  let tenantsService: {
    getById: jest.Mock;
    changeStatus: jest.Mock;
    getProvisioningSummary: jest.Mock;
    confirmProvisioning: jest.Mock;
  };
  let notificationService: { success: jest.Mock; error: jest.Mock };

  const activeTenant = {
    id: 't1',
    companyName: 'Acme Inc',
    slug: 'acme',
    industryProfile: 'technology',
    companySizeRange: '11-50',
    status: 'active',
    subscriptionPlanId: null,
    settingsJson: null,
    legalEntityName: 'Acme Legal LLC',
    registrationNumber: 'REG123',
    country: 'US',
    currency: 'USD',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: null,
  };

  function setup(
    permissions: string[] = ['platform.tenants.read', 'platform.tenants.manage'],
    tenant: unknown = activeTenant,
    provisioningSummary: unknown = null,
  ) {
    tenantsService = {
      getById: jest.fn().mockReturnValue(of(tenant)),
      changeStatus: jest.fn(),
      getProvisioningSummary: jest.fn().mockReturnValue(of(provisioningSummary)),
      confirmProvisioning: jest.fn(),
    };
    const tenantAdminService = {
      updateTenant: jest.fn().mockReturnValue(of(undefined)),
      listRoles: jest.fn().mockReturnValue(of([])),
    };
    notificationService = { success: jest.fn(), error: jest.fn() };
    const tenantSubscriptionService = {
      get: jest.fn().mockReturnValue(
        of({
          tenantId: 't1',
          tenantName: 'Acme Inc',
          tenantSlug: 'acme',
          subscriptionId: 'sub-1',
          subscriptionPlanId: 'plan-1',
          planName: 'Growth',
          planCode: 'growth',
          status: 'active',
          billingCycle: 'monthly',
          currency: 'USD',
          amount: 199,
          currentPeriodStart: '2026-01-01',
          currentPeriodEnd: '2026-01-31',
          trialEndsAt: null,
          graceEndsAt: null,
          accessEndsAt: null,
          unpaidGracePeriodDays: 7,
          gatewayProvider: null,
          gatewayCustomerRef: null,
          gatewaySubscriptionRef: null,
          maintenanceStatus: null,
          maintenanceBillingCycle: null,
          maintenanceRenewalAt: null,
          maintenanceAmount: null,
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: null,
          isActiveAccess: true,
          isInTrial: false,
          isPastDue: false,
          isInGracePeriod: false,
          daysUntilRenewal: 12,
          daysUntilAccessEnds: null,
        }),
      ),
    };
    const invoicesService = {
      listByTenant: jest.fn().mockReturnValue(of({ items: [], total: 0, page: 1, pageSize: 25 })),
    };

    TestBed.configureTestingModule({
      imports: [TenantDetailComponent],
      providers: [
        { provide: TenantsService, useValue: tenantsService },
        { provide: TenantAdminService, useValue: tenantAdminService },
        { provide: NotificationService, useValue: notificationService },
        { provide: TenantSubscriptionService, useValue: tenantSubscriptionService },
        { provide: InvoicesService, useValue: invoicesService },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 't1' }) } },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TenantDetailComponent);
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
    fixture.detectChanges();
    return fixture;
  }

  it('loads and renders the tenant detail fields', () => {
    const fixture = setup();
    expect(tenantsService.getById).toHaveBeenCalledWith('t1');
    expect(fixture.nativeElement.textContent).toContain('Acme Inc');
    expect(fixture.nativeElement.textContent).toContain('REG123');
  });

  it('includes billing and invoice panels with the tenant id', () => {
    const fixture = setup();
    const subscriptionService = TestBed.inject(TenantSubscriptionService) as { get: jest.Mock };
    const invoicesService = TestBed.inject(InvoicesService) as { listByTenant: jest.Mock };

    expect(fixture.nativeElement.textContent).toContain('Billing & Renewal');
    expect(fixture.nativeElement.textContent).toContain('Recent Invoices');
    expect(subscriptionService.get).toHaveBeenCalledWith('t1');
    expect(invoicesService.listByTenant).toHaveBeenCalledWith('t1');
  });

  it('shows Suspend and Cancel actions for an active tenant when the user can manage', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    expect(component['availableActions']()).toEqual([
      { action: 'suspend', label: 'Suspend', confirmVariant: 'danger' },
      { action: 'cancel', label: 'Cancel', confirmVariant: 'danger' },
    ]);
  });

  it('hides all actions when the user lacks manage permission', () => {
    const fixture = setup(['platform.tenants.read']);
    const component = fixture.componentInstance;
    expect(component['availableActions']()).toEqual([]);
  });

  it('calls changeStatus with the reason and reloads on confirm', () => {
    const fixture = setup();
    tenantsService.changeStatus.mockReturnValue(of(undefined));
    const component = fixture.componentInstance;

    component['startAction']({ action: 'suspend', label: 'Suspend', confirmVariant: 'danger' });
    component['reason'].set('Non-payment');
    component['confirmAction']();

    expect(tenantsService.changeStatus).toHaveBeenCalledWith('t1', 'suspend', 'Non-payment');
    expect(notificationService.success).toHaveBeenCalledWith('Tenant status updated.');
    expect(tenantsService.getById).toHaveBeenCalledTimes(2);
  });

  const provisioningTenant = {
    id: 't1',
    companyName: 'Acme Inc',
    slug: 'acme',
    industryProfile: 'office_it',
    companySizeRange: '51-200',
    status: 'provisioning',
    subscriptionPlanId: 'plan-1',
    settingsJson: null,
    legalEntityName: 'Acme Legal LLC',
    registrationNumber: null,
    country: 'USA',
    currency: 'USD',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: null,
  };

  const incompleteSummary = {
    tenantId: 't1',
    status: 'provisioning',
    sections: {
      tenantDetails: { complete: true, summary: {}, missingFields: [] },
      subscription: { complete: true, summary: {}, missingFields: [] },
      modules: { complete: true, summary: {}, missingFields: [] },
      roles: { complete: true, summary: {}, missingFields: [] },
      settings: { complete: true, summary: {}, missingFields: [] },
      ownerInvite: { complete: false, summary: {}, missingFields: ['accepted'] },
    },
    canActivate: false,
    blockingErrors: [
      { code: 'owner_invite_pending', message: 'Owner has not accepted the invite yet.', section: 'ownerInvite' },
    ],
    warnings: [],
  };

  it('shows the provisioning checklist when the tenant is provisioning', () => {
    const fixture = setup(
      ['platform.tenants.read', 'platform.tenants.manage'],
      provisioningTenant,
      incompleteSummary,
    );

    expect(tenantsService.getProvisioningSummary).toHaveBeenCalledWith('t1');
    expect(fixture.nativeElement.textContent).toContain('Owner has not accepted the invite yet.');
  });

  it('disables Confirm & Activate when canActivate is false', () => {
    const fixture = setup(
      ['platform.tenants.read', 'platform.tenants.manage'],
      provisioningTenant,
      incompleteSummary,
    );
    const component = fixture.componentInstance;

    expect(component['provisioningSummary']()?.canActivate).toBe(false);
  });

  it('activates the tenant and reloads on confirm', () => {
    const readySummary = { ...incompleteSummary, canActivate: true, blockingErrors: [] };
    const fixture = setup(['platform.tenants.read', 'platform.tenants.manage'], provisioningTenant, readySummary);
    tenantsService.confirmProvisioning.mockReturnValue(of(undefined));
    const component = fixture.componentInstance;
    const loadTenantSpy = jest.spyOn(component, 'loadTenant');

    component['startActivation']();
    component['confirmActivation']();

    expect(tenantsService.confirmProvisioning).toHaveBeenCalledWith('t1');
    expect(loadTenantSpy).toHaveBeenCalled();
  });

  it('replaces the summary with the 422 response body when confirmation is blocked', () => {
    const readySummary = { ...incompleteSummary, canActivate: true, blockingErrors: [] };
    const fixture = setup(['platform.tenants.read', 'platform.tenants.manage'], provisioningTenant, readySummary);
    const rejectedSummary = { ...incompleteSummary, canActivate: false };
    tenantsService.confirmProvisioning.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 422, error: rejectedSummary })),
    );
    const component = fixture.componentInstance;

    component['startActivation']();
    component['confirmActivation']();

    expect(component['provisioningSummary']()).toEqual(rejectedSummary);
  });

  it.each([
    ['provisioning', true],
    ['trial', true],
    ['active', true],
    ['suspended', false],
    ['cancelled', false],
  ])('shows Invite Admin for a %s tenant: %s', (status, shown) => {
    const fixture = setup(undefined, { ...activeTenant, status });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent.includes('Invite Admin')).toBe(shown);
  });
});
