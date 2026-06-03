# Socket.IO Event Architecture

## Connection & Authentication

```mermaid
sequenceDiagram
    participant C as Client
    participant SIO as Socket.IO Server
    participant AUTH as Auth Service
    participant REDIS as Redis Adapter

    C->>SIO: connect({ auth: { token: accessToken } })
    SIO->>AUTH: Verify JWT
    AUTH-->>SIO: userId, organizationId, permissions
    SIO->>SIO: socket.data = { userId, organizationId }
    SIO->>REDIS: Join org room: org:{organizationId}
    SIO->>REDIS: Set presence: presence:{orgId}:{userId} = online
    SIO-->>C: connection:authenticated
    SIO->>REDIS: Broadcast presence:online to org room
```

**Auth Middleware**: JWT verified on handshake; invalid token → disconnect with `error:AUTH_FAILED`.

**Reconnection**: Client re-authenticates with fresh access token; presence restored; rooms rejoined from server-side lookup.

---

## Room Architecture

| Room Pattern | Purpose | Join Condition |
|-------------|---------|----------------|
| `org:{organizationId}` | Org-wide presence, broadcasts | All authenticated users |
| `user:{userId}` | Personal notifications, DMs | Owner only |
| `project:{projectId}` | Project chat, task updates | Project members |
| `team:{teamId}` | Team chat | Team members |
| `ticket:{ticketId}` | Ticket chat | Ticket participants + followers |
| `sprint:{sprintId}` | Sprint board live updates | Project members |
| `room:{chatRoomId}` | Chat message delivery | Chat participants |

```mermaid
flowchart TB
    USER[User Socket]
    USER --> ORG_ROOM[org:orgId]
    USER --> USER_ROOM[user:userId]
    USER --> PROJ_ROOM[project:projectId]
    USER --> TEAM_ROOM[team:teamId]
    USER --> CHAT_ROOM[room:chatRoomId]
```

---

## Event Namespace Structure

Single default namespace `/` with event categories prefixed by domain:

```
auth:*
presence:*
chat:*
notification:*
task:*
ticket:*
sprint:*
workflow:*
```

---

## Client → Server Events

### Connection & Presence

| Event | Payload | Description |
|-------|---------|-------------|
| `presence:heartbeat` | `{ status: 'online' \| 'away' }` | Keep-alive + status update |
| `presence:subscribe` | `{ userIds: string[] }` | Subscribe to specific users' presence |

### Chat Events

| Event | Payload | Description |
|-------|---------|-------------|
| `chat:join` | `{ roomId: string }` | Join chat room socket room |
| `chat:leave` | `{ roomId: string }` | Leave chat room |
| `chat:message:send` | `{ roomId, content, type, attachments?, replyToId? }` | Send message |
| `chat:message:edit` | `{ messageId, content }` | Edit own message |
| `chat:message:delete` | `{ messageId }` | Soft delete message |
| `chat:typing:start` | `{ roomId }` | Typing indicator on |
| `chat:typing:stop` | `{ roomId }` | Typing indicator off |
| `chat:read` | `{ roomId, messageId }` | Mark messages read |
| `chat:search` | `{ roomId, query, limit? }` | Search messages (REST preferred; socket for live) |

### Task / Sprint Events (Live Board)

| Event | Payload | Description |
|-------|---------|-------------|
| `task:subscribe` | `{ projectId }` | Subscribe to project task updates |
| `task:move` | `{ taskId, status, position, sprintId? }` | Kanban drag-drop (validated server-side) |
| `sprint:subscribe` | `{ sprintId }` | Subscribe to sprint updates |

### Ticket Events

| Event | Payload | Description |
|-------|---------|-------------|
| `ticket:subscribe` | `{ ticketId }` | Subscribe to ticket updates |
| `ticket:typing:start` | `{ ticketId }` | Client typing in ticket chat |
| `ticket:typing:stop` | `{ ticketId }` | Stop typing |

---

## Server → Client Events

### Connection

| Event | Payload | Description |
|-------|---------|-------------|
| `connection:authenticated` | `{ userId, organizationId }` | Successful auth |
| `connection:error` | `{ code, message }` | Auth/connection failure |

### Presence

| Event | Payload | Description |
|-------|---------|-------------|
| `presence:online` | `{ userId, lastSeen? }` | User came online |
| `presence:offline` | `{ userId, lastSeen }` | User disconnected |
| `presence:away` | `{ userId }` | User idle/away |
| `presence:batch` | `{ users: [{ userId, status, lastSeen }] }` | Initial presence snapshot |

### Chat

| Event | Payload | Description |
|-------|---------|-------------|
| `chat:message:new` | `{ message: ChatMessage }` | New message in room |
| `chat:message:updated` | `{ message: ChatMessage }` | Message edited |
| `chat:message:deleted` | `{ messageId, roomId }` | Message deleted |
| `chat:typing` | `{ roomId, userId, userName, isTyping }` | Typing indicator |
| `chat:read:receipt` | `{ roomId, userId, messageId, readAt }` | Read receipt |
| `chat:room:updated` | `{ room: ChatRoom }` | Room metadata changed |

### Notifications

| Event | Payload | Description |
|-------|---------|-------------|
| `notification:new` | `{ notification: Notification }` | In-app notification |
| `notification:toast` | `{ title, message, type, data? }` | Ephemeral toast |
| `notification:read` | `{ notificationId }` | Mark confirmed |
| `notification:count` | `{ unreadCount }` | Updated unread badge |

### Tasks

| Event | Payload | Description |
|-------|---------|-------------|
| `task:created` | `{ task }` | New task in project |
| `task:updated` | `{ task, changes }` | Task field changes |
| `task:moved` | `{ taskId, status, position, movedBy }` | Kanban move (broadcast) |
| `task:assigned` | `{ task, assigneeId }` | Assignment change |
| `task:comment:new` | `{ taskId, comment }` | New comment |
| `task:overdue` | `{ taskId, title, dueDate }` | Overdue alert |

### Sprints

| Event | Payload | Description |
|-------|---------|-------------|
| `sprint:started` | `{ sprint }` | Sprint activated |
| `sprint:closed` | `{ sprint, metrics }` | Sprint completed |
| `sprint:burndown:update` | `{ sprintId, dataPoint }` | Burndown data point |

### Tickets

| Event | Payload | Description |
|-------|---------|-------------|
| `ticket:created` | `{ ticket }` | New ticket |
| `ticket:updated` | `{ ticket, changes }` | Status/assignee change |
| `ticket:comment:new` | `{ ticketId, comment }` | New reply |
| `ticket:sla:warning` | `{ ticketId, slaType, dueAt }` | SLA approaching breach |

### Workflow

| Event | Payload | Description |
|-------|---------|-------------|
| `workflow:stage:updated` | `{ projectId, stage }` | Stage status change |
| `workflow:approval:required` | `{ projectId, stageId, approverIds }` | Pending approval |
| `workflow:approved` | `{ projectId, stageId, approverId }` | Stage approved |
| `workflow:rejected` | `{ projectId, stageId, reason }` | Stage rejected |

---

## Redis Pub/Sub Integration

Socket.IO uses `@socket.io/redis-adapter` for horizontal scaling:

```mermaid
flowchart LR
    API1[API Instance 1] --> REDIS[(Redis Pub/Sub)]
    API2[API Instance 2] --> REDIS
    API3[API Instance 3] --> REDIS
    REDIS --> API1
    REDIS --> API2
    REDIS --> API3
```

**Cross-instance emit pattern** (from BullMQ worker):

```typescript
// Worker cannot emit directly — publishes to Redis channel
await redis.publish('socket:emit', JSON.stringify({
  room: `user:${userId}`,
  event: 'notification:new',
  payload: { notification }
}));

// Each API instance subscribes and emits to local sockets
```

---

## Presence Storage (Redis)

```
Key: presence:{organizationId}:{userId}
Value: { status: 'online'|'away'|'offline', socketIds: [], lastSeen: ISO }
TTL: 120 seconds (refreshed by heartbeat every 30s)

Key: presence:org:{organizationId}
Type: SET of online userIds
```

On disconnect: remove socketId; if no socketIds remain → set offline, broadcast `presence:offline`.

---

## Typing Indicators (Redis)

```
Key: typing:{roomId}:{userId}
Value: 1
TTL: 5 seconds (auto-expire)

On chat:typing:start → SET with TTL, broadcast to room:{roomId}
On chat:typing:stop → DEL, broadcast isTyping: false
```

---

## Rate Limiting (Socket Events)

| Event Category | Limit |
|---------------|-------|
| `chat:message:send` | 30/min per user |
| `chat:typing:*` | 60/min per room |
| `task:move` | 120/min per user |
| `presence:heartbeat` | 4/min per user |

Implemented via Redis sliding window counters per `socket.data.userId`.

---

## Error Events

All errors emitted as:

```typescript
socket.emit('error', {
  code: 'CHAT_ROOM_FORBIDDEN' | 'RATE_LIMITED' | 'VALIDATION_ERROR',
  message: string,
  event: string  // originating event name
});
```

---

## Frontend Socket Client Architecture

```typescript
// socketClient.ts
const socket = io(VITE_WS_URL, {
  autoConnect: false,
  auth: { token: getAccessToken() },
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
});

// SocketProvider manages:
// - Connect on auth, disconnect on logout
// - Token refresh → reconnect with new token
// - Event listeners registered per feature hook
// - Zustand store for presence map
```

**React Hook Pattern**:

```typescript
// useChat(roomId)
useEffect(() => {
  socket.emit('chat:join', { roomId });
  socket.on('chat:message:new', handleNewMessage);
  return () => {
    socket.emit('chat:leave', { roomId });
    socket.off('chat:message:new', handleNewMessage);
  };
}, [roomId]);
```

---

## Security Considerations

- All room joins validated server-side against DB membership
- Clients cannot emit to rooms they haven't joined
- Message content sanitized before broadcast
- File attachments: metadata only via socket; upload via REST + S3 pre-signed URL
- Organization isolation: all room IDs scoped; cross-org join impossible
- Audit: chat message sends logged in audit trail (configurable)

---

*Document Version: 1.0*
