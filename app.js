/* eslint-disable global-require */
/* eslint-disable import/no-dynamic-require */
if (!process.env.__ALREADY_BOOTSTRAPPED_ENVS) require('dotenv').config();

const fs = require('fs');
const { createServer } = require('@app-core/server');
const { createConnection } = require('@app-core/mongoose');
const { appLogger } = require('@app-core/logger');
const mongoose = require('mongoose');

const canLogEndpointInformation = process.env.CAN_LOG_ENDPOINT_INFORMATION;

async function connectToDatabase() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    appLogger.error({ uri: null }, 'mongodb: MONGODB_URI is not set — database connection skipped');
    return;
  }

  try {
    await createConnection({ uri });
    appLogger.info({ uri: uri.replace(/\/\/.*@/, '//<credentials>@') }, 'mongodb: connected');
  } catch (err) {
    appLogger.error({ error: err.message }, 'mongodb: connection failed');
    process.exit(1);
  }
}

function attachMongooseConnectionListeners() {
  const { connection } = mongoose;

  connection.on('disconnected', () => {
    appLogger.warn({}, 'mongodb: disconnected');
  });

  connection.on('reconnected', () => {
    appLogger.info({}, 'mongodb: reconnected');
  });

  connection.on('error', (err) => {
    appLogger.error({ error: err.message }, 'mongodb: connection error');
  });
}

function setupEndpointHandlers(server, basePath, options = {}) {
  const dirs = fs.readdirSync(basePath);

  dirs.forEach((file) => {
    const handler = require(`${basePath}${file}`);

    if (options.pathPrefix) {
      handler.path = `${options.pathPrefix}${handler.path}`;
    }

    server.addHandler(handler);
  });
}

function logEndpointMetaData(endpointConfigs) {
  const endpointData = [];
  const storageDirName = './endpoint-data';

  endpointConfigs.forEach((endpointConfig) => {
    const { path: basePath, options } = endpointConfig;
    const dirs = fs.readdirSync(basePath);

    dirs.forEach((file) => {
      const handler = require(`${basePath}${file}`);
      const entry = { method: handler.method, endpoint: handler.path };
      entry.name = file.replaceAll('-', ' ').replace('.js', '');

      if (options?.pathPrefix) {
        entry.endpoint = `${options.pathPrefix}${entry.endpoint}`;
      }

      endpointData.push(entry);
    });
  });

  if (!fs.existsSync(storageDirName)) {
    fs.mkdirSync(storageDirName);
  }

  fs.writeFileSync(`${storageDirName}/endpoints.json`, JSON.stringify(endpointData, null, 2), {
    encoding: 'utf-8',
  });
}

async function start() {
  appLogger.info({ env: process.env.NODE_ENV || 'development' }, 'app: starting');

  await connectToDatabase();
  attachMongooseConnectionListeners();

  const server = createServer({
    port: process.env.PORT,
    JSONLimit: '150mb',
    enableCors: true,
  });

  const ENDPOINT_CONFIGS = [
    {
      path: './endpoints/creator-card/',
    },
  ];

  if (canLogEndpointInformation) {
    logEndpointMetaData(ENDPOINT_CONFIGS);
  }

  ENDPOINT_CONFIGS.forEach((config) => {
    setupEndpointHandlers(server, config.path, config.options);
  });

  server.startServer();
}

start().catch((err) => {
  appLogger.error({ error: err.message, stack: err.stack }, 'app: fatal startup error');
  process.exit(1);
});
