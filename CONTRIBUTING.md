# Contributing

This is a pre-release. By submitting a contribution, you confirm that you can offer it under [AGPL-3.0-only](LICENSE). See the [code of conduct](CODE_OF_CONDUCT.md) and [security policy](SECURITY.md).

Describe the retail task, expected result and a minimal synthetic example. Check for an existing issue. Keep changes small and document visible behavior in both READMEs. Include regression tests for money, dates, authorization and migration changes. Never paste actual receipts, employee data, browser storage or database files.

Use Node 24.14+ within major 24 and stable Chrome. From the checkout run:

```sh
npm ci --ignore-scripts
npm run lint
npm test
npm run build
npm run test:ui
```

The UI suite starts the built server on loopback port 34827 with temporary data. Set CAPTURE=1 to regenerate the two demo screenshots, then review both images. Use Prettier for JavaScript and CSS. Explain tradeoffs and test gaps in the PR. Wait for review before merging.

## Versioning

Follow [Semantic Versioning](https://semver.org/). During 0.x, document incompatible changes in minor releases. After 1.0 the supported contract covers CSV structure, documented configuration and upgrade behavior. Increment major for incompatible changes, minor for compatible additions, patch for fixes. Use a v-prefixed Git tag only after checks, migration rehearsal and release approval. Summarize changes, known limitations and rollback instructions in the release.
