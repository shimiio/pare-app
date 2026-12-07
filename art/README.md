# Art

Source files for the pixel art. They are not served; exported images go to `frontend/public/sprites/`.

| Source | Export | Used for |
| --- | --- | --- |
| `peeled-24px.aseprite` | `peeled-24px.png` (24×24) | Logo in the app (`components/ui/Logo.tsx`) |
| `pear-animation.aseprite` | `pear-animation.png` (7 frames of 24×24) | Loading, 404, no subscriptions and "why a pear?" (`components/ui/PearAnimation.tsx`) |
| `pear-16px.aseprite` | `pear-16px.png` (16×16) | Favicon and emails, both redrawn from its pixels |
| `pear-24px.aseprite` | `pear-24px.png` (24×24) | The whole pear, first frame of the animation; not used on its own |
| `pare.aseprite` | none | The first 12×12 logo, no longer used |

## The pear

A pear with part of its peel cut away. The peel hanging off in a strip is only in the animation:
standing still and small, it looked like a worm. "Pare" sounds like
"pear", and to pare means to cut the skin off fruit, or to cut something down: here, your
spending.

## Rules for the sprites

- **Scale by whole numbers only.** A 24×24 sprite is shown at 24, 48, 72 px, never 36. Otherwise
  some sprite pixels get more screen pixels than others and the edges blur. `Logo` takes a
  `scale` for this, and the `.pixelated` class keeps the browser from smoothing the image.
- **Favicon:** browsers show it at 16 and 32 px, which 24 does not fit, so it
  has its own 16×16 pear. After changing it, redraw `frontend/public/favicon.svg` and `Pear16`
  in the backend's `EmailLayout.cs` from the PNG.
- **Animations:** export the frames from Aseprite as one horizontal strip
  (File → Export Sprite Sheet → Horizontal Strip) into `frontend/public/sprites/`. CSS plays
  them frame by frame, so no JavaScript is needed. Save the JSON data next to the source:
  the frame durations in `index.css` come from it.
- **Colors:** the app palette comes from this sprite (`--color-pear`, `--color-peel`,
  `--color-stem`, … in `frontend/src/styles/index.css`). If a sprite color changes, change
  the token too.
