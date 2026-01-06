import { Routes } from '@angular/router';

export const routes: Routes = [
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
            }
        ],
    },
];
