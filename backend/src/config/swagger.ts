import { config, apiPrefix } from '@config/index';

export const swaggerConfig = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: config.APP_NAME,
      version: '1.0.0',
      description: 'Enterprise Task Manager & Workforce Platform API',
    },
    servers: [
      {
        url: `http://localhost:${config.PORT}${apiPrefix}`,
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/modules/**/presentation/swagger/*.ts', './src/modules/**/presentation/routes/*.ts'],
};
