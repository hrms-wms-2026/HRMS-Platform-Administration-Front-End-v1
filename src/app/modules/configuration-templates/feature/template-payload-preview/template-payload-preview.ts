import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { buildTemplatePayloadPreview } from '../../data/template-payload-preview';

/** Readable view of a time_off_policy or onboarding template payload. Renders nothing for other
 *  types or for a payload it can't read, so the caller keeps showing the raw JSON. */
@Component({
  selector: 'app-template-payload-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (preview(); as p) {
      @if (p.kind === 'time_off_policy') {
        <div class="flex flex-col gap-3" data-testid="time-off-preview">
          @for (type of p.leaveTypes; track type.code) {
            <div class="rounded-lg border border-slate-200 p-4 dark:border-slate-700">
              <div class="flex flex-wrap items-center gap-2">
                <span class="h-3 w-3 shrink-0 rounded-full" [style.background-color]="type.color"></span>
                <span class="font-medium text-slate-900 dark:text-slate-100">{{ type.name }}</span>
                <span class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{{ type.code }}</span>
                <span class="text-xs text-slate-500 dark:text-slate-400">
                  {{ type.paid ? 'Paid' : 'Unpaid' }} · {{ type.gender === 'all' ? 'All genders' : type.gender }} · Document: {{ type.document }}
                </span>
              </div>
              <div class="mt-3 overflow-x-auto">
                <table class="w-full min-w-[36rem] text-left text-xs">
                  <thead class="text-slate-500 dark:text-slate-400">
                    <tr>
                      <th class="py-1 pr-3 font-medium">Policy</th>
                      <th class="py-1 pr-3 font-medium">Amount</th>
                      <th class="py-1 pr-3 font-medium">Eligible</th>
                      <th class="py-1 pr-3 font-medium">Carry forward</th>
                      <th class="py-1 pr-3 font-medium">Notice</th>
                      <th class="py-1 font-medium">Approval</th>
                    </tr>
                  </thead>
                  <tbody class="text-slate-900 dark:text-slate-100">
                    @for (policy of type.policies; track policy.name) {
                      <tr class="border-t border-slate-100 dark:border-slate-800">
                        <td class="py-1.5 pr-3">{{ policy.name }}</td>
                        <td class="py-1.5 pr-3">{{ policy.amount }}</td>
                        <td class="py-1.5 pr-3">{{ policy.eligibility }}</td>
                        <td class="py-1.5 pr-3">{{ policy.carryForward }}</td>
                        <td class="py-1.5 pr-3">{{ policy.notice }}</td>
                        <td class="py-1.5">{{ policy.approval }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          }
          <p class="text-xs text-slate-500 dark:text-slate-400">
            Days assume 8 working hours. Policies apply to all employees. Existing leave types (same code) are skipped.
          </p>
        </div>
      } @else {
        <div class="flex flex-col gap-3" data-testid="checklist-preview">
          @for (checklist of p.checklists; track checklist.type + checklist.name) {
            <div class="rounded-lg border border-slate-200 p-4 dark:border-slate-700">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-medium text-slate-900 dark:text-slate-100">{{ checklist.name }}</span>
                <span class="rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-medium capitalize text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">{{ checklist.type }}</span>
              </div>
              <ol class="mt-3 flex flex-col gap-1 text-xs">
                @for (task of checklist.tasks; track $index) {
                  <li class="flex flex-wrap items-baseline gap-x-2 border-t border-slate-100 pt-1 first:border-0 first:pt-0 dark:border-slate-800">
                    <span class="text-slate-900 dark:text-slate-100">{{ $index + 1 }}. {{ task.title }}</span>
                    <span class="text-slate-500 dark:text-slate-400">{{ task.owner }} · {{ task.due }}{{ task.required ? '' : ' · optional' }}</span>
                  </li>
                }
              </ol>
            </div>
          }
          <p class="text-xs text-slate-500 dark:text-slate-400">
            Created once per company. Due days count from the last working day (offboarding) or start date (onboarding).
            Manager, HR and IT tasks are assigned to the tenant owner until HR reassigns them.
          </p>
        </div>
      }
    }
  `,
})
export class TemplatePayloadPreview {
  readonly templateType = input.required<string>();
  readonly payload = input.required<Record<string, unknown> | null>();

  protected readonly preview = computed(() => buildTemplatePayloadPreview(this.templateType(), this.payload()));
}
