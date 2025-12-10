import { Sequelize } from 'sequelize';
import { envConfig } from './env.validation';
import logger from '../utils/logger';

export const sequelize = new Sequelize({
  host: envConfig.db.host,
  port: envConfig.db.port,
  database: envConfig.db.name,
  username: envConfig.db.user,
  password: envConfig.db.password,
  dialect: 'postgres',
  logging: envConfig.nodeEnv === 'development' ? (msg: string) => logger.debug(msg) : false,
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
});

export const connectDB = async () => {
  try {
    await sequelize.authenticate();
    logger.info(`Database connected successfully (${envConfig.nodeEnv})`);
    await sequelize.sync({ alter: envConfig.nodeEnv === 'development' });
    logger.info('Database synchronized');
  } catch (error) {
    logger.error('Unable to connect to database:', error);
    process.exit(1);
  }
};

