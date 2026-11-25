# FoMo project page

Standalone research website for **FoMo: Generative 4D Morphing for Motion Tracking**. The page includes the paper abstract, dual-geometry method overview, paper results, and six interactive reconstructions. Resource links intentionally remain `#` placeholders.

## Preview and build

Requires Node.js 22 and Python 3 for the local server.

```bash
npm ci
npm run build
npm run preview
```

Open `http://localhost:4173`. Serve `dist/` over HTTP(S); opening HTML through `file://` cannot fetch the models. The deployment is static and can also be hosted on GitHub Pages. No model checkpoints or server inference are required.

## Layout

- `dist/index.html`, `style.css`, `app.js`: page, responsive styles, controls.
- `src/viewer.js`: Three.js viewer; `npm run build` emits `dist/viewer.js`.
- `dist/assets/`: paper figures, videos, thumbnails, losslessly gzip-compressed animated GLBs.
- `dist/assets/examples.json`: example provenance, timing, asset paths, and download sizes.
- `scripts/`: offline hero rendering, screenshots, and interaction checks.
- `qa/`: local, ignored rendered frames and test artifacts.

The dark ink, ice blue, and apricot hero uses an offline MP4 of the cat reconstruction. The animation starts at flow time 0.5, resolves into a point cloud, then cycles through vertices, vertices plus edges, and original texture. Mesh rendering contains no filled faces. Each complete representation holds before a single moving diagonal wipe reveals the next. It is not a browser 3D viewer. A still poster supports reduced motion and autoplay restrictions. Click the video or focus it and press Space/Enter to pause or resume; there is no visible playback button.

The interactive section downloads no GLB or Three.js bundle until **Load 3D motion** is clicked. Selecting a different example aborts the pending download and disposes the previous geometry and materials. Each model can be rotated, panned, zoomed, scrubbed, paused, reset, viewed as wireframe, or expanded. Keyboard: focus the viewer, use arrow keys to orbit and `+` / `-` to zoom. The driving video is decoded offline into frame atlases using the same FFmpeg `fps=12` selection as preprocessing. A single integer frame index draws its video frame and seeks the GLB to the corresponding animation key (reference frame excluded) within one browser animation callback. There are no independent media clocks. The shared controls provide playback, exact seeking, and previous/next frame. All six examples have matching extracted and predicted frame counts.

## Example provenance

| Example | Supplied collection folder | Predicted frames | Checkpoint |
| --- | --- | ---: | --- |
| Cat | `cat_step542k_uniform` | 61 | 542k |
| Dragon | `dragon_step542k_uniform_ctx48` | 61 | 542k |
| Dancer | `dancing_woman2_step542k_uniform` | 190 | 542k |
| Scorpion | `scorpion_step542k_uniform` | 61 | 542k |
| Snowboarder | `snowboarder_step468k_uniform` | 25 | 468k |
| Horse | `horse_step468k_dynamic` | 56 | 468k |

All GLBs preserve the supplied geometry, morph targets, textures, and animations. Each contains a reference frame at time zero; interactive playback starts at the first predicted frame, 1/12 s. Assets are compressed losslessly and decompressed in the browser with `DecompressionStream`. Original input clips are retained; interactive playback uses their extracted frame atlases. No weights are included.

Paper figures are converted from the supplied FoMo paper; abstract text is from the active manuscript. The hero composition takes layout inspiration from [Helix4D](https://snap-research.github.io/helix4d/); all displayed research content and cat rendering are FoMo assets.

## Browser validation

```bash
npx playwright install firefox
# Keep npm run preview running in another terminal.
xvfb-run -a npm test
```

On desktop systems with a display, run `npm test` directly. Linux software rendering uses Firefox and Xvfb. Checks cover all six assets, explicit loading, playback, seeking, camera controls, reset, wireframe, error/retry, resource placeholders, expanded paper figures, valid images, and a 390 px mobile layout. Firefox was verified; Safari and Chrome have not been independently verified in this environment.

## Regenerate the hero

Requires Python packages `numpy`, `Pillow`, and `ffmpeg`, plus the browser setup above. Create the temporary render page and bundle:

```bash
node scripts/prepare-render.mjs
xvfb-run -a node scripts/render-hero.mjs
xvfb-run -a node scripts/render-hero.mjs --noise-only
xvfb-run -a node scripts/render-posters.mjs
python3 scripts/compose-hero.py
node scripts/prepare-render.mjs --clean
```

These scripts render the supplied cat GLB at 900×900, 12 fps, without inference. `compose-hero.py` encodes H.264 MP4 with a front-loaded index for streaming. Edit its hold frames and sweep timing to adjust the diagonal transitions.

The manuscript section order is Abstract → Method (one paragraph and overview figure) → Results (main evaluation tables and three directly displayed figures at their natural aspect ratios) → Interactive examples. Figures link to full-size images. There is no closing promotional section.

Regenerate synchronized video frames with `python3 scripts/prepare-video-frames.py` (FFmpeg and Pillow required). The frame alignment checks cover first, middle, last, reverse seeks, and looping for every example.

Playback speed: interactive examples use their original 12 fps (1× speed), preserving every 2D/3D frame pair. The hero retains its 24 fps noise-convergence segment; point-cloud, mesh, texture, and loop reset run at the original 12 fps cadence, encoded as repeated frames in a 24 fps MP4. `fps` records the source sampling rate; `playbackFps` controls interactive playback timing.

The hero contains two motion cycles after noise convergence: points transitioning to mesh edges, then mesh edges transitioning to texture. There is no separate texture-only motion cycle.

## GitHub Pages deployment

Website: https://supramundaner.github.io/testwebsiterepo.github.io/

Push changes to `main` to run `.github/workflows/pages.yml`. It installs the locked build dependencies, rebuilds the Three.js viewer, and deploys `dist/` to GitHub Pages. All asset URLs are relative, including the lazy-loaded viewer, so the site works beneath the repository path.

If GitHub Pages has not been enabled yet, choose **Settings → Pages → Build and deployment → Source → GitHub Actions**, then rerun the deployment workflow. The workflow requests automatic Pages enablement when the repository token has sufficient permission.

The repository includes the website and animated demonstration assets. It contains no model training weights, checkpoints, or inference service.
