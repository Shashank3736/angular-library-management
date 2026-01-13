import { Routes } from '@angular/router';
import { adminGuard } from './auth/guards/admin.guard';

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
            }
        ],
    },
    // Admin layout (protected by admin guard)
    {
        path: 'admin',
        loadComponent: () =>
            import('./layout/layout-admin/layout-admin').then((m) => m.LayoutAdmin),
        canActivate: [adminGuard],
        children: [
            {
                path: '',
                loadComponent: () =>
                    import('./pages/admin/admin-dashboard/admin-dashboard').then((m) => m.AdminDashboard),
            },
            // Future admin routes will be added here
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

