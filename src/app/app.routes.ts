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
            },
            {
                path: 'fines',
                loadComponent: () =>
                    import('./pages/fines/fines').then((m) => m.Fines),
            },
            {
                path: 'payment-history',
                loadComponent: () =>
                    import('./pages/fines/payment-history').then((m) => m.PaymentHistory),
            },
            {
                path: 'payment-receipt/:paymentId',
                loadComponent: () =>
                    import('./pages/fines/payment-receipt').then((m) => m.PaymentReceiptComponent),
            },
            {
                path: 'complaints',
                loadComponent: () =>
                    import('./pages/complaints/complaints').then((m) => m.Complaints),
            },
            {
                path: 'donate',
                loadComponent: () =>
                    import('./pages/donations/donations').then((m) => m.DonationsComponent),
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
            {
                path: 'forgot-password',
                loadComponent: () =>
                    import('./auth/forgot-password/forgot-password').then((m) => m.ForgotPassword),
            },
        ],
    },
];
