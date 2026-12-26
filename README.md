# Envars Environment Variables

[![Tests][test-badge]][test-workflow]

Envars reads and validates environment settings without dependencies.

## Install

```sh
npm i https://github.com/nicholaswmin/envars
```

## Usage

```js
import { envars } from 'envars'

const config = envars(process.env, env => ({
  server: {
    port: env.number('PORT').default(3000).int().min(1).max(65535)
  },
  mode: env.string('NODE_ENV').oneOf(['development', 'production']),
  token: env.string('API_TOKEN').optional()
}))
```

- Keys are assumed to be required unless marked `.optional()`.
- Errors are composed into an `AggregateError`.

### Adding a one-off rule

Add a rule at the setting with `.check()`.

```js
env.string('BUCKET')
  .check(value => !value.includes('.'), TypeError, 'must not contain dots')
```

## Extend with own types

Extend a type and add methods.

```js
import { Number, Setting } from 'envars'

class Port extends Number {
  static { Setting.register(this) }

  unprivileged() {
    return this.int().min(1024).max(65535)
  }
}
```

### Creating a value type

To create a new primitive:

1. Extend `Setting`, ensuring you `Setting.register(this)` your new type.
2. Call `super(name, value)` in the constructor.
3. Add a conversion with `_step()` and checks with `.check()` as needed.

```js
import { Setting } from 'envars'

class Flag extends Setting {
  static { Setting.register(this) }

  constructor(name, value) {
    super(name, value)
    this._step(value => ({ true: true, false: false })[value])
      .check(value => typeof value === 'boolean',
        TypeError, 'must be true or false')
  }
}

class BigInteger extends Setting {
  static { Setting.register(this) }

  constructor(name, value) {
    super(name, value)
    this.check(value => /^-?\d+$/.test(value), TypeError, 'must be an integer')
      ._step(BigInt)
  }
}
```

> **note**: adds new `env.biginteger(name)` and `env.flag(name)` validators.

### Typing a custom type

In TypeScript, declare the new method on `Env`.

```ts
declare module 'envars' {
  interface Env {
    port(name: string): Port
  }
}
```

## Testing

```sh
npm test
```

## License

[nicholaswmin] · 2026 · [MIT]

[test-badge]: https://github.com/nicholaswmin/envars/actions/workflows/test.yml/badge.svg
[test-workflow]: https://github.com/nicholaswmin/envars/actions/workflows/test.yml
[nicholaswmin]: https://github.com/nicholaswmin
[MIT]: LICENSE
