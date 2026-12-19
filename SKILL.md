---
name: visualize-anything
description: Turn any source — a PDF, Word doc, requirements doc/PRD, spec, codebase, repo, API, database schema, config, meeting notes, or an architecture/technical description — into an interactive, source-traced visual map with three zoom levels (Basic, Intermediate, Expert). Use this whenever the user asks to visualize, diagram, map, "draw", explain visually, reverse-engineer, "make sense of", onboard onto, or get the big picture of ANY document, system, or codebase, even if they never say "diagram". Also use for "how does this repo work", "architecture of X", "turn this spec into a picture", "ELI5 this system", or "what's actually going on in this doc". Produces one self-contained HTML file plus a reusable JSON model.
---

# Visualize Anything

Turn messy source material into a map a person can actually understand, at the depth they need.

The approach borrows three ideas:

- **Archify** — read the real source, don't free-draw from imagination. Every box points back to evidence (file:line, page, quote), and a deterministic renderer draws it, so the picture can be checked.
- **Reverse engineering** — work outside-in: inventory, entry points, boundaries, flows, then verify. Mark what you *inferred* separately from what the source *says*.
- **Karpathy's "LLM wiki" pattern** — compile the raw source *once* into a persistent intermediate (here: a JSON model) instead of re-deriving it on every question; raw sources stay untouched, and the model can be updated incrementally. His other habit worth copying: build understanding from the simplest working core upward, and be honest that the model extracts while the human does the understanding.

## The one idea: one model, three zoom levels

Don't draw three diagrams. Build **one model** where every node has a `level` and a `parent`. Basic is the model collapsed to its top layer; Expert is fully expanded. The viewer lets the reader switch live. This guarantees the three views never contradict each other.

| Level | Reader | Shows | Budget |
|---|---|---|---|
| **1 Basic** | newcomer, exec, "ELI5" | 5–7 boxes, plain words, a 3–6 step story, no jargon | ≤ 9 nodes |
| **2 Intermediate** | engineer/PM joining the project | groups/swimlanes, real component names + tech, labeled data flows, source citations | ≤ 30 nodes |
| **3 Expert** | owner, reviewer, auditor | everything: internals, async paths, stores, failure modes, assumptions, gaps/conflicts in the source, risks, open questions, traceability stats | no cap, but every node cited or flagged |

Details and writing rules per level: `references/levels.md`. Read it before writing the model.

## Workflow

1. **Ingest.** Get the text out with evidence markers (page, section, file:line).
   - Directory/repo: `node scripts/extract.mjs <dir>` — file tree, manifests, entry points, import edges, infra files.
   - Text/markdown/HTML/code file: `node scripts/extract.mjs <file>` (adds line numbers).
   - PDF / DOCX / PPTX / XLSX: use whichever PDF/Word/etc. skill or tool the session offers, and keep page/section numbers — they become your evidence. Read `references/sources.md` for per-format extraction advice and what to look for in each document type.
   - If the source is huge, skim structure first (headings, tree), then read the parts that carry the architecture. Say what you did not read.
2. **Pick the diagram question.** Ask what the picture should answer: *what are the parts* (architecture), *what happens in what order* (flow), *who needs what* (requirements → components), *what depends on what* (dependency/data model), *what is this concept made of* (concept map). If the user's request is ambiguous, choose the most useful one and say so; don't interrogate. See `references/sources.md` §"Choosing the shape".
3. **Extract into the model** (`references/model-schema.md`). Work outside-in: actors and external systems first, then major containers, then internals. For each node write the **three text layers**: `basic` (a sentence a 12-year-old follows), `detail` (what it does + tech), `expert` (design decisions, failure modes, quirks). Attach `evidence` to everything that comes from the source. Mark `confidence: "inferred"` for what you deduced and `"assumed"` for guesses to fill a gap. Edges say *what flows* ("OrderAccepted event", "SQL read"), never just "uses".
4. **Build and validate.**
   `node scripts/build.mjs model.json out.html --level 2`
   It fails on broken references and warns when Basic is too big, edges are unlabeled, or claims have no evidence. Fix warnings; they are the quality bar.
5. **Look at it.** Open the HTML (browser tool if available) and check all three levels: is Basic understandable in 10 seconds? Do Intermediate groups make sense? Does Expert surface gaps? Tangled edges usually mean a missing grouping or a node at the wrong level.
6. **Deliver.** Give the user the HTML (default level 2 unless they asked for a level), keep `model.json` next to it, and summarize in chat: the one-paragraph story, the 2–3 most interesting findings (gaps, conflicts, risks), and what you inferred rather than read. If the session can publish artifacts and the user is sharing it, publish the HTML.

## Rules that keep the output trustworthy

- **Cite or confess.** Every node/edge from the source gets `evidence`; everything else is `inferred` or `assumed`. The viewer draws those dashed so readers know where the map is a guess. A confident-looking diagram built on guesses is worse than no diagram.
- **Write edges between the deepest nodes; they roll up on their own.** An edge touching a hidden node is redrawn to its nearest visible ancestor, and duplicates merge. So write `neuron -> closures` once and Intermediate/Basic get the coarser version for free. Edges attached to a node that is *expanded* (it has visible children) are dropped, so if you add children to a node, give it a child that carries its core logic and attach edges to that. Put `basic` on the 4-7 edges that tell the main story; Basic shows only those. `build.mjs` warns when a level leaves a box with no edges.
- **Basic must stand alone.** No forward references to Intermediate concepts, no acronyms unexplained. Test: could someone who has never seen the source retell it from the Basic view?
- **Expert earns its keep through what the source doesn't say.** Gaps, contradictions between sections, missing failure handling, undefined owners, unstated assumptions. Put them in `notes.gaps / risks / questions`. Don't pad Expert with trivia.
- **Surface conflicts, don't smooth them.** If page 3 says one thing and page 9 another, record both in evidence and `notes.gaps`.
- **Stay in scope of what was read.** For code, never claim runtime behavior you only guessed from names — mark `inferred`.
- **Small beats complete.** If you're past ~30 nodes at level 2, push detail to level 3 or split into two models (one per bounded area) and say so.

## Files

- `scripts/build.mjs` — validate model, emit the interactive HTML (zero dependencies; needs Node).
- `scripts/extract.mjs` — repo/text scanner for evidence-marked input.
- `assets/template.html` — the viewer (SVG, auto-layout, swimlane groups, hover tracing, search, click-for-source panel, level switch). Edit only to restyle.
- `assets/example-model.json` — a complete worked example (requirements doc → platform map). Copy its structure.
- `references/levels.md` — what belongs at each level and how to word it.
- `references/model-schema.md` — every field of the JSON model.
- `references/sources.md` — per-source extraction + reverse-engineering playbook + choosing the shape.
