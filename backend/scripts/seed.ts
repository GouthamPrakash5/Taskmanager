import dotenv from 'dotenv';
import { connectDatabase, disconnectDatabase } from '../src/infrastructure/database/connection';
import { permissionService } from '../src/modules/rbac/application/services/permission.service';
import { logger } from '../src/infrastructure/logger/winston.logger';

dotenv.config();

async function seed(): Promise<void> {
  try {
    await connectDatabase();
    const count = await permissionService.seedCatalog();
    logger.info(`Seed complete: ${count} permissions in catalog`);
  } catch (error) {
    logger.error('Seed failed', { error: (error as Error).message });
    process.exit(1);
  } finally {
    await disconnectDatabase();
  }
}

seed();
