import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AuthService);

    // Clear local storage
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should hash password on register', async () => {
    const result = await service.register({
      email: 'new@test.com',
      password: 'password123',
      name: 'New User',
      countryCode: '+91',
      mobileNumber: '9876543210',
      addressLine1: 'Test Address',
      addressLine2: '',
      city: 'City',
      state: 'State',
      pincode: '123456',
      dateOfBirth: '1990-01-01',
      secretQuestion: 'q',
      secretAnswer: 'a'
    });

    expect(result.success).toBe(true);

    // Check storage directly to verify hashing
    const storedUsers = JSON.parse(localStorage.getItem('library_users') || '[]');
    const user = storedUsers.find((u: any) => u.email === 'new@test.com');

    expect(user).toBeTruthy();
    expect(user.password).not.toBe('password123');
    // SHA-256 hash of 'password123' is ...
    // ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f
    expect(user.password).toBe('ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f');
  });

  it('should migrate plaintext password on login', async () => {
    // Setup: manually insert a user with plaintext password
    const plaintextUser = {
      email: 'legacy@test.com',
      password: 'plaintextPassword',
      name: 'Legacy User',
      countryCode: '+91',
      mobileNumber: '9876543210',
      addressLine1: 'Test Address',
      addressLine2: '',
      city: 'City',
      state: 'State',
      pincode: '123456',
      dateOfBirth: '1990-01-01',
      secretQuestion: 'q',
      secretAnswer: 'a'
    };
    localStorage.setItem('library_users', JSON.stringify([plaintextUser]));

    // Login with plaintext password
    const result = await service.login('legacy@test.com', 'plaintextPassword');
    expect(result.success).toBe(true);

    // Verify storage is updated with hash
    const storedUsers = JSON.parse(localStorage.getItem('library_users') || '[]');
    const user = storedUsers.find((u: any) => u.email === 'legacy@test.com');

    expect(user.password).not.toBe('plaintextPassword');
    // Verify it is a hash (length 64 for sha-256 hex)
    expect(user.password.length).toBe(64);
  });

  it('should login with hashed password', async () => {
    // Register first (hashes password)
    await service.register({
      email: 'hashed@test.com',
      password: 'password123',
      name: 'Hashed User',
      countryCode: '+91',
      mobileNumber: '9876543210',
      addressLine1: 'Test Address',
      addressLine2: '',
      city: 'City',
      state: 'State',
      pincode: '123456',
      dateOfBirth: '1990-01-01',
      secretQuestion: 'q',
      secretAnswer: 'a'
    });

    // Login
    const result = await service.login('hashed@test.com', 'password123');
    expect(result.success).toBe(true);
  });

  it('should fail login with wrong password', async () => {
    await service.register({
      email: 'fail@test.com',
      password: 'password123',
      name: 'Fail User',
      countryCode: '+91',
      mobileNumber: '9876543210',
      addressLine1: 'Test Address',
      addressLine2: '',
      city: 'City',
      state: 'State',
      pincode: '123456',
      dateOfBirth: '1990-01-01',
      secretQuestion: 'q',
      secretAnswer: 'a'
    });

    const result = await service.login('fail@test.com', 'wrongpassword');
    expect(result.success).toBe(false);
  });
});
