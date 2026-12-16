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
| `docs/requirements.md` | Task 1: the list of potential requirements, each with its priority, where it comes from, and whether the prototype does it |
| `docs/architecture.md` | Tasks 2 and 5: both architecture diagrams, how the rules and costing data are kept apart from the screens, and how that would work at scale |
| `docs/diagrams/erd.dbml` | The data model, in DBML for dbdiagram.io |
| `docs/diagrams/architecture-*.mmd` | The architecture in two views, in Mermaid, each with its rendered PNG: the prototype as built (`architecture-prototype`) and a proposed design at scale (`architecture-at-scale`) |
| `docs/ui/` | The UI sketch: the 13 screens the app was built from, as PNGs to print, the HTML they are drawn from, and the prompts Claude sent to Google Stitch on 14 Dec |
| `docs/decisions.md` | Design decisions and why they were made |
| `docs/ai-disclosure.md` | AI tools used and every prompt |
| `scripts/render-diagrams.sh` | Renders every diagram to PNG, locally and for free |
