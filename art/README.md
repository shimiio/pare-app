# Art

Source files for the pixel art. They are not served; exported images go to `frontend/public/sprites/`.

| Source | Export | Used for |
| --- | --- | --- |
| `pare.aseprite` | `frontend/public/sprites/pare.png` (12×12) | Logo in the app (`components/ui/Logo.tsx`), and the favicon |

## The pear

A pear with part of its peel cut away, the peel coming off in a strip. "Pare" sounds like
"pear", and to pare means to cut the skin off fruit, or to cut something down: here, your
spending.

## Rules for the sprites

- **Scale by whole numbers only.** A 12×12 sprite is shown at 24, 36, 48 px, never 30. Otherwise
  some sprite pixels get more screen pixels than others and the edges blur. `Logo` takes a
  `scale` for this, and the `.pixelated` class keeps the browser from smoothing the image.
- **Favicon:** browsers show it at 16 and 32 px, which 12 does not divide. So
  `frontend/public/favicon.svg` puts the 12×12 pear on a 16×16 canvas with a 2 px margin.
  After changing the pear, rebuild the favicon from the PNG the same way.
- **Animations:** export the frames from Aseprite as one horizontal strip
  (File → Export Sprite Sheet → Horizontal Strip) into `frontend/public/sprites/`. CSS plays
  them with `steps()`, so no JavaScript is needed.
- **Colors:** the app palette comes from this sprite (`--color-pear`, `--color-peel`,
  `--color-stem`, … in `frontend/src/styles/index.css`). If a sprite color changes, change
  the token too.
