import { Fontisan } from './api.js';
import { FontisanError } from './engine.js';
import { compileVerified } from './load.js';

export { Fontisan } from './api.js';
export type { AuditOptions, ConvertTarget, ReadOptions } from './api.js';
export { EngineTrapError, FontisanError, UnsupportedError } from './engine.js';
export type { ErrorCause } from './engine.js';
export { ENGINE_REV, WASM_SHA256 } from './integrity.js';
export { IntegrityError } from './load.js';

export interface LoadOptions {
  /** Override the artifact URL (still checksum-verified). Defaults to the vendored file. */
  wasmUrl?: string | URL;
}

/** Fetch the vendored wasm, verify its sha256 via WebCrypto, and return the engine. Writes nothing. */
export async function load(options: LoadOptions = {}): Promise<Fontisan> {
  const url = options.wasmUrl ?? new URL('../vendor/fontisan.wasm', import.meta.url);
  const response = await fetch(url);
  if (!response.ok) {
    throw new FontisanError(`fetching fontisan.wasm failed: HTTP ${response.status}`, 0, 0);
  }
  return compileVerified(new Uint8Array(await response.arrayBuffer()));
}
