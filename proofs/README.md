# Proofs: does it work on real sources?

Three real inputs, three different source types, each mapped at all three levels. Every map has `model.json` (the reusable model) and `map.html` (open the live map from the table below, or download it; it is one self-contained file with a Basic / Intermediate / Expert switch).

The source files are **not** copied into this repo. Each is linked below so you can check the map against the original.

| Source type | Input (link) | Map | What it surfaced |
|---|---|---|---|
| **Codebase** | [karpathy/micrograd](https://github.com/karpathy/micrograd) at commit `7bc720e` (MIT) | [Open live map](https://raj-mad.github.io/visualize-anything/proofs/micrograd-repo/map.html) · [files](micrograd-repo) | No tests for `nn.py`; recursive `build_topo` can hit Python's recursion limit; `.grad` accumulates so a missed `zero_grad()` silently corrupts training |
| **PDF** | [Bitcoin whitepaper](https://bitcoin.org/bitcoin.pdf), 9 pages, sha256 `b1674191a88ec5cd…` | [Open live map](https://raj-mad.github.io/visualize-anything/proofs/bitcoin-whitepaper-pdf/map.html) · [files](bitcoin-whitepaper-pdf) | Peer discovery never specified; difficulty adjustment has no numbers; fees-only incentive is asserted, not shown; light clients can be fooled by a majority attacker |
| **Word doc** | [Maryland DoIT Requirements Document template](https://doit.maryland.gov/MITDP-Oversight/Documents/Requirements.docx), sha256 `6fbc4aca3b7e620b…` | [Open live map](https://raj-mad.github.io/visualize-anything/proofs/maryland-requirements-docx/map.html) · [files](maryland-requirements-docx) | A copy-paste slip in §4.1.2 (heading says Stakeholder 2, text says Stakeholder 1); Table 6 missing from the list of tables; traceability fields marked Optional |

## What to look for in each

**Every box cites its source.** Click a box in `map.html` and the side panel shows the evidence: `file:line` for code, `page + section` for the PDF, section name for the Word doc. Anything the skill had to infer is drawn with a dashed border.

**The three levels are one model.** Basic is 5 to 6 boxes with a plain-language story. Intermediate groups the parts into swimlanes with tech names and labeled flows. Expert adds internals plus gaps, risks and open questions, and shows how many nodes cite the source (19 of 19 for the Word doc, 21 of 21 for micrograd).

**The validator is clean.** `node scripts/build.mjs model.json out.html` reported no warnings for all three: Basic stays under 9 nodes, every edge is labeled, every box has evidence or is marked inferred, and no box is left unconnected at any level.

| | Basic | Intermediate | Expert |
|---|---|---|---|
| micrograd | 5 nodes | 17 | 21 |
| Bitcoin PDF | 5 | 12 | 19 |
| Word doc | 6 | 16 | 19 |

## Screenshots

### Codebase: micrograd
| Basic | Intermediate | Expert |
|---|---|---|
| ![](micrograd-repo/basic.png) | ![](micrograd-repo/intermediate.png) | ![](micrograd-repo/expert.png) |

### PDF: Bitcoin whitepaper
| Basic | Intermediate | Expert |
|---|---|---|
| ![](bitcoin-whitepaper-pdf/basic.png) | ![](bitcoin-whitepaper-pdf/intermediate.png) | ![](bitcoin-whitepaper-pdf/expert.png) |

### Word doc: requirements template
| Basic | Intermediate | Expert |
|---|---|---|
| ![](maryland-requirements-docx/basic.png) | ![](maryland-requirements-docx/intermediate.png) | ![](maryland-requirements-docx/expert.png) |

## Reproduce

```
# codebase
git clone https://github.com/karpathy/micrograd && git -C micrograd checkout 7bc720e
node scripts/extract.mjs micrograd

# PDF: any text extractor that keeps page breaks
pdftotext -layout bitcoin.pdf - 

# Word doc: .docx is a zip; read word/document.xml (paragraph text + heading styles)

# then build a map from a model
node scripts/build.mjs proofs/bitcoin-whitepaper-pdf/model.json map.html --level 2
```

## Honest limits

- The models were written by Claude reading each source, then checked by the validator. The validator checks structure and that claims carry evidence; it cannot prove a claim is true. Spot-check a few evidence links yourself.
- The Word input is a blank template, so its map shows the document's structure and traceability rules, not a real project.
- In dense maps, edge lines overlap and some labels collide (see the Bitcoin Intermediate view).
