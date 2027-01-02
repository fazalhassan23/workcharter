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

## Translating

Words people see in the interface go in `apps/web/src/locales/en.json`, never straight into
a component; a test fails if they do. To add a language, copy that file to `<code>.json`
(such as `de.json`) and translate the values. Keep the `{{…}}` placeholders, and give each
`_one`, `_other` pair the forms your language needs.
