const dotenv = require('dotenv');

dotenv.config();

const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'campuscare_db',
  },
  jwt: {
    secret: process.env.JWT_SECRET || '',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
    cookieName: 'campuscare_token',
  },
};

function validateRequiredEnv() {
  if (!config.jwt.secret) {
    throw new Error(
      'JWT_SECRET environment variable is required. Copy backend/.env.example to backend/.env and set a secure JWT_SECRET.'
    );
  }
}

module.exports = {
  config,
  validateRequiredEnv,
};
