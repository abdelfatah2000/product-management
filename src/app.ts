import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { handle } from 'i18next-http-middleware';
import { envConfig } from './config/env.validation';
import { connectDB } from './config/db';
import { swaggerSpec } from './config/swagger';
import i18next from './config/i18n';
import authRoutes from './routes/auth.route';
import userRoutes from './routes/user.route';
import productRoutes from './routes/product.route';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { validateApiKey } from './middleware/apiKey';
import { rateLimiter } from './middleware/rateLimiter';
import logger from './utils/logger';
import { requestLogger } from './middleware/requestLogger';

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(requestLogger);

app.use(handle(i18next));

app.use('/api', rateLimiter);

const swaggerOptions = {
  customCss: `
    .swagger-ui .topbar { display: none }
    .swagger-ui .info { margin: 20px 0; }
  `,
  customSiteTitle: 'Product API Documentation',
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    filter: true,
    showExtensions: true,
    showCommonExtensions: true,
  },
};

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, swaggerOptions));

app.use('/api', validateApiKey);

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);

app.use(notFoundHandler);


app.use(errorHandler);

const start = async () => {
  try {
    await connectDB();
    app.listen(envConfig.port, () => {
      logger.info(`Server running on port ${envConfig.port} (${envConfig.nodeEnv})`);
      logger.info(`Swagger docs: http://localhost:${envConfig.port}/api-docs`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

start();