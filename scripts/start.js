#!/usr/bin/env node
/**
 * One-command start for TaskFlow:
 *   1. Creates `.env` from `.env.example` if it does not exist.
 *   2. Builds and starts Postgres, backend and frontend in the foreground
 *      with Docker Compose so Ctrl+C stops all services.
 *   3. Prints URLs once the API and frontend app respond.
 */
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(rootDir);

const envPath = path.join(rootDir, '.env');
const exampleEnvPath = path.join(rootDir, '.env.example');

if (!existsSync(envPath)) {
  copyFileSync(exampleEnvPath, envPath);
  console.log('Created .env from .env.example (local development defaults).');
}

function readConfigValue(name, fallback) {
  if (process.env[name]) {
    return process.env[name];
  }
  if (!existsSync(envPath)) {
    return fallback;
  }
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex === -1) continue;
    const key = trimmed.slice(0, separatorIndex).trim();
    if (key === name) {
      return trimmed.slice(separatorIndex + 1).trim().replace(/^["']|["']$/g, '') || fallback;
    }
  }
  return fallback;
}

const frontendPort = readConfigValue('FRONTEND_PORT', '3000');
const apiPort = readConfigValue('PORT', '4000');
const adminEmail = readConfigValue('ADMIN_EMAIL', 'admin@taskflow.local');

console.log('Building and starting TaskFlow services (postgres, rabbitmq, mailpit, backend, worker, frontend)...');
console.log('Press Ctrl+C to stop all services (keeps the database volume).\n');

const compose = spawn('docker', ['compose', 'up', '--build'], { stdio: 'inherit' });

const abortController = new AbortController();
let shuttingDown = false;

function stopPolling() {
  if (!abortController.signal.aborted) {
    abortController.abort();
  }
}

function waitForShutdownSignal(ms) {
  return new Promise((resolve) => {
    if (abortController.signal.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(() => {
      abortController.signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    abortController.signal.addEventListener('abort', onAbort, { once: true });
  });
}

// On Ctrl+C, the terminal delivers SIGINT to the whole foreground process group,
// so docker compose handles graceful shutdown itself. Avoid sending a second
// SIGINT (which forces an immediate kill) and wait for compose to exit.
process.on('SIGINT', () => {
  shuttingDown = true;
  stopPolling();
});

process.on('SIGTERM', () => {
  shuttingDown = true;
  stopPolling();
  if (compose.exitCode === null && !compose.killed) {
    compose.kill('SIGTERM');
  }
});

compose.on('error', (error) => {
  stopPolling();
  console.error(`\nCould not run Docker: ${error.message}`);
  console.error('Make sure Docker is installed and running, then run `npm start` again.');
  process.exit(1);
});

compose.on('close', (code, signal) => {
  stopPolling();
  if (shuttingDown || signal === 'SIGINT' || signal === 'SIGTERM') {
    process.exit(0);
  }
  if (code !== 0) {
    console.error('\n`docker compose up` failed. Fix the error above and run `npm start` again.');
    process.exit(code ?? 1);
  }
  process.exit(0);
});

const apiHealthUrl = `http://localhost:${apiPort}/health`;
const appUrl = `http://localhost:${frontendPort}/`;

async function announceWhenReady() {
  while (!abortController.signal.aborted) {
    try {
      const requestSignal = AbortSignal.any([
        abortController.signal,
        AbortSignal.timeout(1000),
      ]);
      const [apiResponse, appResponse] = await Promise.all([
        fetch(apiHealthUrl, { signal: requestSignal }),
        fetch(appUrl, { signal: requestSignal }),
      ]);
      if (apiResponse.ok && appResponse.ok && !abortController.signal.aborted) {
        console.log(
          [
            '',
            'TaskFlow is ready:',
            `  App:          http://localhost:${frontendPort}`,
            `  API:          http://localhost:${apiPort}/api/v1`,
            `  Swagger UI:   http://localhost:${apiPort}/docs`,
            `  Mail catcher: http://localhost:${readConfigValue('MAILPIT_UI_PORT', '8025')}`,
            `  RabbitMQ UI:  http://localhost:${readConfigValue('RABBITMQ_MANAGEMENT_PORT', '15672')}`,
            `  Seeded admin: ${adminEmail} (password is ADMIN_PASSWORD in .env)`,
            '',
            'Press Ctrl+C to stop all services (keeps the database volume).',
            '',
          ].join('\n'),
        );
        return;
      }
    } catch {
      // Services are still building or starting; keep polling quietly.
    }
    await waitForShutdownSignal(1500);
  }
}

announceWhenReady();
