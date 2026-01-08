import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Navbar } from '../../shared/feature/navbar/navbar';

@Component({
    selector: 'app-layout-main',
    standalone: true,
    imports: [RouterOutlet, Navbar],
    templateUrl: './layout-main.html',
    styleUrl: './layout-main.css',
})
export class LayoutMain { }
