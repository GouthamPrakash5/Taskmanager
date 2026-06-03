import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { tokenService } from '@modules/auth/application/services/token.service';
import { logger } from '@infrastructure/logger/winston.logger';
import { config } from '@config/index';

export interface SocketUserData {
  userId: string;
  organizationId: string;
  email: string;
  roleSlug: string;
}

let io: Server | null = null;

export function initSocketServer(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: { origin: config.CORS_ORIGINS, credentials: true },
    path: '/socket.io',
  });

  io.use(async (socket, next) => {
    try {
      const token = (socket.handshake.auth?.token as string) || (socket.handshake.headers.authorization as string)?.replace('Bearer ', '');
      if (!token) return next(new Error('AUTH_FAILED'));

      const payload = tokenService.verifyAccessToken(token);
      socket.data = {
        userId: payload.sub,
        organizationId: payload.organizationId,
        email: payload.email,
        roleSlug: payload.roleSlug,
      } satisfies SocketUserData;

      next();
    } catch {
      next(new Error('AUTH_FAILED'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const data = socket.data as SocketUserData;
    const orgRoom = `org:${data.organizationId}`;
    const userRoom = `user:${data.userId}`;

    socket.join(orgRoom);
    socket.join(userRoom);

    socket.emit('connection:authenticated', { userId: data.userId, organizationId: data.organizationId });
    socket.to(orgRoom).emit('presence:online', { userId: data.userId });

    socket.on('chat:join', ({ roomId }: { roomId: string }) => {
      socket.join(`room:${roomId}`);
    });

    socket.on('chat:leave', ({ roomId }: { roomId: string }) => {
      socket.leave(`room:${roomId}`);
    });

    socket.on('presence:heartbeat', ({ status }: { status: 'online' | 'away' }) => {
      socket.to(orgRoom).emit('presence:update', { userId: data.userId, status });
    });

    socket.on('disconnect', () => {
      socket.to(orgRoom).emit('presence:offline', { userId: data.userId });
    });
  });

  logger.info('Socket.IO server initialized');
  return io;
}

export function getSocketServer(): Server | null {
  return io;
}

export function emitToRoom(roomId: string, event: string, payload: unknown): void {
  io?.to(`room:${roomId}`).emit(event, payload);
}

export function emitToUser(userId: string, event: string, payload: unknown): void {
  io?.to(`user:${userId}`).emit(event, payload);
}
