import { Router } from 'express';
import { healthController } from '../controllers/health.controller';

const healthRoutes = Router();

healthRoutes.get('/health', (req, res) => healthController.health(req, res));
healthRoutes.get('/ready', (req, res) => healthController.ready(req, res));

export default healthRoutes;
