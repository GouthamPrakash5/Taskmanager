import { EventEmitter } from 'events';
import { DomainEvent, DomainEventType } from './domainEvents';
import { logger } from '@infrastructure/logger/winston.logger';

type EventHandler<T = Record<string, unknown>> = (event: DomainEvent<T>) => void | Promise<void>;

class DomainEventBus extends EventEmitter {
  private static instance: DomainEventBus;

  private constructor() {
    super();
    this.setMaxListeners(50);
  }

  static getInstance(): DomainEventBus {
    if (!DomainEventBus.instance) {
      DomainEventBus.instance = new DomainEventBus();
    }
    return DomainEventBus.instance;
  }

  publish<T>(event: DomainEvent<T>): void {
    logger.debug('Domain event published', {
      type: event.type,
      organizationId: event.organizationId,
    });
    this.emit(event.type, event);
    this.emit('*', event);
  }

  subscribe<T>(type: DomainEventType | '*', handler: EventHandler<T>): void {
    this.on(type, async (event: DomainEvent<T>) => {
      try {
        await handler(event);
      } catch (error) {
        logger.error('Domain event handler failed', {
          type: event.type,
          error: (error as Error).message,
        });
      }
    });
  }

  unsubscribe(type: DomainEventType | '*', handler: EventHandler): void {
    this.off(type, handler);
  }
}

export const eventBus = DomainEventBus.getInstance();
