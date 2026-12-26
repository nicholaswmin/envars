# Envars

> [!CAUTION]
> Uniform, straightforward code matters more than correctness alone.

## Principles

- Keep documentation, tests, and the core simple. Cut fluff.
- Keep equivalent work uniform and conventions consistent.
- Prefer rewriting what no longer fits to piling on ad hoc fixes.
- Don't bloat or wrinkle any structure for completeness or correctness.  
  Do not raise issues or deviate for plausible but improbable edge cases.

## Code style

- Favour modern, functional, concise JavaScript inside methods.
- Avoid needless intermediate variables, objects, and helpers:

  ```js
  #apply(raw) {
    return this.#steps.reduce((value, step) => step(value), raw)
  }
  ```

## Model shape

- Model with simple OOP. Give each object ownership of its state and rules.
- Put only shared behaviour in the core.
- Apply the open-closed principle strictly. Let callers add methods and types
  without editing existing types, dispatch, or registration code.
- Keep strict knowledge boundaries. Interact through public contracts:

  ```js
  const config = envars(source, env => ({
    server: { port: env.number('PORT').default(3000) }
  }))

  server.listen(config.server.port)
  ```

- Add a one-off rule at the setting:

  ```js
  env.string('BUCKET')
    .check(value => !value.includes('.'), TypeError, 'must not contain dots')
  ```

- Keep base classes unaware of concrete subclasses.

  ❌ **Bad:** coupling the base class to a specific custom type.

  ```js
  class Setting {
    static register() {
      Env.register(Port)
    }
  }
  ```

  Hard-coding subclasses in a base class destroys public API extension seams.

- Extensions register themselves with `Setting.register(this)`.
- See [README.md][readme] for usage and extension.

## Error shapes

- Use `TypeError` and `RangeError` as [intended][errors].
- `error` is an `AggregateError` with the first failure for each invalid setting:

  ```text
  AggregateError
  └── errors
      ├── TypeError: PORT must be an integer
      └── TypeError: missing ORIGIN
  ```

- `error.message` joins those messages with semicolons:

  ```text
  PORT must be an integer; missing ORIGIN
  ```

## Testing

- Read and follow [test/AGENTS.md][testing] before any test work.

## Workflow guidance

- Never add ad hoc documentation or tests without explicit user approval.
- Audit the change before calling it done:

  1. **Read the full diff and any new files.** Check them against the plan, this
     guide, and the agreed scope.
  2. **Trace the affected paths.** Check what each object knows and whether
     equivalent cases follow the same path.
  3. **Simplify the change.** Remove needless branches, wrappers, and intermediates.
  4. **Verify the result.** Run the relevant tests and runnable examples.
  5. **Repeat.** Rework anything that fails the audit, then audit again. Take as
     many passes as needed.

[readme]: README.md
[testing]: test/AGENTS.md
[errors]: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error#error_types
