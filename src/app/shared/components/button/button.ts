import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger';
export type ButtonType = 'button' | 'submit' | 'reset';

@Component({
  selector: 'app-button',
  imports: [],
  templateUrl: './button.html',
  styleUrl: './button.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Button {
  /** Button type */
  readonly type = input<ButtonType>('button');

  /** Button visual variant */
  readonly variant = input<ButtonVariant>('primary');

  /** Whether the button is in loading state */
  readonly loading = input<boolean>(false);

  /** Whether the button is disabled */
  readonly disabled = input<boolean>(false);

  /** Full width button */
  readonly fullWidth = input<boolean>(false);
}
