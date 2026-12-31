// Shared wasm loading for both entry points: verify the artifact's sha256 against
// the checksum compiled into the package, then compile the engine. The verification
// uses WebCrypto (crypto.subtle), which Node >= 22 and browsers both provide.
import { Engine } from './engine.js';
import { Fontisan } from './api.js';
import { WASM_SHA256 } from './integrity.js';

/** The vendored wasm artifact does not match the checksum compiled into this package. */
export class IntegrityError extends Error {
  constructor(readonly expected: string, readonly actual: string) {
    super(`fontisan.wasm sha256 ${actual} != expected ${expected}; refusing to load a tampered or stale artifact`);
    this.name = 'IntegrityError';
  }
}

/** Lowercase hex SHA-256 of a byte buffer. */
export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('fontisan-ts: SHA-256 verification needs WebCrypto (crypto.subtle); serve the page from localhost or HTTPS');
  }
  const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const digest = await subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Verify the artifact checksum and compile it into an engine. */
export async function compileVerified(bytes: Uint8Array): Promise<Fontisan> {
  const actual = await sha256Hex(bytes);
  if (actual !== WASM_SHA256) throw new IntegrityError(WASM_SHA256, actual);
  return new Fontisan(new Engine(await WebAssembly.compile(bytes)));
}
