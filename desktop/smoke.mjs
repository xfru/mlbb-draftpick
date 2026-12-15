import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const app = path.join(root, 'src-tauri', 'resources', 'app');
const node = path.join(root, 'src-tauri', 'resources', 'node.exe');
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'kg2-desktop-smoke-'));
const port = 3057;
const child = spawn(node, ['server/index.js'], {
  cwd: app,
  env: { ...process.env, KG2_DATA_DIR: data, PORT: String(port), HTTPS_PORT: '3457' },
  stdio: 'ignore'
});

async function waitFor(url) {
  for (let attempt = 0; attempt < 60; attempt++) {
    if (child.exitCode !== null) throw new Error(`Server exited: ${child.exitCode}`);
    try {
      const response = await fetch(url);
      if (response.ok) return response;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Server did not respond: ${url}`);
}

try {
  const status = await (await waitFor(`http://127.0.0.1:${port}/api/auth/status`)).json();
  if (typeof status.authenticated !== 'boolean') throw new Error('Invalid auth status');
  const html = await (await waitFor(`http://127.0.0.1:${port}/admin`)).text();
  if (!html.includes('<div id="root"')) throw new Error('Studio HTML missing');
  console.log('Desktop server smoke test passed');
} finally {
  child.kill();
  fs.rmSync(data, { recursive: true, force: true });
}
