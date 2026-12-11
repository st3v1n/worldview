import {
  Component,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';

@Component({
  selector: 'app-window',
  host: { class: 'contents' },
  template: `
    <section
      class="window panel fade-in flex flex-col"
      [class.window-maximized]="maximized()"
      [class.window-minimized]="minimized()"
      [style.--wx]="posX() + 'px'"
      [style.--wy]="posY() + 'px'"
      [style.--ww]="width() + 'px'"
      [style.z-index]="z()"
      (pointerdown)="raised.emit()"
    >
      <header
        class="flex cursor-move touch-none select-none items-center gap-2 border-b border-line bg-panel-2 px-2 py-1.5"
        (pointerdown)="startDrag($event)"
      >
        <span class="label shrink-0 text-ink-2">{{ title() }}</span>
        @if (meta()) {
          <span class="label ml-auto hidden truncate sm:inline">{{ meta() }}</span>
        }
        <div class="ml-auto flex shrink-0 items-center gap-1" (pointerdown)="$event.stopPropagation()">
          <button
            type="button"
            class="win-ctl"
            aria-label="Minimize window"
            (click)="minimized.set(!minimized())"
          >
            _
          </button>
          <button
            type="button"
            class="win-ctl"
            aria-label="Maximize window"
            (click)="maximized.set(!maximized())"
          >
            □
          </button>
          <button
            type="button"
            class="win-ctl win-ctl-close"
            aria-label="Close window"
            (click)="closed.emit()"
          >
            ×
          </button>
        </div>
      </header>
      @if (!minimized()) {
        <div class="min-h-0 flex-1 overflow-y-auto p-3">
          <ng-content />
        </div>
      }
    </section>
  `,
})
export class WindowComponent {
  readonly title = input.required<string>();
  readonly meta = input('');
  readonly x = input(16);
  readonly y = input(16);
  readonly width = input(320);
  readonly z = input(10);

  readonly closed = output<void>();
  readonly raised = output<void>();

  readonly posX = linkedSignal(() => this.x());
  readonly posY = linkedSignal(() => this.y());
  readonly minimized = signal(false);
  readonly maximized = signal(false);

  startDrag(event: PointerEvent): void {
    if (event.button !== 0 || this.maximized()) return;
    const startX = event.clientX;
    const startY = event.clientY;
    const originX = this.posX();
    const originY = this.posY();
    const handle = event.currentTarget as HTMLElement;
    handle.setPointerCapture(event.pointerId);

    const move = (moveEvent: PointerEvent) => {
      this.posX.set(Math.max(0, originX + moveEvent.clientX - startX));
      this.posY.set(Math.max(0, originY + moveEvent.clientY - startY));
    };
    const up = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    event.preventDefault();
  }
}
