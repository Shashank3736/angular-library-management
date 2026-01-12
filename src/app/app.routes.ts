import { Routes } from '@angular/router';

export const routes: Routes = [
    // Main layout with navbar (home and other public pages)
    {
        path: '',
        loadComponent: () =>
            import('./layout/layout-main/layout-main').then((m) => m.LayoutMain),
        children: [
            {
                path: '',
                loadComponent: () =>
                    import('./home/home').then((m) => m.Home),
            },
            {
                path: 'profile',
                loadComponent: () =>
                    import('./pages/profile/profile').then((m) => m.Profile),
            },
            {
                path: 'books',
                loadComponent: () =>
                    import('./pages/books/books').then((m) => m.Books),
            },
            {
                path: 'reservations',
                loadComponent: () =>
                    import('./pages/reservations/reservations').then((m) => m.Reservations),
            }
        ],
    },
    // Auth layout without navbar
    {
        path: '',
        loadComponent: () =>
            import('./layout/layout-auth/layout-auth').then((m) => m.LayoutAuth),
        children: [
            {
                path: 'register',
                loadComponent: () =>
                    import('./auth/register/register').then((m) => m.Register),
            },
            {
                path: 'login',
                loadComponent: () =>
                    import('./auth/login/login').then((m) => m.Login),
            },
        ],
    },
];
