import { Routes } from '@angular/router';
import { adminGuard } from './auth/guards/admin.guard';
import { authGuard } from './auth/guards/auth.guard';

export const routes: Routes = [
    // Main layout with navbar (requires authentication)
    {
        path: '',
        loadComponent: () =>
            import('./layout/layout-main/layout-main').then((m) => m.LayoutMain),
        canActivate: [authGuard],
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
            {
                path: 'books',
                loadComponent: () =>
                    import('./pages/admin/book-management/book-management').then((m) => m.BookManagement),
            },
            {
                path: 'borrowed-books',
                loadComponent: () =>
                    import('./pages/admin/borrowed-books/borrowed-books').then((m) => m.BorrowedBooks),
            },
            {
                path: 'members',
                loadComponent: () =>
                    import('./pages/admin/members-management/members-management').then((m) => m.MembersManagement),
            },
            {
                path: 'reports',
                loadComponent: () =>
                    import('./pages/admin/reports-analytics/reports-analytics').then((m) => m.ReportsAnalytics),
            },
            {
                path: 'donations',
                loadComponent: () =>
                    import('./pages/admin/donations/donations').then((m) => m.Donations),
            },
            {
                path: 'complaints',
                loadComponent: () =>
                    import('./pages/admin/manage-complaints/manage-complaints').then((m) => m.ManageComplaints),
            },
            {
                path: 'profile',
                loadComponent: () =>
                    import('./pages/admin/admin-profile/admin-profile').then((m) => m.AdminProfile),
            },
        ],
    },
    // Staff layout (protected by admin guard - allows staff access)
    {
        path: 'staff',
        loadComponent: () =>
            import('./layout/layout-admin/layout-admin').then((m) => m.LayoutAdmin),
        canActivate: [adminGuard],
        children: [
            {
                path: '',
                loadComponent: () =>
                    import('./pages/admin/admin-dashboard/admin-dashboard').then((m) => m.AdminDashboard),
            },
            {
                path: 'books',
                loadComponent: () =>
                    import('./pages/admin/book-management/book-management').then((m) => m.BookManagement),
            },
            {
                path: 'borrowed-books',
                loadComponent: () =>
                    import('./pages/admin/borrowed-books/borrowed-books').then((m) => m.BorrowedBooks),
            },
            {
                path: 'members',
                loadComponent: () =>
                    import('./pages/admin/members-management/members-management').then((m) => m.MembersManagement),
            },
            {
                path: 'reports',
                loadComponent: () =>
                    import('./pages/admin/reports-analytics/reports-analytics').then((m) => m.ReportsAnalytics),
            },
            {
                path: 'donations',
                loadComponent: () =>
                    import('./pages/admin/donations/donations').then((m) => m.Donations),
            },
            {
                path: 'complaints',
                loadComponent: () =>
                    import('./pages/admin/manage-complaints/manage-complaints').then((m) => m.ManageComplaints),
            },
            {
                path: 'profile',
                loadComponent: () =>
                    import('./pages/admin/admin-profile/admin-profile').then((m) => m.AdminProfile),
            },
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
