# 02: Reactive variables

**Shows:** variables as a getter, re-running on change, aborting the request before, dropping late answers, no
request for equal values, `effectScope()` outside a component.

```bash
npm run build && npm run examples -- 02
```

| Variables given as | Re-runs when |
|---|---|
| a getter `() => ({ id: props.id })` | anything the getter reads changes |
| a ref `ref({ id: 1 })` | the ref or anything inside it changes |
| a reactive object | any property changes |
| a plain object `{ id: 1 }` | never (a constant) |

The composable compares the variables as JSON: changing a value back and forth before the watcher runs, or setting
the same value, sends nothing.
