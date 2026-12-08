const app = require('./app');
const { config, validateRequiredEnv } = require('./config/env');
const { testConnection, closePool } = require('./config/db');

async function startServer() {
  validateRequiredEnv();

  try {
    await testConnection();
    console.log(`[CampusCare] Connected to MySQL database "${config.db.database}"`);
  } catch (error) {
    console.error(
      `[CampusCare] Warning: Could not verify MySQL connection on startup (${error.message}). Ensure MySQL is running and campuscare_db is initialized.`
    );
  }

  const server = app.listen(config.port, () => {
    console.log(`[CampusCare] Backend server listening on http://localhost:${config.port}`);
  });

  server.on('error', async (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(
        `[CampusCare] Error: Port ${config.port} is already in use. Stop the existing process using port ${config.port} or update PORT in backend/.env.`
      );
    } else {
      console.error(`[CampusCare] Server startup error: ${error.message}`);
    }
    await closePool().catch(() => {});
    process.exit(1);
  });

  const shutdown = async (signal) => {
    console.log(`\n[CampusCare] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
