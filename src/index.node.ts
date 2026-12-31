import { readFile } from 'node:fs/promises';
import { Fontisan } from './api.js';
import { compileVerified } from './load.js';

export { Fontisan } from './api.js';
export type { AuditOptions, ConvertTarget, ReadOptions } from './api.js';
export { EngineTrapError, FontisanError, UnsupportedError } from './engine.js';
export type { ErrorCause } from './engine.js';
export { ENGINE_REV, WASM_SHA256 } from './integrity.js';
export { IntegrityError } from './load.js';

export interface LoadOptions {
  /** Override the artifact location (still checksum-verified). Defaults to the vendored file. */
  wasmPath?: string | URL;
}

/** Load the vendored wasm, verify its sha256, and return the engine. Writes nothing to disk. */
export async function load(options: LoadOptions = {}): Promise<Fontisan> {
  const path = options.wasmPath ?? new URL('../vendor/fontisan.wasm', import.meta.url);
  return compileVerified(await readFile(path));
}
