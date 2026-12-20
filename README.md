# visualize-anything

A Claude skill that turns any source (PDF, Word doc, requirements doc, codebase, architecture description) into an interactive, source-traced map at three zoom levels: **Basic**, **Intermediate**, **Expert**.

- One JSON model, three live views, so the levels never contradict each other.
- Every box cites its source (page, section, file:line) or is drawn dashed as inferred.
- Output is one self-contained HTML file. Scripts need only Node 18+.

Inspired by Archify (verifiable, source-pinned diagrams), reverse-engineering practice (outside-in, verify, mark guesses) and Karpathy's LLM-wiki idea (compile once into a persistent model).

![Intermediate view of a real codebase (karpathy/micrograd), every box cited to a file and line](proofs/micrograd-repo/intermediate.png)

*One model, three zoom levels. Above: the Intermediate view of [karpathy/micrograd](https://github.com/karpathy/micrograd). [Open the live maps](https://raj-mad.github.io/visualize-anything/proofs/).*

## Install
Copy this folder to `~/.claude/skills/visualize-anything/`, or upload it as a skill in Claude.

## Try it
```
node scripts/build.mjs assets/example-model.json demo.html --level 2
```
See `SKILL.md` for the workflow.

## License

MIT, see [LICENSE](LICENSE).

## Proofs

Live maps: https://raj-mad.github.io/visualize-anything/proofs/ . Tested on a real codebase, a real PDF and a real Word doc, with screenshots and source links: see [proofs/](proofs/README.md).

## Related

[legacy-migration-navigator](https://github.com/raj-mad/legacy-migration-navigator): an MCP server and skill that maps a legacy Java monolith and drafts a microservice split, requirements and stories.
