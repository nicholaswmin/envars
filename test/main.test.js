import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { _vars } from '../envars.js'

test('#_vars', async t => {
  t.beforeEach(t => {
    t.schema = {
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
    t.consts = { PORT: 8080 }
  })

  await t.test('parses valid input', t => {
    const out = _vars(
      { PROXY: 'http://localhost:8080', CPUS: '8', TLS: '1' },
      t.schema,
      t.consts
    )
    assert.equal(out.TLS, true)
  })

  await t.test('aggregates errors', t => {
    assert.throws(
      () => _vars({ CPUS: '0', TLS: 'maybe' }, t.schema, t.consts),
      { name: 'AggregateError', message: /required/i }
    )
  })

  await t.test('trims strings', t => {
    const out = _vars(
      { PROXY: ' https://a.example ' },
      t.schema,
      t.consts
    )
    assert.equal(out.PROXY, 'https://a.example')
  })

  await t.test('freezes output', t => {
    const out = _vars(
      { PROXY: 'http://localhost:8080' },
      t.schema,
      t.consts
    )
    assert.equal(Object.isFrozen(out), true)
  })
})
