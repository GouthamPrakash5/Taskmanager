import { getTestAgent } from '../helpers/testApp';

const adminUser = {
  organizationName: `RBAC Corp ${Date.now()}`,
  firstName: 'Admin',
  lastName: 'User',
  email: `admin.rbac.${Date.now()}@test.com`,
  password: 'SecurePass1!',
};

describe('RBAC API Integration', () => {
  let accessToken: string;
  let customRoleId: string;

  beforeAll(async () => {
    const registerRes = await getTestAgent()
      .post('/api/v1/auth/register')
      .send(adminUser);

    accessToken = registerRes.body.data.accessToken;
  });

  describe('GET /api/v1/permissions', () => {
    it('should list permission catalog', async () => {
      const response = await getTestAgent()
        .get('/api/v1/permissions')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.total).toBeGreaterThan(50);
      expect(Array.isArray(response.body.data.permissions)).toBe(true);
    });

    it('should reject unauthenticated access', async () => {
      const response = await getTestAgent().get('/api/v1/permissions');
      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/v1/roles', () => {
    it('should list all 8 system roles for organization', async () => {
      const response = await getTestAgent()
        .get('/api/v1/roles')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBe(8);
      expect(response.body.meta.total).toBe(8);

      const slugs = response.body.data.map((r: { slug: string }) => r.slug);
      expect(slugs).toContain('admin');
      expect(slugs).toContain('hr');
      expect(slugs).toContain('client');
    });
  });

  describe('POST /api/v1/roles', () => {
    it('should create a custom role', async () => {
      const response = await getTestAgent()
        .post('/api/v1/roles')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Project Viewer',
          slug: 'project_viewer',
          description: 'Read-only project access',
          permissions: ['projects:read:assigned', 'tasks:read:assigned', 'notifications:read'],
        });

      expect(response.status).toBe(201);
      expect(response.body.data.slug).toBe('project_viewer');
      expect(response.body.data.isSystem).toBe(false);
      customRoleId = response.body.data.id;
    });

    it('should reject invalid permissions', async () => {
      const response = await getTestAgent()
        .post('/api/v1/roles')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Bad Role',
          permissions: ['not:a:real:permission'],
        });

      expect(response.status).toBe(400);
    });
  });

  describe('PUT /api/v1/roles/:id', () => {
    it('should update custom role permissions', async () => {
      const response = await getTestAgent()
        .put(`/api/v1/roles/${customRoleId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          permissions: [
            'projects:read:assigned',
            'tasks:read:assigned',
            'tasks:comment',
            'notifications:read',
          ],
        });

      expect(response.status).toBe(200);
      expect(response.body.data.permissions).toContain('tasks:comment');
    });

    it('should prevent stripping admin permissions', async () => {
      const rolesRes = await getTestAgent()
        .get('/api/v1/roles')
        .set('Authorization', `Bearer ${accessToken}`);

      const adminRole = rolesRes.body.data.find((r: { slug: string }) => r.slug === 'admin');

      const response = await getTestAgent()
        .put(`/api/v1/roles/${adminRole.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ permissions: ['users:read'] });

      expect(response.status).toBe(403);
    });
  });

  describe('DELETE /api/v1/roles/:id', () => {
    it('should not delete system roles', async () => {
      const rolesRes = await getTestAgent()
        .get('/api/v1/roles')
        .set('Authorization', `Bearer ${accessToken}`);

      const hrRole = rolesRes.body.data.find((r: { slug: string }) => r.slug === 'hr');

      const response = await getTestAgent()
        .delete(`/api/v1/roles/${hrRole.id}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(403);
    });

    it('should delete custom role', async () => {
      const response = await getTestAgent()
        .delete(`/api/v1/roles/${customRoleId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(204);
    });
  });
});
