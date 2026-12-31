# @fontist/fontisan

Alias package for [`fontisan`](https://www.npmjs.com/package/fontisan): it
re-exports the same Node and browser entry points and depends on the exact
`fontisan` version.

```ts
import { load } from '@fontist/fontisan';

const fontisan = await load();
```
