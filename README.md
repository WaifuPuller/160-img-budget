# img-budget

Enforce image byte and format limits on staged Git assets or the current directory tree.

## Quick start

Use Node.js 24 and Git for staged mode. No npm install is needed. From your application root, replace the example path with the path to this checkout.

```sh
node /path/to/cli.ts --bytes 250000 --allow webp,avif
node /path/to/cli.ts --staged
```

Use the second invocation in a reviewed pre-commit hook. No hooks are installed. --staged reads Git index blobs for additions, copies, modifications and renames. The default mode reads the current public and assets directories recursively.

The default budget is 250,000 bytes per image. Supported extensions include jpg, jpeg, png, gif, webp and avif. File signatures are checked against extensions and the allowlist. Oversized files are flagged immediately. This does not decode images or validate dimensions. Other extensions including SVG are ignored. Exit 1 signals violations and 2 indicates errors. Tests include synthetic headers and a temporary Git index.

## Tests

An empty JSON array means no violations among the files considered. For a size finding, compare bytes with limit and compress the asset. For a format finding, compare observed, extension and allowed. Re-encode when needed, stage the result and rerun. Use a whole number between 1 and 100000000 bytes. Format names are case-insensitive and jpeg is an alias for jpg.

Run staged mode from the top of a trusted repository. It includes staged type changes. Working tree mode skips symlinks and reads up to 4 KiB of each in-budget file. AVIF detection checks standard ftyp brand entries within this header. Files with unusual containers may need manual verification. Reports contain local paths and sizes. No image data is sent over the network.

Run `node --test test.mjs` from this folder.

