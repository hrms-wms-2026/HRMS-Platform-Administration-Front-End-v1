import { buildTemplatePayloadPreview } from './template-payload-preview';

const timeOffPayload = {
  schema_version: 1,
  leave_types: [
    {
      code: 'AL',
      name: 'Annual Leave',
      color: '#2563EB',
      is_paid: true,
      applicable_gender: 'all',
      requires_document: false,
      document_required_after_hours: null,
      policies: [
        {
          name: 'Annual Leave - standard',
          amount_hours: 112,
          amount_period: 'year',
          carry_forward_cap_hours: 56,
          carry_forward_expiry_months: 3,
          eligible_from: 'after_probation',
          eligible_after_months: null,
          minimum_notice_days: 3,
          approval_mode: 'any_one',
        },
      ],
    },
    {
      code: 'SL',
      name: 'Sick Leave',
      color: '#DC2626',
      is_paid: true,
      applicable_gender: 'all',
      requires_document: true,
      document_required_after_hours: 16,
      policies: [
        {
          name: 'Sick Leave - standard',
          amount_hours: 56,
          amount_period: 'year',
          carry_forward_cap_hours: null,
          carry_forward_expiry_months: null,
          eligible_from: 'immediately',
          eligible_after_months: null,
          minimum_notice_days: 0,
          approval_mode: 'any_one',
        },
      ],
    },
  ],
};

const onboardingPayload = {
  schema_version: 1,
  checklist_templates: [
    {
      template_type: 'offboarding',
      name: 'Standard offboarding',
      tasks: [
        { title: 'Return laptop', ownerType: 'employee', dueOffsetDays: 0, isRequired: true },
        { title: 'Final settlement', ownerType: 'hr', dueOffsetDays: 7, isRequired: true },
        { title: 'Exit interview', ownerType: 'hr', dueOffsetDays: 0, isRequired: false },
      ],
    },
  ],
};

describe('buildTemplatePayloadPreview', () => {
  it('describes leave types and their policies in hours and days', () => {
    const preview = buildTemplatePayloadPreview('time_off_policy', timeOffPayload);

    expect(preview?.kind).toBe('time_off_policy');
    if (preview?.kind !== 'time_off_policy') return;
    const [annual, sick] = preview.leaveTypes;
    expect(annual.code).toBe('AL');
    expect(annual.document).toBe('Not required');
    expect(annual.policies[0]).toEqual({
      name: 'Annual Leave - standard',
      amount: '112 h (14 d) / year',
      eligibility: 'After probation',
      carryForward: '56 h (7 d), expires after 3 mo',
      notice: '3 d',
      approval: 'Any one approver',
    });
    expect(sick.document).toBe('After 16 h (2 d)');
    expect(sick.policies[0].carryForward).toBe('None');
    expect(sick.policies[0].notice).toBe('None');
  });

  it('describes checklist templates with owners and due days', () => {
    const preview = buildTemplatePayloadPreview('onboarding', onboardingPayload);

    expect(preview?.kind).toBe('onboarding');
    if (preview?.kind !== 'onboarding') return;
    expect(preview.checklists[0].name).toBe('Standard offboarding');
    expect(preview.checklists[0].tasks).toEqual([
      { title: 'Return laptop', owner: 'Employee', due: 'Day 0', required: true },
      { title: 'Final settlement', owner: 'HR', due: 'Day 7', required: true },
      { title: 'Exit interview', owner: 'HR', due: 'Day 0', required: false },
    ]);
  });

  it('returns null for other types or unreadable payloads, so the raw JSON is shown instead', () => {
    expect(buildTemplatePayloadPreview('configuration', { timezone: 'UTC' })).toBeNull();
    expect(buildTemplatePayloadPreview('time_off_policy', { leave_types: 'nope' })).toBeNull();
    expect(buildTemplatePayloadPreview('time_off_policy', { leave_types: [{ code: 'X', policies: [{}] }] })).toBeNull();
    expect(buildTemplatePayloadPreview('onboarding', null)).toBeNull();
  });
});
