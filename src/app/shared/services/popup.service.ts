import { Injectable, inject } from '@angular/core';
import { Dialog } from '@angular/cdk/dialog';
import { PopupComponent, PopupData } from '../components/popup/popup.component';
import { Observable, map } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class PopupService {
    private dialog = inject(Dialog);

    alert(message: string, title?: string, type: 'success' | 'error' | 'warning' | 'info' = 'info'): Observable<void> {
        const config = {
            data: { message, title, type },
            disableClose: true,
            panelClass: 'custom-dialog-panel'
        };

        return this.dialog.open<void, PopupData>(PopupComponent, config).closed.pipe(
            map(() => undefined)
        );
    }

    confirm(message: string, title: string = 'Confirm Action', confirmText: string = 'Yes', cancelText: string = 'No'): Observable<boolean> {
        const config = {
            data: {
                message,
                title,
                type: 'confirm' as const,
                confirmText,
                cancelText
            },
            disableClose: true,
            panelClass: 'custom-dialog-panel'
        };

        return this.dialog.open<boolean, PopupData>(PopupComponent, config).closed.pipe(
            map(result => !!result)
        );
    }
}
