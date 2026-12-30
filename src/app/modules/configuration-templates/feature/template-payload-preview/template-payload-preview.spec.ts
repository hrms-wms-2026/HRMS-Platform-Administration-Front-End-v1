import { TestBed } from '@angular/core/testing';
import { TemplatePayloadPreview } from './template-payload-preview';

describe('TemplatePayloadPreview', () => {
  const render = (templateType: string, payload: Record<string, unknown> | null) => {
    const fixture = TestBed.createComponent(TemplatePayloadPreview);
    fixture.componentRef.setInput('templateType', templateType);
    fixture.componentRef.setInput('payload', payload);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('renders the leave types and policies of a time-off template', () => {
    const host = render('time_off_policy', {
      schema_version: 1,
      leave_types: [
        {
          code: 'CL', name: 'Casual Leave', color: '#0D9488', is_paid: true, applicable_gender: 'all',
          requires_document: false, document_required_after_hours: null,
          policies: [{ name: 'Casual Leave - standard', amount_hours: 56, amount_period: 'year', eligible_from: 'immediately',
            minimum_notice_days: 0, approval_mode: 'any_one', carry_forward_cap_hours: null, carry_forward_expiry_months: null }],
        },
      ],
    });

    expect(host.querySelector('[data-testid="time-off-preview"]')).not.toBeNull();
    expect(host.textContent).toContain('Casual Leave - standard');
    expect(host.textContent).toContain('56 h (7 d) / year');
  });

  it('renders the tasks of a checklist template', () => {
    const host = render('onboarding', {
      schema_version: 1,
      checklist_templates: [
        { template_type: 'offboarding', name: 'Standard offboarding',
          tasks: [{ title: 'Revoke system access and email', ownerType: 'it', dueOffsetDays: 0, isRequired: true }] },
      ],
    });

    expect(host.querySelector('[data-testid="checklist-preview"]')).not.toBeNull();
    expect(host.textContent).toContain('1. Revoke system access and email');
    expect(host.textContent).toContain('IT · Day 0');
  });

  it('renders nothing for a type without a preview', () => {
    expect(render('configuration', { timezone: 'UTC' }).textContent?.trim()).toBe('');
  });
});
