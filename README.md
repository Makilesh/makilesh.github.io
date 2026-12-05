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
| `index.html` | The whole page: hero, selected work, experience, toolkit, background, contact. All content lives here. |
| `assets/css/main.css` | Design tokens (colour, type scale, spacing) at the top, then components and responsive rules. |
| `assets/js/main.js` | Progressive enhancement: the hero signal, scroll-spy navigation, mobile menu, case-study dialog, project filter, copy buttons. The page is complete without it. |
| `assets/fonts/` | Archivo variable font (latin subset, self-hosted) and its licence. |
| `assets/img/` | Portrait, project screenshot, social card and touch icon. |
| `404.html` | Not-found page served by GitHub Pages. |
| `resume.pdf` | Résumé linked from the header and the contact section. |

## Editing content

- **Projects.** Each project is an element with `data-project` and an `id`. The text shown in its "How it works" dialog is the hidden `.project-details` block inside it, so the summary and the full case study sit side by side in the HTML.
- **More projects list.** Rows use `data-tags` (`voice`, `rag`, `agents`, `apps`, `ml`) for the filter. The counts on the filter buttons are computed automatically.
- **Numbers.** Every metric on the page comes from the linked repository's own tests or evaluation notes. Keep it that way when updating them.
- **Social card.** `assets/img/og-image.jpg` (1200 × 630) was rendered from the same signal component as the hero. If the headline changes, re-render it so link previews match.

## Design notes

- **Palette:** warm, low-saturation neutrals with off-white text, and amber `#FFB866` only for actions and measured results. The magma colour map's violets and roses appear only in the hero signal.
- **Type** is Archivo throughout, on one scale (17 px body up to a 68 px display size shared by the hero and the closing line). Headings use its wider widths (112–115 %) and body text stays at normal width.
- **The hero signal** is a procedural speech spectrogram drawn on a canvas as a grid of crisp, square cells, 40 rows tall. It passes through four stages that mirror the systems on the page: Listen (raw spectrogram), Retrieve (chunked and quantized), Reason (only the strongest chunks kept) and Respond (re-synthesized as clean harmonics). It pauses offscreen and in background tabs, and it renders a single still frame when the visitor prefers reduced motion.
- **One grammar below the fold:** the hero's hairline stage rules separate the projects, turn loops and lists; pipeline nodes are cells of the signal; tags of every kind are plain comma-separated text.

Archivo is licensed under the SIL Open Font License 1.1 (see `assets/fonts/OFL.txt`).
