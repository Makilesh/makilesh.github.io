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
| `index.html` | The whole page: the rail (name, intro, navigation), projects, experience, background, contact. All content lives here. |
| `assets/css/main.css` | Design tokens (colour, type scale, spacing) at the top, then components and responsive rules. |
| `assets/js/main.js` | Progressive enhancement: the voice replay, the current-section marker, copy button, print. The page is complete without it. |
| `assets/img/` | Portrait, covers for the featured projects, social card and touch icon. |
| `assets/fonts/` | Archivo variable font (latin subset, self-hosted) and its licence. |
| `404.html` | Not-found page served by GitHub Pages. |
| `resume.pdf` | Résumé linked from the rail and the contact section. |

## Editing content

- **Featured projects.** Each is an `article.project`: a `figure` with the cover and its caption, a `.project-head` (title, kind, links), a `.project-body`, and a "How it works" `<details>` for the full notes. Add `project-wide` for one that takes the full width.
- **Screenshots.** Every screenshot is the project's real interface running on sample data, taken at 2x. Projects with no interface show real output instead: the discharge draft is its compiler's Markdown for an invented patient, and Last Day's table is its server's scan and plan for a made-up organization. Say what the data is in the caption. Half-width covers are captured about 470 px wide so the text stays readable. Full-width ones have a second, narrow capture (`*-narrow.webp`) for phones.
- **Cover colours.** `--evra`, `--redline` and `--tab` in `main.css` are taken from the product on that cover; projects without a look of their own get a chosen colour.
- **Other projects.** One `li.row` each: title, year, link, one or two sentences, details.
- **The voice replay.** Every time in it comes from the markup: `--from`/`--to` on each `.seg` (when a voice speaks) and `.ev-gap` (the measured gaps), and `--at` on the speaker labels. Change a number there and the drawing, the brackets and the no-script fallback all follow.
- **Numbers.** Every figure comes from the linked repository's README, tests or evaluation notes, or from the résumé. Keep it that way when updating them.

## Design notes

- **Who stays, work moves.** On wide windows the rail keeps the name, contact and navigation on screen while the projects scroll. Under 940 px it dissolves, the intro scrolls away and the navigation sticks to the top.
- **The work supplies the colour.** The page is warm dark neutrals; amber marks the current section and the voice agent's measured results.
- **One moving thing.** The voice replay plays once, at real speed, when it comes into view. Under reduced motion, and without script, it is shown whole.

Archivo is licensed under the SIL Open Font License 1.1 (see `assets/fonts/OFL.txt`).
