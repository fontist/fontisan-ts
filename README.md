# fontisan

TypeScript/JavaScript face of the [fontisan](https://github.com/fontist/fontisan)
font engine: a checksum-verified `wasm32-unknown-unknown` build of
[fontist/fontisan-rs](https://github.com/fontist/fontisan-rs) for Node.js and
browsers.

Part of [fontist/fontisan#165](https://github.com/fontist/fontisan/issues/165).

## Requirements

- Node.js **22.23.1** or later (the supported LTS floor).
- Browsers with WebAssembly, `fetch`, and WebCrypto `crypto.subtle`. Serve the
  page from `localhost` or HTTPS so `crypto.subtle` is available for checksum
  verification.

## Install

```sh
npm install fontisan
```

To use the scoped alias package that re-exports the same API, install
`@fontist/fontisan` instead (it depends on the exact `fontisan` version):

```sh
npm install @fontist/fontisan
```

See [RELEASING.md](RELEASING.md) for the release process of both packages.

## Usage

The package has a `node` export condition (reads the vendored wasm from disk)
and a `browser` export condition (fetches it); both expose the same API.

```ts
import { load } from 'fontisan';

const fontisan = await load(); // verifies vendor/fontisan.wasm against the compiled-in sha256

fontisan.read(bytes, { metadata: true, lazy: false }); // one document per face
fontisan.audit(bytes, 'Font.ttf', { validate: true }); // one audit report per face
fontisan.glyphIds(bytes, 'Font.ttf', [0x41, 0x42]);    // sorted, unique glyph ids
fontisan.convert(bytes, 'woff2', 1_700_000_000n);      // explicit timestamp: wasm has no clock
```

In the browser, `load()` fetches `../vendor/fontisan.wasm` relative to the
module; `load({ wasmUrl })` overrides the URL if your bundler relocates the
asset. In Node, `load({ wasmPath })` does the same for the file path. Both
still verify the sha256.

### Errors and unsupported operations

- `IntegrityError`: the wasm artifact does not match the checksum compiled
  into the package (a tampered or stale artifact fails loudly).
- `UnsupportedError`: the operation is not served by the wasm face. `scan()`
  and `auditDir()` need a file system and throw this; `extract()`, `subset()`
  and `instance()` are in the C ABI but not bound by the wasm face in this
  release and throw this too.
- `FontisanError`: an engine error (`status`, `kind`, and for read/audit
  failures the Ruby surface `errorClass` and `causes`).
- `EngineTrapError`: the wasm module trapped (a panic cannot unwind on
  wasm32); the instance is discarded and the next call starts a fresh one.

## Engine artifact

`vendor/fontisan.wasm` is build output of `fontisan-ffi` at the rev pinned in
`ENGINE_REV` (fontisan-rs 0.1.2, ABI 3); it is never hand-edited.
`vendor/BUILT_FROM.json` records the provenance (engine rev, target, rustc,
ABI version and sha256) and `src/integrity.ts` carries the checksum compiled
into the package. `npm run refresh-wasm` rebuilds the artifact and regenerates
both files.

## Tests

```sh
npm install --package-lock=false
npm run corpus-fetch        # shared fontisan corpus at CORPUS_REV (gitignored)
npm test                    # Node API + corpus parity against the Ruby-tier goldens
npm run test:browser        # Playwright chromium headless smoke (needs: npx playwright install chromium)
npm pack --dry-run
```

The corpus and the wasm are pinned; `CORPUS_REV` is the fontisan commit whose
goldens the parity test replays.

## License

BSD-3-Clause.
