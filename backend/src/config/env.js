// Single place where environment variables are read and validated.
// Every other file imports values from here instead of using process.env directly.
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

function required(name) {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name} (see backend/.env.example)`);
  }
  return value;
}

function int(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number.parseInt(raw, 10);
  if (Number.isNaN(value)) throw new Error(`Environment variable ${name} must be a number`);
  return value;
}

const nodeEnv = process.env.NODE_ENV || 'development';

const env = {
  nodeEnv,
  isTest: nodeEnv === 'test',
  port: int('PORT', 4000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',

  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: int('DB_PORT', 3307),
    name: process.env.DB_NAME || 'aisec_dev',
    testName: process.env.DB_NAME_TEST || 'aisec_test',
    user: required('DB_USER'),
    password: required('DB_PASSWORD'),
  },

  jwt: {
    secret: required('JWT_SECRET'),
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  },
  bcryptRounds: int('BCRYPT_ROUNDS', 10),

  upload: {
    maxBytes: int('UPLOAD_MAX_MB', 20) * 1024 * 1024,
    zipMaxEntries: int('ZIP_MAX_ENTRIES', 5000),
    zipMaxUncompressedBytes: int('ZIP_MAX_UNCOMPRESSED_MB', 100) * 1024 * 1024,
  },

  storage: {
    // uploaded zips and temporary extracted source (both deleted after each scan)
    uploadsDir: path.resolve(__dirname, '../../storage/uploads'),
    workspacesDir: path.resolve(__dirname, '../../storage/workspaces'),
  },

  scan: {
    rulesDir: path.resolve(__dirname, '../../../scanners/semgrep-rules'),
    timeoutMs: int('SCAN_TIMEOUT_SEC', 120) * 1000,
    maxFindings: 2000,
    maxConcurrent: int('SCAN_MAX_CONCURRENT', 2),
    enabledTools: (process.env.SCANNERS_ENABLED || 'semgrep,gitleaks,bandit')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean),
    images: {
      semgrep: process.env.SEMGREP_IMAGE || 'returntocorp/semgrep:latest',
      gitleaks: process.env.GITLEAKS_IMAGE || 'ghcr.io/gitleaks/gitleaks:v8.21.2',
      bandit: process.env.BANDIT_IMAGE || 'aisec-bandit:latest',
    },
  },
};

module.exports = env;
