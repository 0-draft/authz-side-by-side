<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/0-draft/.github/main/images/marks/authz-side-by-side-dark.png"><img alt="" src="https://raw.githubusercontent.com/0-draft/.github/main/images/marks/authz-side-by-side-light.png" width="96"></picture>

# Authz Side by Side

A web page that gives Cedar, OPA / Rego, Casbin and ReBAC (Zanzibar) the same authorization rules and shows where their answers differ. A fifth engine adds OpenFGA-style conditions to the ReBAC model.

Live site: <https://0-draft.github.io/authz-side-by-side/>

It is written for engineers who have never studied authorization. Everything runs in the browser; there is no backend.

## What it shows

Rules are added one at a time:

| Stage | Requirement added                       | What it forces                             |
| ----- | --------------------------------------- | ------------------------------------------ |
| 1     | The owner can edit                      | A single comparison. No engine needed yet. |
| 2     | Folder admins can edit too              | The decision must traverse a relationship. |
| 3     | Editing only during business hours      | Request-time context enters the decision.  |
| 4     | Public documents are viewable by anyone | A resource attribute enters the decision.  |

At stage 3 the classic ReBAC model stops agreeing with the others: `check(user, relation, object)` has no argument that can carry a time of day. The fifth engine closes the gap with a conditional tuple.

You can also edit the Rego policy on the page and see which decisions change.

The tests run every request the scenario can produce through every engine. They fail if any engine other than classic ReBAC disagrees.

The two ReBAC engines are teaching reimplementations, not OpenFGA. [docs/design.md](docs/design.md) covers how each engine runs, how the rules are translated for it, and a Casbin naming constraint (role definitions must start at `g`).

## Running it

The Rego engine is OPA compiled to `js/wasm`, so building it needs Go. The module is about 40 MB and is not committed.

```bash
npm install
npm run build:wasm   # requires Go; writes public/rego.wasm + wasm_exec.js
npm run dev
npm test             # compare the engines
npm run lint
npm run typecheck
npm run build
```

Issues and pull requests are welcome.

## Licence

MIT

The portraits of alice, bob and carol in `src/assets/avatars/` are [Open Peeps](https://www.openpeeps.com/) by Pablo Stanley (CC0 1.0), exported through [DiceBear](https://www.dicebear.com/).
