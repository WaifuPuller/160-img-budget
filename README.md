# img-budget

A dependency-free **Node.js 24+** image budget checker for the `public/` and `assets/` directories of a development project. Check the working tree or the **Git staging index** before committing oversized images or formats outside your allowed list.

The CLI reports findings but never rewrites images, stages files, installs Git hooks, or contacts external services.

## Quick start

Requires Node.js 24+; `--staged` additionally requires Git. From the **application root**, use the path to this repository's CLI:

```sh
node /path/to/img-budget/cli.ts
node /path/to/img-budget/cli.ts --bytes 250000 --allow webp,avif
node /path/to/img-budget/cli.ts --staged
```

Default budget: **250,000 bytes per image**. Default allowed formats: **webp,avif**. You may select `jpg`, `jpeg`, `png`, `gif`, `webp`, and `avif`; `jpeg` is treated as `jpg`. `--bytes` requires an integer from 1 to 100,000,000.

- Exit **0**: no violations among candidate images.
- Exit **1**: at least one image violation.
- Exit **2**: invalid settings, unreadable files, or Git/system error.

The result is a JSON array. A `size` finding includes `name`, `bytes`, and `limit`; a `format` finding also includes detected signature, extension, and allowed formats.

## How it works

Working-tree mode searches the existing `public` and `assets` folders recursively, follows real directory entries but does not descend into symlinks, and reads only a maximum of **4 KiB of headers** for in-budget images.

Staged mode runs Git index queries for staged additions, copies, modifications, renames, and type changes under `public`/`assets`. It reads blob sizes and, for in-budget images, the staged **blob**, not the possibly different working-tree copy. Start at the top-level Git repository root.

Supported checked filename suffixes: `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`, `.avif` (case-insensitive). Size violations are reported before decoding a header. Header signatures identify PNG, JPEG, GIF, WEBP, and a bounded AVIF `ftyp` brand check.

## Architecture

```mermaid
flowchart TD
  A["Project root and flags"] --> B{"--staged?"}
  B -->|No| C["Walk public/ and assets/"]
  B -->|Yes| D["List staged Git index paths"]
  C --> E["Filter recognized image extensions"]
  D --> E
  E --> F["Check byte size against budget"]
  F -->|Oversized| G["Size finding"]
  F -->|In budget| H["Read working header or staged blob"]
  H --> I["Compare signature, extension and allowlist"]
  I --> J["Format finding or pass"]
  G --> K["JSON findings and exit status"]
  J --> K
```

## Use as a reviewed pre-commit check

```sh
node /path/to/img-budget/cli.ts --staged --bytes 250000 --allow webp,avif
```

Add the command to your own existing hook system if desired; no automatic hook installation is provided. Always verify the staged index reflects the images you intend to commit.

## Tests

```sh
node --test test.mjs
```

Seven tests cover byte thresholds, format allowlists, AVIF brands, JPEG/PNG mismatches, CLI exit codes, and a temporary Git repository verifying staged versus working-tree behavior. These were statically inspected in the audit, not executed.

## Limitations and security

- This checks file extensions, **header signatures, and bytes**, not image integrity, pixel dimensions, compression ratio, responsive asset variants, color profiles, or actual page performance.
- SVG and other image/container extensions are not evaluated. No transcoding is performed.
- Staged in-budget blobs are fully read (subject to the maximum per-image size) and Git subprocess output uses a finite buffer. Very large repositories may still need resource tuning.
- A signature may be spoofed; a file with a matching header is not guaranteed to be a decodable or safe image.
- The scanner has no explicit directory-depth, file-count, or aggregate byte cap. Run only on trusted repositories.
- Reports expose local project-relative paths and sizes. No external requests occur.
- No CI workflow is bundled; integrate manually as needed.

## Files

`cli.ts` — budget validator, Git/working-tree inventory, image signatures and JSON CLI; `test.mjs` — fixture and Git index tests.

## Contributing

Report format misidentifications with redacted minimal image headers and a failing test. Keep filesystem and Git tests isolated.

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 Aaditya Singh.
