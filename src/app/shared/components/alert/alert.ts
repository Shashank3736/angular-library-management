import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type AlertType = 'success' | 'error' | 'warning' | 'info';

@Component({
  selector: 'app-alert',
  imports: [],
  templateUrl: './alert.html',
  styleUrl: './alert.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Alert {
  /** Alert type determines styling */
  readonly type = input<AlertType>('info');

  /** Title text */
  readonly title = input<string>('');

  /** Message text */
  readonly message = input<string>('');
}
