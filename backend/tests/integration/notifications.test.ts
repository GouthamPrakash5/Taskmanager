import { getTestAgent } from '../helpers/testApp';
import { notificationService } from '../../src/modules/notifications/application/services/notification.service';
import { NotificationChannel } from '../../src/shared/constants/enums';

describe('Notifications API Integration', () => {
  let accessToken: string;
  let organizationId: string;
  let userId: string;
  let notificationId: string;

  beforeAll(async () => {
    const reg = await getTestAgent().post('/api/v1/auth/register').send({
      organizationName: `Notify ${Date.now()}`,
      firstName: 'Notify',
      lastName: 'User',
      email: `notify.${Date.now()}@test.com`,
      password: 'SecurePass1!',
    });
    accessToken = reg.body.data.accessToken;
    organizationId = reg.body.data.user.organizationId;
    userId = reg.body.data.user.id;

    const n = await notificationService.create({
      organizationId,
      userId,
      type: 'task_assigned',
      title: 'New task assigned',
      message: 'You have been assigned to PROJ-001',
      data: { taskId: 'abc123' },
      channels: [NotificationChannel.IN_APP],
    });
    notificationId = n._id.toString();
  });

  it('should list notifications', async () => {
    const res = await getTestAgent()
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
  });

  it('should return unread count', async () => {
    const res = await getTestAgent()
      .get('/api/v1/notifications/unread-count')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.count).toBe(1);
  });

  it('should mark notification as read', async () => {
    const res = await getTestAgent()
      .patch(`/api/v1/notifications/${notificationId}/read`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.isRead).toBe(true);
  });

  it('should update preferences', async () => {
    const res = await getTestAgent()
      .put('/api/v1/notifications/preferences')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ email: false, inApp: true });

    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe(false);
  });
});
