#!/usr/bin/env node
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const viteBin = path.join(ROOT, 'node_modules', '.bin', 'vite');
const cliArgs = process.argv.slice(2);
const hasHostArg = cliArgs.some((arg) => arg === '--host' || arg.startsWith('--host='));
const finalArgs = hasHostArg ? cliArgs : ['--host', '127.0.0.1', ...cliArgs];

const child = spawn(viteBin, finalArgs, {
  cwd: ROOT,
  stdio: 'inherit',
  env: {
    ...process.env,
    VITE_PRIVATE_PREVIEW: '1'
  }
});

child.on('error', (err) => {
  console.error('Không thể khởi chạy Vite cho phiên xem riêng cục bộ:', err.message);
  process.exit(1);
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
