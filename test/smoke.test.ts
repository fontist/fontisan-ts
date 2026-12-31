// Browser smoke suite: the browser entry point loads the vendored wasm through
// fetch + WebCrypto checksum verification (the package's browser export condition).
import { expect, test } from 'vitest';
import {
  ENGINE_REV,
  FontisanError,
  IntegrityError,
  UnsupportedError,
  WASM_SHA256,
  load,
} from 'fontisan-ts';

const wasmUrl = () => new URL('../vendor/fontisan.wasm', import.meta.url);
const builtFromUrl = () => new URL('../vendor/BUILT_FROM.json', import.meta.url);
const corpusFontUrl = () =>
  new URL('../.corpus/fontisan/corpus/fonts/source-sans-3-regular-ttf/SourceSans3-Regular.ttf', import.meta.url);

test('loads the vendored wasm through the browser entry', async () => {
  const fontisan = await load();
  expect(fontisan.abiVersion).toBe(3);
});

test('provenance, pin and compiled checksum agree', async () => {
  const response = await fetch(builtFromUrl());
  expect(response.ok).toBe(true);
  const built = await response.json();
  expect(built.engine_rev).toBe(ENGINE_REV);
  expect(built.files['fontisan.wasm']).toBe(WASM_SHA256);
});

test('a tampered artifact fails loudly', async () => {
  const response = await fetch(wasmUrl());
  const bytes = new Uint8Array(await response.arrayBuffer());
  bytes[bytes.length - 1] ^= 0xff;
  const tampered = URL.createObjectURL(new Blob([bytes], { type: 'application/wasm' }));
  await expect(load({ wasmUrl: tampered })).rejects.toBeInstanceOf(IntegrityError);
  URL.revokeObjectURL(tampered);

  const fresh = new Uint8Array(await (await fetch(wasmUrl())).arrayBuffer());
  const stale = new Uint8Array(fresh.length + 1);
  stale.set(fresh);
  const staleUrl = URL.createObjectURL(new Blob([stale], { type: 'application/wasm' }));
  await expect(load({ wasmUrl: staleUrl })).rejects.toBeInstanceOf(IntegrityError);
  URL.revokeObjectURL(staleUrl);
});

test('file-system and unbound ops are an explicit unsupported result', async () => {
  const fontisan = await load();
  expect(() => fontisan.scan()).toThrow(UnsupportedError);
  expect(() => fontisan.auditDir()).toThrow(UnsupportedError);
  expect(() => fontisan.extract()).toThrow(UnsupportedError);
  expect(() => fontisan.subset()).toThrow(UnsupportedError);
  expect(() => fontisan.instance()).toThrow(UnsupportedError);
});

test('an unreadable font is a FontisanError, and the instance stays usable', async () => {
  const fontisan = await load();
  for (const input of [new Uint8Array(0), new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])]) {
    let err: unknown;
    try {
      fontisan.read(input);
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(FontisanError);
    expect((err as FontisanError).status).toBe(9);
    expect((err as FontisanError).errorClass).toMatch(/Error$/);
  }
  expect(fontisan.abiVersion).toBe(3);
});

test('a large input grows the scratch region and errors cleanly', async () => {
  const fontisan = await load();
  expect(() => fontisan.read(new Uint8Array(3 * 1024 * 1024))).toThrow(FontisanError);
  expect(() => fontisan.read(new Uint8Array(8 * 1024 * 1024))).toThrow(FontisanError);
});

test('read, convert and glyphIds serve a real font', async (ctx) => {
  const response = await fetch(corpusFontUrl());
  if (!response.ok) {
    ctx.skip(); // corpus not fetched: run `npm run corpus-fetch` (CI fetches it)
    return;
  }
  const ttf = new Uint8Array(await response.arrayBuffer());
  const fontisan = await load();
  const [face] = fontisan.read(ttf, { metadata: true }) as Array<{
    names?: Array<{ name_id?: number; string?: string }>;
  }>;
  const family = face.names?.find((n) => n.name_id === 1)?.string;
  expect(family).toMatch(/Source Sans/);

  const woff2 = fontisan.convert(ttf, 'woff2', 1_700_000_000n);
  expect(new TextDecoder().decode(woff2.subarray(0, 4))).toBe('wOF2');

  const ids = fontisan.glyphIds(ttf, 'SourceSans3-Regular.ttf', [0x41, 0x42]);
  expect(ids.length).toBeGreaterThanOrEqual(2);
  expect(ids).toEqual([...ids].sort((a, b) => a - b));
});
