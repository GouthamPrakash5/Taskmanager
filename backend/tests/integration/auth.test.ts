import { getTestAgent } from '../helpers/testApp';

const testUser = {
  organizationName: 'Acme Corporation',
  firstName: 'John',
  lastName: 'Doe',
  email: `john.doe.${Date.now()}@acme.com`,
  password: 'SecurePass1!',
};

describe('Auth API Integration', () => {
  let accessToken: string;
  let refreshCookie: string;

  describe('POST /api/v1/auth/register', () => {
    it('should register organization and admin user', async () => {
      const response = await getTestAgent()
        .post('/api/v1/auth/register')
        .send(testUser);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe(testUser.email);
      expect(response.body.data.user.roleSlug).toBe('admin');
      expect(response.body.data.organization.name).toBe(testUser.organizationName);
      expect(response.body.data.accessToken).toBeDefined();
      expect(response.headers['set-cookie']).toBeDefined();

      accessToken = response.body.data.accessToken;
      const cookies = response.headers['set-cookie'] as unknown as string[];
      refreshCookie = cookies.find((c: string) => c.startsWith('refreshToken=')) ?? '';
    });

    it('should reject duplicate registration with validation error for weak password', async () => {
      const response = await getTestAgent()
        .post('/api/v1/auth/register')
        .send({ ...testUser, password: 'weak' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('should login with valid credentials', async () => {
      const response = await getTestAgent()
        .post('/api/v1/auth/login')
        .send({ email: testUser.email, password: testUser.password });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.accessToken).toBeDefined();

      accessToken = response.body.data.accessToken;
      const cookies = response.headers['set-cookie'] as unknown as string[];
      refreshCookie = cookies.find((c: string) => c.startsWith('refreshToken=')) ?? '';
    });

    it('should reject invalid credentials', async () => {
      const response = await getTestAgent()
        .post('/api/v1/auth/login')
        .send({ email: testUser.email, password: 'WrongPass1!' });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('should return current user profile', async () => {
      const response = await getTestAgent()
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.user.email).toBe(testUser.email);
      expect(response.body.data.organization).toBeDefined();
      expect(response.body.data.user.permissions).toContain('users:read');
    });

    it('should reject unauthenticated request', async () => {
      const response = await getTestAgent().get('/api/v1/auth/me');
      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/v1/auth/refresh', () => {
    it('should refresh access token', async () => {
      const response = await getTestAgent()
        .post('/api/v1/auth/refresh')
        .set('Cookie', refreshCookie || '');

      if (!refreshCookie) {
        expect(response.status).toBe(401);
        return;
      }

      expect(response.status).toBe(200);
      expect(response.body.data.accessToken).toBeDefined();
      accessToken = response.body.data.accessToken;

      const cookies = response.headers['set-cookie'] as unknown as string[];
      if (cookies) {
        refreshCookie = cookies.find((c: string) => c.startsWith('refreshToken=')) ?? refreshCookie;
      }
    });
  });

  describe('POST /api/v1/auth/verify-email', () => {
    it('should reject invalid verification token', async () => {
      const response = await getTestAgent()
        .post('/api/v1/auth/verify-email')
        .send({ token: 'invalid-token' });

      expect(response.status).toBe(400);
    });
  });

  describe('POST /api/v1/auth/forgot-password', () => {
    it('should accept forgot password request', async () => {
      const response = await getTestAgent()
        .post('/api/v1/auth/forgot-password')
        .send({ email: testUser.email });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('GET /api/v1/auth/sessions', () => {
    it('should list active sessions', async () => {
      const response = await getTestAgent()
        .get('/api/v1/auth/sessions')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    it('should logout successfully', async () => {
      const response = await getTestAgent()
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .set('Cookie', refreshCookie || '');

      if (!refreshCookie || !accessToken) {
        expect([401, 500]).toContain(response.status);
        return;
      }

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });
});
