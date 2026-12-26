class Env {
  #source
  #errors = []

  constructor(source) {
    this.#source = source
  }

  static register(Type) {
    Object.defineProperty(this.prototype, Type.name.toLowerCase(), {
      value(name) {
        return new Type(name, this.#source[name])
      }
    })
  }

  static read(source, define) {
    const env = new Env(source)
    const config = env.#read(define(env))

    if (env.#errors.length)
      throw new AggregateError(env.#errors,
        env.#errors.map(({ message }) => message).join('; '))

    return config
  }

  #read(shape) {
    return shape instanceof Setting
      ? this.#attempt(shape)
      : Object.freeze(Object.fromEntries(Object.entries(shape)
          .map(([key, value]) => [key, this.#read(value)])))
  }

  #attempt(setting) {
    try {
      return setting[read]()
    } catch (error) {
      this.#errors.push(error)
    }
  }
}

const read = Symbol('read')

export class Setting {
  #name
  #raw
  #fallback
  #optional = false
  #steps = []

  constructor(name, value) {
    this.#name = name
    this.#raw = value?.trim() || undefined
  }

  static register(Type) {
    Env.register(Type)
  }

  optional() {
    this.#optional = true
    return this
  }

  default(value) {
    this.#fallback = value
    return this
  }

  oneOf(values) {
    return this.check(value => values.includes(value), TypeError,
      `must be ${values.join(' or ')}`)
  }

  check(predicate, ErrorType, message) {
    return this._step(value => {
      if (!predicate(value))
        throw new ErrorType(`${this.#name} ${message}`)
      return value
    })
  }

  _step(step) {
    this.#steps.push(step)
    return this
  }

  [read]() {
    const raw = this.#raw ?? this.#fallback
    if (raw !== undefined)
      return this.#steps.reduce((value, step) => step(value), raw)
    if (!this.#optional)
      throw new TypeError(`missing ${this.#name}`)
  }
}

export class String extends Setting {
  static { Setting.register(this) }
}

export class Number extends Setting {
  static { Setting.register(this) }

  constructor(name, value) {
    super(name, value)
    this._step(globalThis.Number)
      .check(globalThis.Number.isFinite, TypeError, 'must be a number')
  }

  int() {
    return this.check(globalThis.Number.isInteger, TypeError, 'must be an integer')
  }

  min(limit) {
    return this.check(value => value >= limit, RangeError, `must be at least ${limit}`)
  }

  max(limit) {
    return this.check(value => value <= limit, RangeError, `must be at most ${limit}`)
  }
}

export const envars = (source, define) => Env.read(source, define)
