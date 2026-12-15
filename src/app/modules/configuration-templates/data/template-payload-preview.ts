/**
 * Turns a typed configuration template payload into rows for a readable preview.
 * Only the types the backend can apply have a preview: time_off_policy (MTG-02) and
 * onboarding checklists (MTG-07). Anything that doesn't match the expected shape returns
 * null, and the page falls back to the raw JSON.
 */

export interface LeavePolicyPreview {
  name: string;
  amount: string;
  eligibility: string;
  carryForward: string;
  notice: string;
  approval: string;
}

export interface LeaveTypePreview {
  code: string;
  name: string;
  color: string;
  paid: boolean;
  gender: string;
  document: string;
  policies: LeavePolicyPreview[];
}

export interface ChecklistTaskPreview {
  title: string;
  owner: string;
  due: string;
  required: boolean;
}

export interface ChecklistTemplatePreview {
  type: string;
  name: string;
  tasks: ChecklistTaskPreview[];
}

export type TemplatePayloadPreview =
  | { kind: 'time_off_policy'; leaveTypes: LeaveTypePreview[] }
  | { kind: 'onboarding'; checklists: ChecklistTemplatePreview[] };

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const str = (value: unknown, fallback = ''): string => (typeof value === 'string' ? value : fallback);
const num = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);

function hours(value: number): string {
  const days = value / 8;
  const dayText = Number.isInteger(days) ? `${days} d` : `${days.toFixed(1)} d`;
  return `${value} h (${dayText})`;
}

const ELIGIBILITY: Record<string, string | undefined> = {
  immediately: 'Immediately',
  after_probation: 'After probation',
};

const APPROVAL: Record<string, string | undefined> = {
  any_one: 'Any one approver',
  all_must_approve: 'All approvers',
  in_order: 'Approvers in order',
  none: 'No approval',
};

const OWNER: Record<string, string | undefined> = {
  employee: 'Employee',
  manager: 'Manager',
  hr: 'HR',
  it: 'IT',
  custom_user: 'Specific person',
};

function toPolicy(raw: unknown): LeavePolicyPreview | null {
  if (!isObject(raw)) return null;
  const amount = num(raw['amount_hours']);
  if (amount === null) return null;
  const period = str(raw['amount_period']);
  const eligibleFrom = str(raw['eligible_from']);
  const afterMonths = num(raw['eligible_after_months']);
  const cap = num(raw['carry_forward_cap_hours']);
  const expiry = num(raw['carry_forward_expiry_months']);
  const notice = num(raw['minimum_notice_days']) ?? 0;

  return {
    name: str(raw['name']),
    amount: `${hours(amount)} / ${period || '?'}`,
    eligibility:
      eligibleFrom === 'after_months' && afterMonths !== null
        ? `After ${afterMonths} months`
        : (ELIGIBILITY[eligibleFrom] ?? eligibleFrom),
    carryForward: cap === null ? 'None' : `${hours(cap)}${expiry !== null ? `, expires after ${expiry} mo` : ''}`,
    notice: notice === 0 ? 'None' : `${notice} d`,
    approval: APPROVAL[str(raw['approval_mode'])] ?? str(raw['approval_mode']),
  };
}

function toLeaveType(raw: unknown): LeaveTypePreview | null {
  if (!isObject(raw) || !Array.isArray(raw['policies'])) return null;
  const policies = raw['policies'].map(toPolicy);
  if (policies.some((p) => p === null)) return null;
  const requiresDocument = raw['requires_document'] === true;
  const after = num(raw['document_required_after_hours']);

  return {
    code: str(raw['code']),
    name: str(raw['name']),
    color: str(raw['color'], '#94A3B8'),
    paid: raw['is_paid'] === true,
    gender: str(raw['applicable_gender'], 'all'),
    document: !requiresDocument ? 'Not required' : after === null ? 'Always' : `After ${hours(after)}`,
    policies: policies as LeavePolicyPreview[],
  };
}

function toTask(raw: unknown): ChecklistTaskPreview | null {
  if (!isObject(raw)) return null;
  const due = num(raw['dueOffsetDays']) ?? 0;
  return {
    title: str(raw['title']),
    owner: OWNER[str(raw['ownerType'])] ?? str(raw['ownerType']),
    due: due === 0 ? 'Day 0' : `Day ${due}`,
    required: raw['isRequired'] === true,
  };
}

function toChecklist(raw: unknown): ChecklistTemplatePreview | null {
  if (!isObject(raw) || !Array.isArray(raw['tasks'])) return null;
  const tasks = raw['tasks'].map(toTask);
  if (tasks.some((t) => t === null)) return null;
  return {
    type: str(raw['template_type']),
    name: str(raw['name']),
    tasks: tasks as ChecklistTaskPreview[],
  };
}

export function buildTemplatePayloadPreview(
  templateType: string,
  payload: Record<string, unknown> | null,
): TemplatePayloadPreview | null {
  if (!payload) return null;

  if (templateType === 'time_off_policy' && Array.isArray(payload['leave_types'])) {
    const leaveTypes = payload['leave_types'].map(toLeaveType);
    return leaveTypes.some((t) => t === null)
      ? null
      : { kind: 'time_off_policy', leaveTypes: leaveTypes as LeaveTypePreview[] };
  }

  if (templateType === 'onboarding' && Array.isArray(payload['checklist_templates'])) {
    const checklists = payload['checklist_templates'].map(toChecklist);
    return checklists.some((c) => c === null)
      ? null
      : { kind: 'onboarding', checklists: checklists as ChecklistTemplatePreview[] };
  }

  return null;
}
