import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { PLATFORM_ID } from '@angular/core';
import { vi, describe, beforeEach, it, expect, afterEach } from 'vitest';

describe('AuthService', () => {
  let service: AuthService;
  let store: Record<string, string> = {};

  beforeEach(() => {
    store = {};

    // Mock localStorage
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

  it('should login successfully with correct password', async () => {
    // TEST_USER is initialized in constructor if local storage empty.
    // The password 'Test@123' is hashed in the service constant.
    const result = await service.login('test@library.com', 'Test@123');
    expect(result.success).toBeTruthy();
  });

  it('should fail login with incorrect password', async () => {
    const result = await service.login('test@library.com', 'WrongPass');
    expect(result.success).toBeFalsy();
  });

  it('should migrate legacy plaintext password on login', async () => {
    // Setup: Override storage with a plaintext user
    const legacyUser = {
       email: 'legacy@test.com',
       password: 'PlainPassword123', // Plaintext
       name: 'Legacy User',
       countryCode: '+91', mobileNumber: '9999999999', addressLine1: 'Addr', addressLine2: '', city: 'City', state: 'State', pincode: '1234', dateOfBirth: '1990-01-01', secretQuestion: 'q', secretAnswer: 'a'
    };

    store['library_users'] = JSON.stringify([legacyUser]);

    // Attempt login with plaintext
    const result = await service.login('legacy@test.com', 'PlainPassword123');
    expect(result.success).toBeTruthy();

    // Verify storage is updated with hash
    const users = JSON.parse(store['library_users']);
    const updatedUser = users.find((u: any) => u.email === 'legacy@test.com');
    expect(updatedUser.password).not.toBe('PlainPassword123');
  });

  it('should register user with hashed password', async () => {
     const newUser = {
        email: 'new@test.com',
        password: 'NewPassword123',
        name: 'New User',
        countryCode: '+91', mobileNumber: '9999999999', addressLine1: 'Addr', addressLine2: '', city: 'City', state: 'State', pincode: '1234', dateOfBirth: '1990-01-01', secretQuestion: 'q', secretAnswer: 'a'
     };

     const result = await service.register(newUser);
     expect(result.success).toBeTruthy();

     const users = JSON.parse(store['library_users']);
     const storedUser = users.find((u: any) => u.email === 'new@test.com');
     expect(storedUser.password).not.toBe('NewPassword123');
  });
});
