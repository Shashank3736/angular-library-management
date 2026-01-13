import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-form-input',
  imports: [ReactiveFormsModule],
  templateUrl: './form-input.html',
  styleUrl: './form-input.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormInput {
  /** Form control to bind */
  readonly control = input.required<FormControl>();

  /** Input label text */
  readonly label = input.required<string>();

  /** Input type (text, email, password, etc.) */
  readonly type = input<string>('text');

  /** Placeholder text */
  readonly placeholder = input<string>('');

  /** Unique ID for the input */
  readonly inputId = input.required<string>();

  /** Autocomplete attribute */
  readonly autocomplete = input<string>('off');

  /** Error messages map: { errorKey: message } */
  readonly errorMessages = input<Record<string, string>>({});

  /** Whether the input should show error state on dirty (while typing) */
  readonly showErrorOnDirty = input<boolean>(false);

  /** Whether the input should show error state */
  get showError(): boolean {
    const ctrl = this.control();
    if (this.showErrorOnDirty()) {
      return ctrl.invalid && (ctrl.touched || ctrl.dirty);
    }
    return ctrl.invalid && ctrl.touched;
  }

  /** Current error message to display */
  get errorMessage(): string {
    const ctrl = this.control();
    const messages = this.errorMessages();
    const label = this.label();

    if (!ctrl.errors) return '';

    const errorKey = Object.keys(ctrl.errors)[0];
    return messages[errorKey] || `Invalid ${label.toLowerCase()}`;
  }
}
