import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AdminNavbar } from '../../shared/feature/admin-navbar/admin-navbar';

@Component({
    selector: 'app-layout-admin',
    standalone: true,
    imports: [RouterOutlet, AdminNavbar],
    templateUrl: './layout-admin.html',
    styleUrl: './layout-admin.css',
})
export class LayoutAdmin { }
