import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { PLATFORM_ID } from '@angular/core';

describe('AuthService', () => {
  let service: AuthService;
  let store: Record<string, string> = {};

  beforeEach(() => {
    store = {};

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation((key: string) => store[key] || null);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key: string, value: string) => {
      store[key] = value;
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation((key: string) => {
      delete store[key];
    });

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        { provide: PLATFORM_ID, useValue: 'browser' }
      ]
    });
    service = TestBed.inject(AuthService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should register a user with hashed password', async () => {
    const result = await service.register({
      email: 'new@test.com',
      password: 'Password123!',
      name: 'New User',
      countryCode: '+91',
      mobileNumber: '9876543210',
      addressLine1: 'Address 1',
      addressLine2: '',
      city: 'City',
      state: 'State',
      pincode: '123456',
      dateOfBirth: '2000-01-01',
      secretQuestion: 'q1',
      secretAnswer: 'a1'
    });

    expect(result.success).toBe(true);
    // @ts-ignore
    const users = service.getStoredUsers();
    expect(users.length).toBeGreaterThan(0);
    const user = users.find(u => u.email === 'new@test.com');
    expect(user).toBeTruthy();
    expect(user?.password).not.toBe('Password123!'); // Should NOT be plaintext
    expect(user?.password.length).toBeGreaterThan(0);
  });

  it('should login with correct credentials', async () => {
     await service.register({
      email: 'login@test.com',
      password: 'Password123!',
      name: 'Login User',
      countryCode: '+91',
      mobileNumber: '9876543210',
      addressLine1: 'Address 1',
      addressLine2: '',
      city: 'City',
      state: 'State',
      pincode: '123456',
      dateOfBirth: '2000-01-01',
      secretQuestion: 'q1',
      secretAnswer: 'a1'
    });

    const result = await service.login('login@test.com', 'Password123!');
    expect(result.success).toBe(true);
    expect(service.isLoggedIn()).toBe(true);
  });

   it('should fail login with incorrect password', async () => {
     await service.register({
      email: 'fail@test.com',
      password: 'Password123!',
      name: 'Fail User',
      countryCode: '+91',
      mobileNumber: '9876543210',
      addressLine1: 'Address 1',
      addressLine2: '',
      city: 'City',
      state: 'State',
      pincode: '123456',
      dateOfBirth: '2000-01-01',
      secretQuestion: 'q1',
      secretAnswer: 'a1'
    });

    const result = await service.login('fail@test.com', 'WrongPass');
    expect(result.success).toBe(false);
    expect(service.isLoggedIn()).toBe(false);
  });

  it('should migrate plaintext password on login', async () => {
    // Manually insert a plaintext user
    const plaintextUser = {
      email: 'legacy@test.com',
      password: 'PlaintextPassword123',
      name: 'Legacy User',
      countryCode: '+91',
      mobileNumber: '9876543210',
      addressLine1: 'Address 1',
      addressLine2: '',
      city: 'City',
      state: 'State',
      pincode: '123456',
      dateOfBirth: '2000-01-01',
      secretQuestion: 'q1',
      secretAnswer: 'a1'
    };
    // @ts-ignore
    service.saveUsers([plaintextUser]);

    // Login with plaintext
    const result = await service.login('legacy@test.com', 'PlaintextPassword123');
    expect(result.success).toBe(true);

    // Verify it's hashed in storage now
    // @ts-ignore
    const users = service.getStoredUsers();
    const user = users.find(u => u.email === 'legacy@test.com');
    expect(user?.password).not.toBe('PlaintextPassword123');
  });
});
