# @aionis/manifest-module-json-transform

Official  AionisManifest module that deterministically selects a subset of keys from an input object.

## Install

```bash
npm i @aionis/manifest-module-json-transform@0.1.0
```

## Input

```json
{
  "value": {
    "product": "Aionis",
    "mode": "standalone",
    "ignored": true
  },
  "pick": ["mode", "product"]
}
```

## Output

```json
{
  "result": {
    "mode": "standalone",
    "product": "Aionis"
  }
}
```

## Exports

1. `manifest`
2. `handler`

## Module ID

`json.transform.v1`

## Registry Entry

```json
{
  "module": "json.transform.v1",
  "package": "@aionis/manifest-module-json-transform"
}
```
