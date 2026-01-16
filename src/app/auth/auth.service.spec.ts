import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    // Mock localStorage
    const store: Record<string, string> = {};
    const mockLocalStorage = {
      getItem: (key: string) => store[key] || null,
      setItem: (key: string, value: string) => {
        store[key] = value.toString();
      },
      removeItem: (key: string) => {
        delete store[key];
      },
      clear: () => {
        for (const key in store) delete store[key];
      },
    };

    Object.defineProperty(window, 'localStorage', {
      value: mockLocalStorage,
      writable: true,
    });

    TestBed.configureTestingModule({
      providers: [AuthService],
    });
    service = TestBed.inject(AuthService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should register a user with hashed password', async () => {
    const userData = {
      email: 'newuser@example.com',
      password: 'password123',
      name: 'New User',
      countryCode: '+91',
      mobileNumber: '9876543210',
      addressLine1: 'Address',
      addressLine2: '',
      city: 'City',
      state: 'State',
      pincode: '123456',
      dateOfBirth: '2000-01-01',
      secretQuestion: 'q',
      secretAnswer: 'a',
    };

    const result = await service.register(userData);
    expect(result.success).toBe(true);

    const users = JSON.parse(localStorage.getItem('library_users') || '[]');
    const user = users.find((u: any) => u.email === userData.email);
    expect(user).toBeTruthy();
    expect(user.password).not.toBe('password123');
    // SHA-256 of 'password123'
    expect(user.password).toBe('ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f');
  });

  it('should login with correct password', async () => {
    const userData = {
      email: 'login@example.com',
      password: 'password123',
      name: 'Login User',
      countryCode: '+91',
      mobileNumber: '9876543210',
      addressLine1: 'Address',
      addressLine2: '',
      city: 'City',
      state: 'State',
      pincode: '123456',
      dateOfBirth: '2000-01-01',
      secretQuestion: 'q',
      secretAnswer: 'a',
    };
    await service.register(userData);

    const result = await service.login('login@example.com', 'password123');
    expect(result.success).toBe(true);
    expect(service.isLoggedIn()).toBe(true);
  });

  it('should fail login with incorrect password', async () => {
    const userData = {
      email: 'fail@example.com',
      password: 'password123',
      name: 'Fail User',
      countryCode: '+91',
      mobileNumber: '9876543210',
      addressLine1: 'Address',
      addressLine2: '',
      city: 'City',
      state: 'State',
      pincode: '123456',
      dateOfBirth: '2000-01-01',
      secretQuestion: 'q',
      secretAnswer: 'a',
    };
    await service.register(userData);

    const result = await service.login('fail@example.com', 'wrongpassword');
    expect(result.success).toBe(false);
    expect(service.isLoggedIn()).toBe(false);
  });
});
