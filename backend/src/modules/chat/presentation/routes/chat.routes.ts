import { Router } from 'express';
import { chatController } from '../controllers/chat.controller';
import { authenticate, requirePermission } from '@shared/middleware/auth.middleware';
import { validate, validateMultiple } from '@shared/middleware/validate.middleware';
import {
  directRoomSchema,
  sendMessageSchema,
  roomIdParamSchema,
  messageIdParamSchema,
  teamRoomParamSchema,
  projectRoomParamSchema,
  ticketRoomParamSchema,
} from '../../application/validators/chat.validators';
import { Permissions } from '@shared/constants/permissions';

const chatRoutes = Router();

chatRoutes.use(authenticate);

chatRoutes.get('/rooms', requirePermission(Permissions.CHAT_DIRECT), (req, res, next) => {
  chatController.listRooms(req, res).catch(next);
});

chatRoutes.get('/search', requirePermission(Permissions.CHAT_DIRECT), (req, res, next) => {
  chatController.search(req, res).catch(next);
});

chatRoutes.post('/upload', requirePermission(Permissions.CHAT_DIRECT), (req, res, next) => {
  chatController.uploadUrl(req, res).catch(next);
});

chatRoutes.post('/rooms/direct', requirePermission(Permissions.CHAT_DIRECT), validate(directRoomSchema), (req, res, next) => {
  chatController.createDirect(req, res).catch(next);
});

chatRoutes.post('/rooms/team/:teamId', requirePermission(Permissions.CHAT_TEAM), validate(teamRoomParamSchema, 'params'), (req, res, next) => {
  chatController.getTeamRoom(req, res).catch(next);
});

chatRoutes.post(
  '/rooms/project/:projectId',
  requirePermission(Permissions.CHAT_PROJECT),
  validate(projectRoomParamSchema, 'params'),
  (req, res, next) => {
    chatController.getProjectRoom(req, res).catch(next);
  },
);

chatRoutes.post(
  '/rooms/ticket/:ticketId',
  requirePermission(Permissions.CHAT_TICKET),
  validate(ticketRoomParamSchema, 'params'),
  (req, res, next) => {
    chatController.getTicketRoom(req, res).catch(next);
  },
);

chatRoutes.get('/rooms/:id', requirePermission(Permissions.CHAT_DIRECT), validate(roomIdParamSchema, 'params'), (req, res, next) => {
  chatController.getRoom(req, res).catch(next);
});

chatRoutes.get('/rooms/:id/messages', requirePermission(Permissions.CHAT_DIRECT), validate(roomIdParamSchema, 'params'), (req, res, next) => {
  chatController.listMessages(req, res).catch(next);
});

chatRoutes.post(
  '/rooms/:id/messages',
  requirePermission(Permissions.CHAT_DIRECT),
  validateMultiple({ params: roomIdParamSchema, body: sendMessageSchema }),
  (req, res, next) => {
    chatController.sendMessage(req, res).catch(next);
  },
);

chatRoutes.patch('/messages/:id/read', requirePermission(Permissions.CHAT_DIRECT), validate(messageIdParamSchema, 'params'), (req, res, next) => {
  chatController.markRead(req, res).catch(next);
});

export default chatRoutes;
