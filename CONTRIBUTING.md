# Contributing

1. Create a branch from `main`.
2. Make one focused change, with tests and any doc updates it needs.
3. Run `pnpm check`.
4. Open a pull request. It is merged once CI is green.

Write commit subjects in the imperative ("Add board filters"), and explain why in the
body when it is not obvious.

The coding conventions are in [CLAUDE.md](CLAUDE.md). They apply to people too.

## Releasing

Update `CHANGELOG.md` and the versions, merge, then push a tag such as `v0.1.0-beta.1`.
The release workflow builds the image for x86-64 and ARM64 and publishes it to
`ghcr.io`.

By contributing you agree that your work is licensed under AGPL-3.0.
