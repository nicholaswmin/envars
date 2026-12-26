# Testing

> Guidelines for structuring and writing server tests.

- [General](#general)
  - [File structure](#file-structure)
  - [Behavioural tests](#behavioural-tests)
    - [Review](#review)
  - [Hierarchical tests](#hierarchical-tests)
    - [Review](#review-1)
  - [Test hooks](#test-hooks)
  - [Assertions](#assertions)
  - [Helper functions](#helper-functions)
  - [Module imports](#module-imports)
- [Server](#server)
  - [Running tests](#running-tests)
  - [Hierarchical tests](#hierarchical-tests-1)
  - [Test context utilities](#test-context-utilities)
  - [Test hooks](#test-hooks-1)
  - [Assertions](#assertions-1)

## General

### File structure

A test tree can sit at the project root for integration tests,
or inside a module for that module's tests alone:

```text
foobar/
├── src/
│   ├── foo/
│   │   └── test/     # foo's own tests
│   └── bar/
│       └── test/     # bar's own tests
└── test/             # integration and project-wide tests
```

#### Naming and location

Test files:

- must end in `.test.js`
- may be organised in subfolders of `test/`
- are selected by the [test invocation](#running-tests)

### Behavioural tests

Tests must assert the *effect the user expects*, not *how* the code achieves it.

Behavioural tests:

- test the implementation against its actual goals
- may double as user-readable product specifications
- are robust to changes in implementation that preserve the public contract

They exercise the code only as its caller would, through its public API,
e.g. as an HTTP client or another module.

For example, after adding an item to an empty cart, its public contents
should contain that item. The number of internal storage calls is not part
of that contract.

✅ Observes the cart's public contents:

```js
t.assert.deepStrictEqual(t.cart.items, [apple])
```

❌ Observes how the cart stores the item:

```js
t.assert.strictEqual(t.storage.save.mock.callCount(), 1)
```

These are assertion fragments for the same action, not complete tests.

#### Review

Review tests against the following criteria, where applicable.

##### Swapped implementation

Would the test still pass if a correct implementation replaced the current one?
Keep the public contract, but swap in an implementation using:

- a different programming paradigm
- a different database, driver or framework

If not, the test may assert *how*, not the *effect*.

##### Product specification

Does the [test tree](#hierarchical-tests) describe the public contract in the
vocabulary of its user?

It should:

- sound natural, using domain terminology
- be free of technical details that are not part of the public contract

✅ Describes observable behaviour:

```text
Cart
└── adding an item
    └── shows a running total
```

❌ Describes an implementation detail:

```text
Cart
└── adding an item
    └── invalidates the total cache
```

Technical terminology is appropriate when it belongs to the public contract.

### Hierarchical tests

Decompose and structure tests as a nested tree, each path from root to leaf
reading as a clear behavioural statement.

#### Structure

A path follows the logical order of a test:

```text
<subject>                 # required
└── <context>             # optional
    └── <action>          # optional
        └── <assertion>   # required
```

Where:

- `<subject>`: element under test,  
  e.g. Cart, `<shop-cart>`, checkout button
- `<context>`: test-relevant state of the nearest `<subject>`,  
  e.g. is empty, is stale
- `<action>`: what is done to it by its [user](#behavioural-tests),  
  e.g. adding an item, clicking checkout, a process waking
- `<assertion>`: one claim about the outcome, observable from outside,  
  e.g. shows the item, shows the total

Context and action nodes may be nested, and a subject can contain another
subject. Every node has one of these roles; nodes that merely group tests,
such as method names, do not belong.

An example, with omitted tests marked `...`:

```text
Cart
├── holds items
│   ├── all at full price
│   │   └── checking out
│   │       └── returns a receipt for the sum of the prices
│   ├── including a discounted item
│   │   └── checking out
│   │       └── returns a receipt for the discounted total
│   └── ...
├── is empty
│   ├── adding an item
│   │   ├── shows the item
│   │   ├── shows a running total
│   │   └── ...
│   ├── checkout button
│   │   └── is focused
│   │       └── pressing Enter
│   │           └── shows an empty label
│   └── ...
├── pressing Escape
│   └── closes
├── has a heading
└── ...
```

> Alternative pricing contexts are explicit sibling nodes.

Nested `<subject>` subtrees can often be extracted into their own test files.

#### Review

Review trees against [Structure](#structure) and the following criteria.

##### Single claims

Does each leaf establish one unambiguous behavioural claim?
Tests should indicate at a glance the exact aspect that failed.

✅ One aspect per leaf:

```text
Cart
└── is empty
    └── adding an item
        ├── shows the item
        └── shows a running total
```

❌ Multiple aspects in one leaf:

```text
Cart
└── is empty
    └── adding an item
        └── shows the item and a running total
```

Ambiguity about what failed or under which conditions is the main warning
sign. Other indicators:

- a leaf title joins aspects using `and`, `or`, `also`, `as well as`
- a leaf title hides a context using `when`, `while`, `after`
- a leaf title describes [how, not what](#behavioural-tests),  
  using `by`, `via`, `using`
- a leaf checks independently meaningful outcomes

These words are indicators, not a ban on their use in otherwise clear titles.

##### Readable paths

Does each path read naturally from root to leaf, conveying the subject,
context, action and outcome where applicable?

✅ Clear behavioural statement:

```text
Cart
└── is empty
    └── adding an item
        └── shows the item
```

❌ Unclear behavioural statement:

```text
Cart
└── when empty state
    └── item add
        └── is visible
```

The path need not be a grammatically complete sentence. It should make sense
without reading the test's implementation. Whether it describes the public
contract is a separate [review criterion](#product-specification).

##### Logical order

Do tests communicate the most important aspects first, with details last?

✅ Core behaviour first:

```text
Cart
├── holds items
│   └── checking out
│       └── returns a receipt
├── is empty
│   └── clicking checkout
│       └── shows an empty label
├── pressing Escape
│   └── closes
└── has a heading
```

❌ Details first:

```text
Cart
├── has a heading
├── pressing Escape
│   └── closes
├── is empty
│   └── clicking checkout
│       └── shows an empty label
└── holds items
    └── checking out
        └── returns a receipt
```

Additionally, keep tests cohesive:

- mirror tests sit together, as siblings
- tests along the same axis sit close by

### Test hooks

Test hooks set up the state each test needs and tear it down afterwards.

Test hooks must:

- set up the subjects, contexts and actions of the
  [test tree](#hierarchical-tests), leaving each leaf with its assertions only
- rebuild each leaf's relevant starting state, never adding to leftovers
- reset external state first, such as databases or files
- return or await asynchronous operations

When an assertion must invoke an action to observe its error or rejection,
invoke it inside the assertion rather than in a hook.

```js
t.test('rejects checkout', t =>
  t.assert.throws(() => t.cart.checkout(), EmptyCartError))
```

Dependent steps become nested contexts, not siblings sharing state:

✅ Preceding steps become contexts, rebuilt per leaf:

```text
Checkout
├── is empty
│   └── adding an item
│       └── shows the item
└── holds an item
    ├── entering an address
    │   └── enables payment
    └── has an address
        └── paying
            └── shows a receipt
```

❌ Siblings depend on previous siblings:

```text
Checkout                      # before: open one cart for all
├── adding an item
│   └── shows the item
├── entering an address       # needs the item added above
│   └── enables payment
└── paying                    # needs the address entered above
    └── shows a receipt
```

Each leaf replays the preceding steps through its context hooks.

Expensive setup, e.g. a real OAuth handshake, may be shared if leaves
remain independently executable. Reset test-relevant mutable state before
each leaf.

### Assertions

Assertions check the observable outcome of a test.
Each leaf establishes one behavioural claim, not necessarily through a single
assertion call.

- combine property checks that describe one expected result
- split independently meaningful outcomes into separate leaves

See [Node assertions](#assertions-1) for syntax and comparison semantics.

### Helper functions

Freeform helper functions defined in test files are **banned**.

They scatter setup and checks throughout test files, obscure test flow
and create inconsistent abstractions between files.

❌ Freeform test-file helpers:

```js
const resetDatabase = () => {
  // ...
}

const isPathPolygon = path => {
  // ...
}
```

Keep tests [DAMP, not DRY][damp] as much as possible.

### Module imports

Use relative imports with the full path and extension in root and colocated
tests:

```js
import { envars } from '../envars.js'
```

## Server

Use [`node:test`][node-test] with `t.assert` on Node v26+.

### Running tests

Select test files with explicit globs:

```sh
node --test "test/**/*.test.js" "src/**/test/**/*.test.js"
```

Use only the globs that match the project layout. Bare `node --test` also matches
ordinary JavaScript files under `test/`.

### Hierarchical tests

A [test tree](#hierarchical-tests) maps onto nested subtests:

- the root is a `test`, imported from `node:test`
- every other node is a `t.test`
- subject, context and action setup goes in `t.beforeEach`

Return or await subtest promises so the parent cannot finish before its
children. Return a single subtest directly; await siblings in order.

A subtree of the Cart example, with bodies omitted:

```js
import { test } from 'node:test'

test('Cart', t =>
  t.test('is empty', t => {
    t.beforeEach(() => {
      // ...
    })

    return t.test('adding an item', async t => {
      t.beforeEach(() => {
        // ...
      })

      await t.test('shows the item', t => {
        // ...
      })
      await t.test('shows a running total', t => {
        // ...
      })
    })
  }))
```

### Test context utilities

Prefer the utilities attached to the test context, `t`, over their
module-level analogues:

- `t.assert` over assertions imported from `node:assert`
- `t.mock` over the `mock` export
- `t.before`, `t.beforeEach`, `t.after` and `t.afterEach` over the hook exports

These APIs are tied to the current test. Mocks created through `t.mock`
are restored when that test ends.

### Test hooks

In Node, `t.beforeEach` runs before each applicable descendant test,
including intermediate nodes as well as leaves.

Test hooks set `beforeEach` state on the receiving test context, `t`,
following the [test context idiom](#test-context-utilities).
Keep shared `before` state in a closure variable; child test contexts do
not inherit their parent's custom properties.

The following example assumes `Cart.checkout()` returns a receipt whose
`total` is the sum of the prices, with `apple` and `pear` priced at 50 and 70.
The Cart API and inputs are illustrative throughout.

```js
import { test } from 'node:test'
import Cart from '../src/cart/index.js'

const apple = { name: 'apple', price: 50 }
const pear = { name: 'pear', price: 70 }

test('Cart', t =>
  t.test('holds items', t => {
    t.beforeEach(t => { t.cart = new Cart([apple, pear]) })

    return t.test('checking out', async t => {
      t.beforeEach(async t => {
        t.receipt = await t.cart.checkout()
      })

      return t.test('returns a receipt for the sum of the prices', t =>
        t.assert.strictEqual(t.receipt.total, 120))
    })
  }))
```

Avoid overwriting Node's own test context properties, e.g. `name`, `signal`,
`mock`.

### Assertions

Assertions come from `t.assert` on the test context, which exposes Node's
assertions and counts calls toward `t.plan`. Test files use it without
importing `node:assert`.

Assertion syntax, with the surrounding setup omitted:

```js
t.assert.strictEqual(t.user.name, 'alice')
```

#### Strict assertions

Use strict assertions rather than their legacy, loose analogues.

✅ Detects type mismatches; both assertions fail:

```js
t.assert.strictEqual('30', 30)
t.assert.deepStrictEqual(['30'], [30])
```

❌ Accepts type mismatches; both assertions pass:

```js
t.assert.equal('30', 30)
t.assert.deepEqual(['30'], [30])
```

#### Object properties

Use `partialDeepStrictEqual` for checking several properties of one object
when they describe the same expected result:

✅ Combined property checks, with an exact check of the nested array:

```js
t.assert.partialDeepStrictEqual(t.invoice, {
  customer: 'alice',
  total: 0,
  status: 'draft',
})
t.assert.deepStrictEqual(t.invoice.lines, [])
```

❌ Repeated property checks for the same result:

```js
t.assert.strictEqual(t.invoice.customer, 'alice')
t.assert.strictEqual(t.invoice.total, 0)
t.assert.strictEqual(t.invoice.status, 'draft')
t.assert.deepStrictEqual(t.invoice.lines, [])
```

`partialDeepStrictEqual` compares partially at every level:

```js
t.assert.partialDeepStrictEqual({ lines: [apple] }, { lines: [] })
```

> Passes even though `lines` is not empty.

Use `deepStrictEqual` when nested values must match exactly.

[damp]:
  https://testing.googleblog.com/2019/12/testing-on-toilet-tests-too-dry-make.html
[node-test]: https://nodejs.org/api/test.html
