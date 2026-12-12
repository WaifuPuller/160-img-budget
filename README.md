# img-budget

Enforce image byte and format limits on staged Git assets or the current directory tree.

## Quick start

Open index.html in a modern browser. No server or install step is needed.

From your application root run the CLI using its path:

```sh
node /path/to/cli.ts --bytes 250000 --allow webp,avif
node /path/to/cli.ts --staged
```

Use the second invocation in a reviewed pre-commit hook. No hooks are installed. --staged reads Git index blobs for additions, copies, modifications and renames. The default mode reads the current public and assets directories recursively.

The default budget is 250,000 bytes per image. Supported extensions include jpg, jpeg, png, gif, webp and avif. File signatures are checked against extensions and the allowlist. Oversized files are flagged immediately. This does not decode images or validate dimensions. Other extensions including SVG are ignored. Exit 1 signals violations and 2 indicates errors. Tests include synthetic headers and a temporary Git index.

## Tests

Run `node --test test.mjs` from this folder.

