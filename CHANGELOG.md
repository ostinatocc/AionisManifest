# Changelog

## Unreleased

1. Accept optional Runtime context and rule-evaluation digests on attributed
   tool-selection receipts while preserving legacy receipt compatibility.
2. Build npm-style registry fixtures from the tracked official modules so a
   clean clone verifies without hidden `node_modules` content.
3. Exclude local fixture dependencies from npm package contents and add public
   repository metadata plus GitHub CI.

## 0.1.1 - 2026-07-11

1. Migrated Runtime resume from internal memory/context/tool routes to the
   public `/v1/guide` and `/v1/feedback` product contracts.
2. Added the v2 resume result with guide and attributed tool-feedback receipts.
3. Preserved tool selection, persisted decision identity, outcome feedback,
   rule updates, and run lifecycle visibility without compatibility fallbacks.

## 0.1.0

1. Extracted AionisManifest as an independent package from the old Aionis Doc workflow surface.
2. Renamed the public package to `@aionis/manifest` and the CLI binaries to `*-aionis-manifest`.
3. Added `@manifest` as the canonical metadata directive while retaining legacy `@doc` input compatibility.
4. Kept execution-plan wire fields such as `doc_id` for focused Aionis runtime compatibility.
5. Bundled standalone fixture modules and official module prototypes under `official-modules/`.
