// @ts-check
'use strict';
const { loadConfig } = require('./config');
const { createApp } = require('./app');
const { devAuth } = require('./http/auth');
const { closePool, pool } = require('./services/transactions');

const config = loadConfig();
const app = createApp({ db: pool, authenticate: devAuth(pool, config.devUserEmail) });

const server = app.listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}/api (dev sign-in as ${config.devUserEmail})`);
});

// Finish in-flight requests and close database connections on Ctrl+C or a deploy.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  });
}
