# Design

## Translating the rules

The scenario in `src/core/scenario.ts` refers to no engine. Each adapter in `src/engines/` projects it into the engine's own form: Cedar policies and entities, a Rego module and data document, a Casbin model and policy table, or a set of Zanzibar relationship tuples.

The engines do not share an input model. Cedar takes a fixed `(principal, action, resource, context)` tuple, Rego takes arbitrary JSON, Casbin takes a variable-length tuple matched by an expression, and Zanzibar takes `(user, relation, object)`, with no place for an attribute condition.

## How each engine runs in the browser

| Engine             | How it evaluates                                                       |
| ------------------ | ---------------------------------------------------------------------- |
| Cedar              | Official `@cedar-policy/cedar-wasm` bindings                           |
| OPA / Rego         | OPA compiled to `js/wasm`, so policies are compiled and evaluated live |
| Casbin             | `casbin`, the TypeScript implementation, runs directly                 |
| ReBAC              | A teaching reimplementation of the Zanzibar check algorithm            |
| ReBAC + Conditions | The same reimplementation, with conditional tuples and `and`           |

The ReBAC engines cover relation rewrites, tuple-to-userset traversal, intersection and conditional tuples. The interface labels them as reimplementations.

## ReBAC with conditions

The fifth engine keeps the classic model's relationships for the grant and adds one OpenFGA-style conditional tuple per document, intersected with it:

```text
define within_hours: [user:* with business_hours]
define editor: (owner or admin from parent) and within_hours

condition business_hours(hour: int) {
  hour >= 9 && hour < 18
}
```

Relationships decide who may edit. The condition is evaluated against the request context at check time and decides when. With it, the ReBAC model agrees with Cedar, Rego and Casbin on every request.

The site rates this rule as possible but forced, because a condition can only hang off a tuple. The business-hours rule is about the request, so every document needs a placeholder tuple that only carries the condition.

OpenFGA enabled conditional tuples by default in v1.4.0 (December 2023). SpiceDB shipped the same mechanism earlier, as experimental caveats in v1.14.0 (November 2022). A conditional tuple checked without the context it needs is reported as an error, as OpenFGA does.

## Checking the projections

A differential harness enumerates every request the scenario can produce and runs all of them through every engine. A disagreement is either a bug in a projection or a real difference between engines.

- Cedar, Rego, Casbin and ReBAC with conditions must agree on every request at every stage. Only classic ReBAC may differ.
- The business-hours window is also checked directly at 08, 09, 17 and 18, because agreement alone would miss a window that every engine got wrong in the same way.
- Each engine declares which rules it can express, and a test compares the declaration with the measured behaviour.

## What the page draws

- The walkthrough shows the payload each evaluator passes to its engine, from `wire()`. A request field is drawn falling away only when changing it leaves that payload unchanged.
- The lab opens at stage 3, the first stage where the engines disagree, and compares them at every hour of the day.
- The takeaways that name engines are computed from `wire()` and the declared support table.
- Each production case cites its source, and a test checks that its "Play this" moment depends on the rule the case is about.

## Casbin role definitions

Casbin numbers role definitions consecutively from `g`, and `loadSection` stops at the first missing index. A model that declares `g2` without also declaring `g` therefore never registers the grouping at all, and the matcher ends up calling a function that was never installed. Go Casbin contains the same loop, so this is a naming constraint rather than an implementation defect. It was reported upstream against the Go implementation in 2018 and closed as the expected convention, with the maintainer noting that supporting arbitrary names would be a reasonable improvement. Only one grouping is needed here, so it is named `g`.
