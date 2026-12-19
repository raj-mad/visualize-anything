# The three levels

Each level answers a different question. Write the levels in this order: Basic first (forces you to find the core), then Expert (everything), then Intermediate (the useful middle).

## Level 1 — Basic: "What is this, in one breath?"

Question answered: *What does this thing do, and who/what is involved?*

- 5–7 nodes. Actors, the thing itself (often one box), and the 1–3 outside systems that matter.
- `label`: plain nouns ("Customer", "Order Platform"). No acronyms unless the audience already says them.
- `basic`: one sentence, concrete, no jargon: "Handles card payments so we never touch card numbers."
- Edge `basic` label: a verb phrase a non-engineer says ("takes payment", "tells them to cook").
- `story`: 3–6 sentences narrating the happy path end to end. This is the single most valuable thing in Basic; write it as if explaining to a friend.
- No tech names, no protocols, no stores, no error paths.
- Test: close the source, read only Basic, retell the system. If you can't, a node is missing or the words are too abstract.

Karpathy-style discipline: start from the smallest version that is already *true*, like a minimal working core, then layer detail on it. Nothing at Basic should later turn out to be wrong, only incomplete.

## Level 2 — Intermediate: "How is it put together?"

Question answered: *What are the parts, what are they built from, and what flows between them?*

- Expand each Basic box that deserves it into 2–6 children (`parent` = that Basic node). Not every Basic node must expand (actors usually don't).
- Use `groups` (swimlanes): clients, services, data, third parties, or layers of the source's own vocabulary.
- `tech`: the real technology or protocol if the source says so ("PostgreSQL", "REST + OAuth").
- Edges: name what flows ("OrderAccepted event", "SQL read", "nightly CSV export"). Parent-level edges from Basic disappear when expanded, so re-create the flows between the children.
- `detail`: what it does and what it owns, in 1–2 sentences.
- `evidence`: required for anything the source states.
- Cap ~30 nodes. If larger, move less central things to level 3.

## Level 3 — Expert: "Where will this break, and what's missing?"

Question answered: *What would a skeptical senior reviewer want to know?*

- Add the internals Intermediate skipped: queues, caches, retries, auth hops, background workers, migrations, feature flags.
- `expert` text: design decisions and consequences, failure modes, concurrency/ordering hazards, security boundaries, performance ceilings, coupling.
- `notes.gaps`: what the source never specifies or says inconsistently (with section refs).
- `notes.risks`: concrete, each tied to a node or flow.
- `notes.questions`: things only a human/owner can answer.
- Use `confidence: "assumed"` for components you had to add because the behavior requires them (e.g. an idempotency store implied by webhook retries). Say why in `expert`.
- Don't pad. If a node adds nothing a reviewer would act on, leave it out.

## Wording cheat sheet

| Bad | Good |
|---|---|
| "Backend" | "Order Service" (or "Order Platform" at Basic) |
| edge "uses" | "reads menu prices" |
| "Handles business logic" | "Owns the order lifecycle: created → paid → accepted → delivered" |
| risk "may be slow" | "Single DB is a throughput ceiling at the §6 lunch-rush load" |
