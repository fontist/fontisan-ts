# Releasing fontisan-ts

Two npm packages are published from this repo at the same version:

| Package | Path | Role |
|---|---|---|
| `fontisan` | repo root | primary TypeScript/WASM face (Node + browser) |
| `@fontist/fontisan` | `alias/fontisan/` | alias that re-exports `fontisan` and depends on `fontisan@<exact version>` |

`.github/workflows/release.yml` publishes both through npm OIDC trusted
publishing (npm >= 11.5.1) and creates the GitHub release for the version.

## First publish (owner bootstrap)

npm requires each package to exist before a Trusted Publisher can be added, so
the owner runs the first publish once with a logged-in npm account:

```sh
cd fontist/fontisan-ts
git checkout main
npm install --package-lock=false
npm run corpus-fetch
npm run build
npm test
npm pack --dry-run
npm publish --access public                      # fontisan@0.1.0

cd alias/fontisan
npm pack --dry-run
npm publish --access public                      # @fontist/fontisan@0.1.0 (depends on fontisan@0.1.0)
```

Then add the Trusted Publisher for **both** packages on npmjs.com
(Packages → package → Settings → Trusted publishing):

- GitHub owner: `fontist`
- Repository: `fontisan-ts`
- Workflow filename: `release.yml`

After both Trusted Publishers exist, run the workflow for the same version to
create the GitHub release (the publish steps skip versions already on npm):

```sh
gh workflow run release.yml -R fontist/fontisan-ts -f version=0.1.0
```

## Subsequent releases

Bump both packages together through the workflow; it stamps the root
`package.json`, stamps `alias/fontisan/package.json` and its exact
`fontisan` dependency, tests the alias, publishes both, and creates the
GitHub release:

```sh
gh workflow run release.yml -R fontist/fontisan-ts -f version=X.Y.Z
```

Local dry run before dispatching:

```sh
npm install --package-lock=false
npm run corpus-fetch
npm run build
npm test
npm pack --dry-run
(cd alias/fontisan && npm pack --dry-run)
node scripts/test-alias.mjs
```
