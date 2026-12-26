import { test } from 'node:test'
import { envars, Number, Setting } from '../envars.js'

test('envars', async t => {
  await t.test('with supplied settings', async t => {
    t.beforeEach(t => {
      t.config = envars({ PORT: ' 8080 ', REGION: ' west ', UNUSED: 'ignored' }, env => ({
        server: { port: env.number('PORT').default(3000).int() },
        region: env.string('REGION')
      }))
    })

    await t.test('returns parsed values in the declared shape', t =>
      t.assert.deepStrictEqual(t.config, { server: { port: 8080 }, region: 'west' }))

    await t.test('freezes the full configuration', t => {
      t.assert.ok(Object.isFrozen(t.config))
      t.assert.ok(Object.isFrozen(t.config.server))
    })
  })

  await t.test('with missing settings', async t => {
    t.beforeEach(t => {
      t.config = envars({ PORT: '   ' }, env => ({
        port: env.number('PORT').default(3000).int(),
        mode: env.string('MODE').optional().oneOf(['development', 'production'])
      }))
    })

    await t.test('uses the default for a blank value', t =>
      t.assert.strictEqual(t.config.port, 3000))

    await t.test('preserves the unset optional setting', t => {
      t.assert.ok(Object.hasOwn(t.config, 'mode'))
      t.assert.strictEqual(t.config.mode, undefined)
    })
  })

  await t.test('with invalid settings', t =>
    t.test('reports one problem per setting in a single error', t => {
      const problems = [
        new TypeError('PORT must be an integer'),
        new RangeError('WORKERS must be at least 1'),
        new TypeError('RETRIES must be a number'),
        new TypeError('MODE must be development or production'),
        new SyntaxError('BUCKET must not contain dots'),
        new TypeError('missing ORIGIN')
      ]

      t.assert.throws(() => envars({
        PORT: '0.5', WORKERS: '0', RETRIES: 'many', MODE: 'preview', BUCKET: 'foo.bar'
      }, env => ({
        port: env.number('PORT').int().min(1),
        workers: env.number('WORKERS').min(1),
        retries: env.number('RETRIES'),
        mode: env.string('MODE').oneOf(['development', 'production']).optional(),
        bucket: env.string('BUCKET')
          .check(value => !value.includes('.'), SyntaxError, 'must not contain dots'),
        cdn: { origin: env.string('ORIGIN') }
      })), {
        name: 'AggregateError',
        errors: problems,
        message: problems.map(({ message }) => message).join('; ')
      })
    }))

  await t.test('with a caller-defined port type', async t => {
    t.before(() => {
      class Port extends Number {
        static { Setting.register(this) }

        constructor(name, value) {
          super(name, value)
          this.int().min(1).max(65535)
        }

        development() {
          return this.default(3000)
        }
      }
    })

    await t.test('with a default inside its range', t => {
      t.beforeEach(t => {
        t.config = envars({}, env => ({
          port: env.port('PORT').development()
        }))
      })

      return t.test('returns the port', t => t.assert.strictEqual(t.config.port, 3000))
    })

    await t.test('with a default outside its range', t =>
      t.test('rejects the port', t => t.assert.throws(() => envars({}, env => ({
        port: env.port('PORT').default(65536)
      })), {
        name: 'AggregateError',
        message: 'PORT must be at most 65535'
      })))
  })
})
