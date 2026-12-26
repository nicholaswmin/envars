type Source = Readonly<Record<string, string | undefined>>
type ErrorType = new (message: string) => Error
type SettingType = new (name: string, value: string | undefined) => Setting<unknown>
type Shape = { readonly [key: string]: Setting<unknown> | Shape }

declare const optional: unique symbol
declare const defaulted: unique symbol

type ValueOf<S, Value> =
  S extends { readonly [defaulted]: true } ? Value
    : S extends { readonly [optional]: true } ? Value | undefined
      : Value

type Config<T> = T extends Setting<infer Value> ? ValueOf<T, Value> : {
  readonly [Key in keyof T]: Config<T[Key]>
}

export class Setting<Value = string> {
  constructor(name: string, value: string | undefined)
  static register(type: SettingType): void
  optional(): this & { readonly [optional]: true }
  default(value: Value): this & { readonly [defaulted]: true }
  oneOf(values: readonly Value[]): this
  check(predicate: (value: Value) => boolean, error: ErrorType, message: string): this
  protected _step(step: (value: string | Value) => Value): this
}

export class String extends Setting<string> {}

export class Number extends Setting<number> {
  int(): this
  min(limit: number): this
  max(limit: number): this
}

export interface Env {
  string(name: string): String
  number(name: string): Number
}

export function envars<T extends Shape>(source: Source, define: (env: Env) => T): Config<T>
