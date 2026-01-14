# Authentication

This folder contains the authentication components and service for the Library Management application.

## Test Credentials

For testing purposes, you can use the following credentials:

| Field    | Value           |
|----------|-----------------|
| Email    | `test@library.com` |
| Password | `Test@123`      |

## How It Works

### Authentication Flow

1. **Login**: Users enter their email and password. The system validates credentials against locally stored user data.
2. **Registration**: New users fill out the registration form. Upon successful registration, their data is stored locally.
3. **Session Persistence**: User sessions are persisted in localStorage, so users stay logged in across page refreshes.
4. **Logout**: Users can log out from the Profile page. This clears the session data.

### AuthService

The `AuthService` (`auth.service.ts`) manages all authentication-related functionality:

- `login(email, password)` - Validates credentials and creates a session
- `logout()` - Clears the current user session
- `register(userData)` - Registers a new user
- `updateProfile(updates)` - Updates the current user's profile
- `currentUser` - Signal containing the current logged-in user (or null)
- `isLoggedIn` - Computed signal that returns true if a user is logged in

### Storage

- **Users**: All registered users are stored in localStorage under the key `library_users`
- **Current Session**: The current logged-in user is stored in localStorage under the key `library_current_user`

### Pre-seeded Test User

The test user (`test@library.com`) is automatically created when the application starts if it doesn't already exist.

## Registration Requirements

When registering a new user, the following validations apply:

- **Name**: Minimum 3 characters, letters only
- **Email**: Valid email format
- **Password**: Minimum 8 characters, must include:
  - At least one uppercase letter
  - At least one lowercase letter
  - At least one digit
  - At least one special character
- **Mobile**: 8-10 digits
- **Date of Birth**: User must be at least 14 years old
- **Address**: Combined address fields must be at least 10 characters
