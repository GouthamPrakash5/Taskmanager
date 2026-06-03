import { getTestAgent } from '../helpers/testApp';
import { isRedisConnected } from '../../src/infrastructure/redis/client';

describe('Health API Integration', () => {
  describe('GET /health', () => {
    it('should return 200 with health status', async () => {
      const response = await getTestAgent().get('/health');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('ok');
      expect(response.body.data).toHaveProperty('uptime');
      expect(response.body.data).toHaveProperty('timestamp');
    });

    it('should include X-Request-Id header', async () => {
      const response = await getTestAgent().get('/health');
      expect(response.headers['x-request-id']).toBeDefined();
    });
  });

  describe('GET /ready', () => {
    it('should return readiness status based on dependencies', async () => {
      const response = await getTestAgent().get('/ready');

      const redisReady = isRedisConnected();
      const expectedStatus = redisReady ? 200 : 503;

      expect(response.status).toBe(expectedStatus);
      expect(response.body.data).toHaveProperty('checks');
      expect(response.body.data.checks.mongodb).toBe('connected');
    });
  });

  describe('GET /api/v1', () => {
    it('should require authentication for API routes', async () => {
      const response = await getTestAgent().get('/api/v1/roles');

      expect(response.status).toBe(401);
    });
  });

  describe('404 handling', () => {
    it('should return 404 for unknown routes', async () => {
      const response = await getTestAgent().get('/unknown-route');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });
  });
});
