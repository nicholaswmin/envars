# Envars Environment Variables

Small, dependency‑free helpers for sane environment variables.
Parse, validate, and derive config with tiny schema functions.

## Requirements

- Node 18+ (uses the built‑in `node:test` runner)

## Install

```sh
npm install envars
```

## Usage

```js
import envars, { _vars } from 'envars'

const schema = {
  PORT: (v, { PORT = 3000 }) =>
    v === undefined
      ? PORT
      : !Number.isInteger(+v) || +v < 0 || +v > 65535
        ? new RangeError('PORT must be an integer 0–65535')
        : +v,

  CPUS: v =>
    v === undefined
      ? 4
      : !Number.isInteger(+v) || +v < 1 || +v > 64
        ? new RangeError('CPUS must be an integer 1–64')
        : +v,

  PROXY: v =>
    v === undefined
      ? new TypeError('PROXY is required')
      : /^https?:\/\//.test(v)
        ? v
        : new TypeError('PROXY must start with http:// or https://'),

  TLS: v =>
    v === undefined
      ? false
      : v === true || v === 'true' || v === '1'
        ? true
        : v === false || v === 'false' || v === '0'
          ? false
          : new TypeError('TLS must be boolean')
}

// From process.env (default)
const conf = envars(schema, { PORT: 8080 })

// From an explicit source
const from = _vars(
  { PROXY: 'http://localhost:8080', CPUS: '8', TLS: '1' },
  schema,
  { PORT: 8080 }
)
```

## Testing

- Uses Node’s built‑in test runner. Keep tests focused and small.

```sh
node --test
```

## License

MIT

[node-test]: https://nodejs.org/api/test.html
