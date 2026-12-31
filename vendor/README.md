# Vendor assets

`fontisan.wasm` is build output of `fontisan-ffi` from fontist/fontisan-rs at
the rev pinned in `ENGINE_REV` (the workspace target `wasm32-unknown-unknown`).
`BUILT_FROM.json` records its provenance (engine rev, rustc, ABI version and
sha256); the same checksum is compiled into `src/integrity.ts` and verified at
load.

Regenerate — never hand-edit — with:

```sh
npm run refresh-wasm
```

The loader refuses an artifact whose sha256 does not match the compiled-in
checksum (`IntegrityError`).
