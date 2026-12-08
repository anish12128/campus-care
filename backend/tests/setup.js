process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'jest-test-jwt-secret-key-campuscare-2026';
process.env.JWT_EXPIRES_IN = '1h';
