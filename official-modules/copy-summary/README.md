# @aionis/manifest-module-copy-summary

Official  AionisManifest module that joins a list of claims into a single summary string.

## Install

```bash
npm i @aionis/manifest-module-copy-summary@0.1.0
```

## Input

```json
{
  "claims": ["Aionis", "turns docs into workflows."]
}
```

## Output

```json
{
  "summary": "Aionis turns docs into workflows."
}
```

## Exports

1. `manifest`
2. `handler`

## Module ID

`copy.summary.v1`

## Registry Entry

```json
{
  "module": "copy.summary.v1",
  "package": "@aionis/manifest-module-copy-summary"
}
```
