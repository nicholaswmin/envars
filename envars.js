const envars = (schema, constants = {}) =>
  _vars(process.env, schema, constants)

export default envars
export const vars = envars

export const _vars = (src, schema, constants = {}) => {
  const consts = Object.freeze({ ...constants })

  const results = Object.entries(schema).map(([k, fn]) => {
    const raw = src[k]
    const v = typeof raw === 'string'
      ? (raw.trim() === '' ? undefined : raw.trim())
      : (raw === '' ? undefined : raw)

    try {
      return [k, fn(v, consts, src)]
    } catch (e) {
      const err = e instanceof Error ? e : new Error(String(e))
      err.message = `${k}: ${err.message}`
      return [k, err]
    }
  })

  const errors = results
    .filter(([, r]) => r instanceof Error)
    .map(([, r]) => r)

  if (errors.length)
    throw new AggregateError(
      errors,
      `Validation failed: ${errors.map(e => e.message).join('\n')}`
    )

  return Object.freeze(Object.fromEntries(
    results.filter(([, r]) => !(r instanceof Error) && r !== undefined)
  ))
}

