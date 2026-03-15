import { Component, input, linkedSignal } from '@angular/core';

@Component({
  selector: 'app-section',
  template: `
    <section class="border-b border-line">
      <button
        type="button"
        class="flex w-full items-center gap-2 px-3.5 py-2 text-left transition-colors hover:bg-panel-2/60"
        [attr.aria-expanded]="isOpen()"
        (click)="toggle()"
      >
        <span class="label text-ink-2">{{ title() }}</span>
        @if (meta()) {
          <span class="label ml-auto truncate">{{ meta() }}</span>
        }
        <svg
          class="h-3 w-3 shrink-0 text-ink-3 transition-transform duration-150"
          [class.ml-auto]="!meta()"
          [class.rotate-180]="isOpen()"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      @if (isOpen()) {
        <div class="px-3.5 pb-3.5">
          <ng-content />
        </div>
      }
    </section>
  `,
})
export class SectionComponent {
  readonly title = input.required<string>();
  readonly meta = input('');
  readonly open = input(true);

  readonly isOpen = linkedSignal(() => this.open());

  toggle(): void {
    this.isOpen.update((open) => !open);
  }
}
