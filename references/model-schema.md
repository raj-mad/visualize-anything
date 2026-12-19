# Model schema (model.json)

```jsonc
{
  "title": "string",
  "summary": "one or two sentences shown under the title",
  "story": ["3-6 plain sentences, happy path, shown at Basic"],
  "groups": [{"id": "core", "label": "Platform services"}],   // swimlanes, drawn at levels 2-3, in this order
  "nodes": [ ...see below... ],
  "edges": [ ...see below... ],
  "notes": {"gaps": [], "risks": [], "questions": []}          // shown at Expert
}
```

## Node

| field | req | meaning |
|---|---|---|
| `id` | yes | unique, short, snake_case |
| `label` | yes | what the box says (≤ 3 words ideal) |
| `level` | yes | 1, 2 or 3: the first level at which it appears |
| `parent` | if level>1 | id of a node exactly ONE level up. Hidden nodes roll up to this parent |
| `kind` | recommended | `actor` `service` `store` `external` `process` `doc` `concept` `risk` (sets color/legend) |
| `group` | optional | group id (swimlane at levels 2-3) |
| `tech` | optional | technology/protocol, second line of the box at levels 2-3 |
| `basic` | level-1 nodes | one plain sentence |
| `detail` | recommended | 1-2 sentences, shown at levels 2-3 |
| `expert` | optional | design decisions / failure modes, shown at level 3 |
| `evidence` | yes unless inferred | `[{"src": "spec.pdf p.4 §3.1" or "src/orders/api.ts:42", "quote": "optional short verbatim"}]` |
| `confidence` | optional | `extracted` (default), `inferred` (deduced from source), `assumed` (a gap-filling guess). Inferred/assumed boxes are dashed |

## Edge

| field | req | meaning |
|---|---|---|
| `from`, `to` | yes | node ids |
| `label` | yes | what flows or happens ("OrderAccepted event") |
| `basic` | for the 4-7 story edges | plainer label used at Basic. **Basic shows only edges that have this**, so rolled-up detail edges don't clutter it |
| `level` | optional | hide this edge below this level when both endpoints are already visible (e.g. 3 = Expert-only detail) |
| `evidence` | optional | same shape as nodes |

## How collapsing works

- At level L, nodes with `level <= L` are drawn. A node that has any visible child is *expanded*: it disappears (its children replace it) and its own edges are dropped.
- An edge touching a hidden node is redrawn to that node's nearest visible ancestor; duplicates merge and their labels join.
- So: **write edges between the deepest (leaf) nodes** and let them roll up. If a node has children, add a child for its own core logic (e.g. `order_core`) and attach edges there; a parent with visible children has no edges of its own.
- Basic shows only edges that have a `basic` label.

## Worked examples

- `assets/example-model.json`: requirements doc to platform map.
- Real repo test: karpathy/micrograd (21 nodes, every node cited to file:line).

Build: `node scripts/build.mjs assets/example-model.json out.html --level 2`
