import swaggerJsdoc from 'swagger-jsdoc';
import { envConfig } from './env.validation';
import { Language } from '../enums';
const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Node.js Auth API',
      version: '1.0.0',
      description: 'Authentication API with JWT tokens',
    },
    servers: [
      {
        url: `http://localhost:${envConfig.port}`,
        description: `${envConfig.nodeEnv} server`,
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token obtained from login endpoint',
        },
        apiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'api-key',
          description: 'API Key for authentication',
        },
      },
      parameters: {
        langHeader: {
          name: 'lang',
          in: 'header',
          description: 'Language preference (en or ar)',
          required: false,
          schema: {
            type: 'string',
            enum: Object.values(Language),
            default: Language.EN,
          },
        },
      },
    },
  },
  apis: ['./src/routes/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);