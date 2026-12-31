#!/usr/bin/env node
// Verify that @fontist/fontisan re-exports the fontisan package and loads the
// vendored wasm through the alias entry. Uses a temporary node_modules that
// links the repo root as `fontisan` and alias/fontisan as `@fontist/fontisan`,
// so it needs no registry access.
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const alias = join(root, 'alias', 'fontisan');
const work = mkdtempSync(join(tmpdir(), 'fontisan-alias-'));

try {
  const aliasInstall = join(work, 'node_modules', '@fontist', 'fontisan');
  mkdirSync(aliasInstall, { recursive: true });
  for (const file of readdirSync(alias)) copyFileSync(join(alias, file), join(aliasInstall, file));
  symlinkSync(root, join(work, 'node_modules', 'fontisan'), 'dir');
  writeFileSync(join(work, 'package.json'), '{"type":"module"}\n');

  const script = `
    import * as face from '@fontist/fontisan';
    const required = ['load', 'Fontisan', 'FontisanError', 'UnsupportedError',
      'EngineTrapError', 'IntegrityError', 'ENGINE_REV', 'WASM_SHA256'];
    for (const name of required) {
      if (!(name in face)) throw new Error('missing export: ' + name);
    }
    const f = await face.load();
    if (f.abiVersion !== 3) throw new Error('unexpected ABI ' + f.abiVersion);
    let threw = false;
    try { f.scan(); } catch (err) { threw = err instanceof face.UnsupportedError; }
    if (!threw) throw new Error('scan() did not throw UnsupportedError');
    console.log('alias ok: abi=' + f.abiVersion + ' engine=' + face.ENGINE_REV);
  `;
  execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: work,
    stdio: 'inherit',
  });
} finally {
  rmSync(work, { recursive: true, force: true });
}
