# Launch Campaign: After Effects build

`build_launch_campaign.jsx` builds the 10-second "Many Leads ≠ Many Clients" animation in After Effects, in the Aerchain palette.

## Run it
1. Install the **Inter** font (Medium, SemiBold, Bold). Without it, AE substitutes another font.
2. Open After Effects 2022 or newer and start a new project.
3. Choose **File > Scripts > Run Script File…** and select `build_launch_campaign.jsx`.
4. Open `MAIN_Launch_Campaign` and press space to preview. The comp is already in the Render Queue.

## What it builds
| Comp | Main-timeline time | Contents |
|---|---|---|
| S1_Button | 0.00–3.30 | Glow orb morphs into the "Launch Campaign" pill, cursor click, 9 dashboard cards fly in |
| Light Beam (layer) | 2.85–3.27 | Beam wipe into the light scene |
| S2_Leads | 3.00–5.10 | 16 background bubbles and 3 hero avatars, paper-plane cursor |
| S3_Statement | 4.80–7.05 | Typewriter "Many Leads ≠ Many Clients" pill (the pill width follows the text) |
| S4_CPL | 6.90–10.13 | 3D headline, chart line draw-on, "Generated Leads" card, dolly out with side cards |
| Avatar | — | Reusable avatar icon precomp |

Palette: `#EE5A29` accent, `#15161B` ink, `#0B0B0B` black, `#F0EEEA` paper, `#33343A` borders, `#B9B9C2` secondary text, `#1F9D55` up-trend.

## Polish to do in AE
- **"CPLs" in bold:** select those letters in the `Headline` layer (S4) and set them to Inter Bold.
- **Logos:** `Tile Meta` and `Tile Google` in S1 hold text placeholders. Swap in logo files, or remove the tiles.
- **Glow:** add Deep Glow or AE's Glow to the `Button` (S1) and `Pill Glow` (S3) layers for the bloom in the original.
- **Easing:** the curves are generic ease-out and easy ease. Adjust them in the Graph Editor to match the original's snap.
- **Sound:** the original has no audio. Suggested cues: click at 1.6s, whoosh at 2.9s, soft pops at 3.1–3.5s, typing ticks at 5.0–6.0s.

## MP4 render (code version)
`launch_campaign_aerchain.mp4` (1920×1080, 30fps, 10.13s, silent) is rendered from `render/anim.html`. All of its motion was measured from the reference video frame by frame (`render/track*.py`) and replayed from those samples. The AE script still uses the earlier estimated timing, because After Effects can't run in the cloud container. To re-render it:
`NODE_PATH=$(npm root -g) node render/render.js full out.mp4` (needs Playwright, Chromium, ffmpeg and the Inter font).
