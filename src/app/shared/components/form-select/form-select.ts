import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

export interface SelectOption {
    value: string;
    label: string;
}

@Component({
    selector: 'app-form-select',
    imports: [ReactiveFormsModule],
    templateUrl: './form-select.html',
    styleUrl: './form-select.css',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormSelect {
    /** Form control to bind */
    readonly control = input.required<FormControl>();

    /** Select label text */
    readonly label = input.required<string>();

    /** Select options */
    readonly options = input.required<SelectOption[]>();

    /** Unique ID for the select */
    readonly inputId = input.required<string>();

    /** Placeholder text */
    readonly placeholder = input<string>('Select an option');

    /** Error messages map: { errorKey: message } */
    readonly errorMessages = input<Record<string, string>>({});

    /** Whether the select should show error state */
    get showError(): boolean {
        const ctrl = this.control();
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
