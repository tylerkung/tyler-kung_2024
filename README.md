# tyler-kung.com

Personal portfolio. A static site — no build step, no dependencies.

## Running locally

```sh
python3 -m http.server 8080
```

Then open <http://localhost:8080>.

## Structure

| Path | |
| --- | --- |
| `index.html` | Homepage |
| `booki/`, `chopped/`, `metadraft/` | Case studies (Chopped is password-gated) |
| `css/styles.css` | Layout, typography, components |
| `css/motion.css` | Motion system — tokens, loader, scroll reveals |
| `js/motion.js` | Load sequence and reveal registration |
| `MOTION.md` | Motion and loading guidelines |

## Notes

- **Edit the CSS directly.** There is no LESS build any more; `styles.css` and
  `motion.css` are hand-authored. See `MOTION.md` for why.
- **No JavaScript libraries.** No jQuery, GSAP, or ScrollMagic — everything is
  vanilla JS and CSS. Please keep it that way.
- **`assets/img/tk-hdr-glow.png` is HDR** (Rec.2100 PQ, `cICP` chunk). Never run
  it through an optimiser; that strips the chunk and silently flattens it.
