import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

if (process.platform !== 'win32') {
  throw new Error('Paket desktop saat ini ditujukan untuk Windows.');
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const resources = path.join(root, 'src-tauri', 'resources');
const app = path.join(resources, 'app');
const npmCli = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
if (path.relative(root, app).startsWith('..') || app !== path.join(root, 'src-tauri', 'resources', 'app')) {
  throw new Error('Lokasi staging desktop tidak valid.');
}

execFileSync(process.execPath, [npmCli, 'run', 'build'], { cwd: root, stdio: 'inherit' });
fs.rmSync(app, { recursive: true, force: true });
fs.mkdirSync(app, { recursive: true });

for (const name of ['dist', 'server', 'shared']) {
  fs.cpSync(path.join(root, name), path.join(app, name), { recursive: true });
}
fs.mkdirSync(path.join(app, 'scripts'), { recursive: true });
fs.copyFileSync(path.join(root, 'scripts', 'sync-heroes.js'), path.join(app, 'scripts', 'sync-heroes.js'));
fs.mkdirSync(path.join(app, 'public'), { recursive: true });
fs.cpSync(path.join(root, 'public', 'brand'), path.join(app, 'public', 'brand'), { recursive: true });
for (const name of ['package.json', 'package-lock.json']) {
  fs.copyFileSync(path.join(root, name), path.join(app, name));
}

const trackedData = execFileSync('git', ['ls-files', '-z', 'data/heroes.json', 'data/heroes'], {
  cwd: root,
  encoding: 'utf8'
}).split('\0').filter(Boolean);
for (const relative of trackedData) {
  const source = path.join(root, relative);
  const target = path.join(app, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
}

execFileSync(process.execPath, [npmCli, 'ci', '--omit=dev', '--no-audit', '--no-fund'], {
  cwd: app,
  stdio: 'inherit'
});
fs.copyFileSync(process.execPath, path.join(resources, 'node.exe'));
console.log(`Paket server siap: ${app}`);
