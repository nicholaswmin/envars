export type SchemaFn<C = any, S = Record<string, unknown>, T = any> = (
  v: unknown | undefined,
  constants: Readonly<C>,
  src: Readonly<Record<string, unknown>>
) => T | Error | undefined

export type Schema<C = any> = Record<string, SchemaFn<C, any, any>>

export type OutputOf<S extends Schema<any>> = Readonly<
  Partial<{ [K in keyof S]: Exclude<ReturnType<S[K]>, Error | undefined> }>
>

export declare function _vars<C = any, S extends Schema<C> = Schema<C>>(
  src: Readonly<Record<string, unknown>>,
  schema: S,
  constants?: C
): OutputOf<S>

export default function envars<C = any, S extends Schema<C> = Schema<C>>(
  schema: S,
  constants?: C
): OutputOf<S>

export declare const vars: typeof envars

