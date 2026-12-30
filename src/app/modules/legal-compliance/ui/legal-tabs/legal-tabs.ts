import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

/** Links between the legal documents and the evidence that they were accepted. */
@Component({
  selector: 'app-legal-tabs',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav aria-label="Legal" class="flex gap-1 border-b border-slate-200 dark:border-slate-700">
      @for (tab of tabs; track tab.route) {
        <a
          [routerLink]="tab.route"
          routerLinkActive="border-indigo-600! text-indigo-700! dark:border-indigo-400! dark:text-indigo-300!"
          [routerLinkActiveOptions]="{ exact: true }"
          ariaCurrentWhenActive="page"
          class="-mb-px border-b-2 border-transparent px-4 py-2 text-sm font-medium text-slate-500 transition-colors hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
          >{{ tab.label }}</a
        >
      }
    </nav>
  `,
})
export class LegalTabs {
  protected readonly tabs = [
    { route: '/legal-documents', label: 'Documents' },
    { route: '/legal-documents/evidence', label: 'Evidence' },
  ];
}
