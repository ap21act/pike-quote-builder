# Pike Textiles sample-book quote prototype

A prototype Configure-Price-Quote tool for Pike Textiles. A designer describes a sample-book order
(fabrics, colours, number of books, date required) and the app calculates a quote from pricing
data and rules that are kept separate from the screen.

Work in progress. To run the prototype and its tests, see [`prototype/README.md`](prototype/README.md).
[![CI](https://github.com/ap21act/pike-quote-builder/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ap21act/pike-quote-builder/actions/workflows/ci.yml)
Live demo: https://pike-quote-builder.vercel.app (a prototype: the rates are estimates, and your changes
stay in your own browser). Code: https://github.com/ap21act/pike-quote-builder

All rights reserved: you may read and run this code, not reuse it.

## Folders

| Path | What it holds |
|------|---------------|
| `prototype/` | The working prototype: a Next.js app whose prices and rules are JSON files in `prototype/data/`, read by the pricing engine in `prototype/lib/engine/`, with unit and browser tests |
| `docs/diagrams/erd.dbml` | The data model, in DBML for dbdiagram.io |
| `docs/diagrams/*.mmd` | Mermaid diagrams (flow and architecture) and their rendered PNGs |
| `docs/ui/` | The UI sketch: six screens as PNGs to print, the HTML they are drawn from, and every prompt sent to Google Stitch |
| `docs/decisions.md` | Design decisions and why they were made |
| `docs/ai-disclosure.md` | AI tools used and every prompt |
| `docs/drafts/` | Earlier versions kept for reference |
| `scripts/render-diagrams.sh` | Renders every diagram to PNG, locally and for free |
