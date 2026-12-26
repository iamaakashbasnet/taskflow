#!/usr/bin/env node
/**
 * One-command start for TaskFlow:
 *   1. Creates `.env` from `.env.example` if it does not exist.
 *   2. Builds and starts Postgres, backend and frontend with Docker Compose.
 *   3. Waits until the API and frontend app respond, then prints URLs.
 */
import { spawnSync } from 'node:child_process';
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

console.log('Building and starting TaskFlow services (postgres, backend, frontend)...');
const compose = spawnSync('docker', ['compose', 'up', '-d', '--build'], { stdio: 'inherit' });

if (compose.error) {
  console.error(`\nCould not run Docker: ${compose.error.message}`);
  console.error('Make sure Docker is installed and running, then run `npm start` again.');
  process.exit(1);
}
if (compose.status !== 0) {
  console.error('\n`docker compose up` failed. Fix the error above and run `npm start` again.');
  process.exit(compose.status ?? 1);
}

const apiHealthUrl = `http://localhost:${apiPort}/health`;
const appUrl = `http://localhost:${frontendPort}/`;
const deadline = Date.now() + 120_000;
let isReady = false;

process.stdout.write('Waiting for TaskFlow to become healthy');
while (Date.now() < deadline) {
  try {
    const [apiResponse, appResponse] = await Promise.all([fetch(apiHealthUrl), fetch(appUrl)]);
    if (apiResponse.ok && appResponse.ok) {
      isReady = true;
      break;
    }
  } catch {
    // Services are still starting; keep polling.
  }
  process.stdout.write('.');
  await new Promise((resolve) => setTimeout(resolve, 1500));
}
console.log();

if (!isReady) {
  console.error(
    `\nTaskFlow did not become healthy at ${apiHealthUrl} and ${appUrl} within 120 seconds.`,
  );
  console.error('Run `npm run logs` (or `docker compose logs`) to inspect the services.');
  process.exit(1);
}

console.log(
  [
    '',
    'TaskFlow is ready:',
    `  App:          http://localhost:${frontendPort}`,
    `  API:          http://localhost:${apiPort}/api/v1`,
    `  Swagger UI:   http://localhost:${apiPort}/docs`,
    `  Seeded admin: ${adminEmail} (password is ADMIN_PASSWORD in .env)`,
    '',
    'Commands:',
    '  npm run logs   follow service logs',
    '  npm run stop   stop all services (keeps the database volume)',
    '',
  ].join('\n'),
);
