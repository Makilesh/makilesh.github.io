# makilesh.github.io

Personal portfolio of Makilesh M, AI/ML engineer. A static site served by GitHub Pages from the root of `main`, with no build step and no dependencies.

## Preview locally

From the repository root, start any static file server:

```sh
python -m http.server 8000
```

Then open <http://localhost:8000>. Opening `index.html` directly from disk also works, except for copy-to-clipboard, which browsers only allow on `http://localhost` or `https://`.

## Structure

| Path | What it is |
| --- | --- |
| `index.html` | The whole page: name and intro, the voice-agent replay, projects, experience, background, contact. All content lives here. |
| `assets/css/main.css` | Design tokens (colour, type scale, spacing) at the top, then components and responsive rules. |
| `assets/js/main.js` | Progressive enhancement: the replay, scroll-spy navigation, mobile menu, the header name, copy buttons. The page is complete without it. |
| `assets/fonts/` | Archivo variable font (latin subset, self-hosted) and its licence. |
| `assets/img/` | Portrait, Tab Amnesty screenshot, social card and touch icon. |
| `404.html` | Not-found page served by GitHub Pages. |
| `resume.pdf` | Résumé linked from the header and the contact section. |

## Editing content

- **Write-ups.** The four featured projects are `article.entry.feature` blocks: what it does, one real example or screenshot, the hardest problem, the results in sentences, then a "How it works" `<details>` with the full notes.
- **Other projects.** One `li.row` each. A row whose year matches the row above gets `row-year-same`, so the year prints once per run of rows.
- **The replay.** The figure under the intro draws one turn with the voice agent. Every time in it comes from the markup: `--from`/`--to` on each `.seg` (when a voice speaks) and on each `.ev-gap` (the measured gaps), and `--at` on the speaker labels. Change a number there and the drawing, the brackets and the no-script fallback all follow.
- **Numbers.** Every figure on the page comes from the linked repository's README, tests or evaluation notes, and the replay's gaps come from the voice engine's measured results. Keep it that way when updating them.
- **Social card.** `assets/img/og-image.jpg` (1200 × 630) is rendered from the same figure, drawn still. If the name line or the timings change, re-render it so link previews match.

## Design notes

- **A person, then the proof.** The name is the headline, with a photo and a two-sentence intro. The one moving thing is evidence: a real-speed replay of one measured turn with the voice agent, in which the speech is drawn and the gaps are measured.
- **Palette:** warm, low-saturation neutrals with off-white text. Amber `#FFB866` marks links in use, measured results and the agent's voice; the caller's voice uses the magma colour map, and those colours appear only in the figure.
- **Type** is Archivo throughout, on one scale from a 14 px caption to the name, the only display size on the page. Headings use its slightly wider widths; body text stays at normal width.
- **One grid below the hero:** a narrow left column for dates, kinds and labels, and a reading column of about 42 rem for everything else, so projects, roles and background line up the same way.
- **The replay** is a canvas of crisp, square cells, 40 rows tall, that plays once when it comes into view and pauses offscreen. Under reduced motion, and without script, it shows the whole turn at once.

Archivo is licensed under the SIL Open Font License 1.1 (see `assets/fonts/OFL.txt`).
