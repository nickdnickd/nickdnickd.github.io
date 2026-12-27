# Nick DiPlacido’s portfolio

[nickdnickd.com](https://nickdnickd.com/) is a Hugo site with a portfolio, writing, browser games, and an interactive sound lab. The birds on the homepage play clips from Nick’s March 12, 2026 field recording in Austin, Texas.

This guide is for maintainers. Coding agents should also read [AGENTS.md](AGENTS.md).

## Run it locally

Install Git, Go, and Hugo. Match the Hugo version in [the Pages workflow](.github/workflows/gh-pages.yml), currently **0.164.0**. No npm install is needed. The first build may need network access to download the theme module.

```sh
git clone https://github.com/nickdnickd/nickdnickd.github.io.git
cd nickdnickd.github.io
hugo server --renderToMemory
```

Open [localhost:1313](http://localhost:1313/). Stop the server with Ctrl+C. Hugo resolves HugoTeX through Go modules; no separate theme checkout is needed.

To preview on a phone on the same trusted Wi-Fi, replace the example address with your computer’s LAN IP:

```sh
hugo server --renderToMemory --bind 0.0.0.0 --baseURL http://192.168.1.10:1313/ --port 1313
```

Open that address on the phone. This exposes the preview to the network. Keep drafts on a localhost-only preview.

## Where to edit

| Feature | Start here |
| --- | --- |
| Homepage, bio, experience and project list | [layouts/home.html](layouts/home.html), [assets/portfolio.css](assets/portfolio.css) |
| Sunset, oak and birds | [birdsong.html](layouts/_partials/birdsong.html), [live-oak.html](layouts/_partials/live-oak.html), [flock.html](layouts/_partials/flock.html), [birds.js](assets/birds.js), [birds.css](assets/birds.css) |
| Articles and custom embeds | [content/posts/](content/posts/), [layouts/shortcodes/](layouts/shortcodes/) |
| [Let There Be Sound](https://nickdnickd.com/posts/2018-01-16-let-there-be-sound/#lab) | The post’s `layout: sound` selects [sound.html](layouts/posts/sound.html), which includes [bird-lab.html](layouts/_partials/bird-lab.html), [sound.js](assets/sound.js) and [sound.css](assets/sound.css). |
| [Ride the Maker](https://nickdnickd.com/posts/2026-07-26-ride-the-maker/) | [Post](content/posts/2026-07-26-ride-the-maker.md) → [maker-rider shortcode](layouts/shortcodes/maker-rider.html) → [maker.js](static/js/maker.js), [maker-traverse.js](static/js/maker-traverse.js), [maker-art.js](static/js/maker-art.js), [maker-desert.js](static/js/maker-desert.js), [maker-sound.js](static/js/maker-sound.js), [maker-ride.js](static/js/maker-ride.js) and the [Keep bonus](static/js/maker-flight.js) |
| [Echo Islands](https://nickdnickd.com/periapsis/) and [original Periapsis](https://nickdnickd.com/periapsis/#orbit) | Both use [the Periapsis layout](layouts/periapsis/single.html). The default game loads [static/echo/main.mjs](static/echo/main.mjs). With `#orbit`, the layout loads [stage-world.js](static/js/stage-world.js), [stage.js](static/js/stage.js) and [game.js](static/js/game.js), in that order. |

Hugo minifies and fingerprints the homepage and lab files from `assets/`. It copies `static/` directly to the site root. For example, `static/audio/austin-robin.mp3` is served at `/audio/austin-robin.mp3`. The games use local Three.js builds under `static/js/three/` and `static/js/echo-three/`.

**Periapsis audio:** The layout references `jade-original-base.mp3` and `jade-original-feedback.mp3` in [static/audio/](static/audio/). The current Cinder stage generates sound effects in `stage.js`. The repo also contains [cinder.js](static/js/cinder.js), [port.js](static/js/port.js) and [soundcheck.js](static/js/soundcheck.js). The last of these references `cinder-*.mp3`, but the current `#orbit` route doesn’t load those three scripts.

### Add a post or feature a project

1. Run `hugo new content posts/YYYY-MM-DD-my-post.md` with the actual date and slug. The [default archetype](archetypes/default.md) derives the title from the filename. Remove the date prefix from `title`, check `date`, add a `description` field and write the Markdown body. Preview drafts with `hugo server --renderToMemory -D`.
2. Set `draft: false` when ready. Check `hugo list published` for the resulting URL. The homepage’s **Writing** list picks up published posts automatically, newest first.
3. **Selected work** is curated separately. In [layouts/home.html](layouts/home.html), resolve the page with `site.GetPage`, then add an entry to the project list. Its `art` key must match a file in [layouts/_partials/work/](layouts/_partials/work/). Check the link and grid on a phone and desktop.

## Bird recordings and sound lab

The homepage pairs each bird with a short MP3 and a precomputed WebP spectrogram. The player moves a cursor over the image using the audio clock. The current IDs are `bluebird`, `robin` and `wren` (Eastern Bluebird, American Robin and Carolina Wren). The identifications are based on Merlin and local BirdNET analysis; other sounds can overlap.

To add a recording:

1. Keep the original outside the repository. Choose a clear excerpt, check the species and listen for private conversation. Confirm the clip is approved for public use.
2. Export a matching pair to `static/audio/austin-<id>.mp3` and `.webp`. Generate the image **from the final clip**, with time increasing rightward and 0–8 kHz from bottom to top. For example, with FFmpeg and WebP support, replace the input, timestamp, duration and `example` ID below:

   ```sh
   ffmpeg -n -ss 00:00:06 -t 3.5 -i "/path/to/recording.wav" \
     -map_metadata -1 -ac 1 -ar 24000 -b:a 96k static/audio/austin-example.mp3
   ffmpeg -n -i static/audio/austin-example.mp3 \
     -lavfi "showspectrumpic=s=640x160:legend=0:stop=8000:scale=log:drange=58:color=viridis" \
     -frames:v 1 static/audio/austin-example.webp
   ```

   This is a starting point, not an exact reproduction of the current clips’ filtering or color palette. The original processing scripts are not part of this repository.

3. In `flock.html`, add the ID and display name and adjust the species-specific SVG conditionals (tail, wing bars, eyebrow and bill). Set the species color variables in `birds.css`. In `birds.js`, extend the initial perch preferences and takeoff delays for the new bird. The recording date and location currently appear in both the partial and the script; use per-clip metadata if they differ.
4. Play the clip, switch birds mid-call and check the label, image, cursor and replay control. Check that birds still land above text and on the oak’s `data-roost` points.

The **sound lab** opens with the American Robin. Its selector in [bird-lab.html](layouts/_partials/bird-lab.html) lists all three Austin clips with starting frequency bands in Hz, plus a labeled synthetic demo. Visitors can also open files locally in the browser (60 MiB per file). The lab processes excerpts of up to eight seconds. Compare a fixed frequency band with a hand-drawn selection that follows a call through time. Both tools use the actual audio, so overlapping sounds can still come through together.

The robin example in [sound.js](assets/sound.js) stores pairs of milliseconds and Hz for each stroke. If replacing that MP3, retrace its calls or remove the `data-robin` attribute from the recording option. Check drawing, undo, clear, zoom, and Original / Traced calls / Remainder on both desktop and mobile.

## Verify and publish

Build into a fresh directory to avoid stale files. The workflow runs the same minified build into `public/`. Git ignores `public/`, `resources/` and `.hugo_build.lock` at the repository root.

```sh
preview_dir=$(mktemp -d)
hugo --minify --destination "$preview_dir"
git status --short
```

Run all Ride the Maker tests from the repository root with Node.js 22.7+ using `node --test tests/*.test.mjs`. They cover the crossing, hunter-seeker timing, crumbling ledges, spice, ride hazards, dives and Keep landing limits. No server is needed for these tests. Check script syntax with `for file in static/js/maker*.js tests/*.test.mjs; do node --check "$file" || break; done`. There is no separate formatter or linter.

In the browser, check that the thumper waits for input and that holding Hook sets the hooks and rolls the worm. Finish the ride and check Replay. Open the Keep bonus from the start and finish screens, retry a missed landing and return to the desert.

There is no automated browser test suite. Check the affected pages using the [smoke tests](AGENTS.md#verification) before publishing. A successful Hugo build does not exercise JavaScript, audio or WebGL.

**Pushing to `main` publishes the site.** Pull requests run the build without deploying. After review, push only the intended commit or merge the approved PR. Watch [GitHub Actions](https://github.com/nickdnickd/nickdnickd.github.io/actions) for both stages:

1. `github pages` builds Hugo and publishes the output to `gh-pages`.
2. `pages-build-deployment` serves that output through GitHub Pages.

Check the changed pages and media on [nickdnickd.com](https://nickdnickd.com/) after both finish. The domain is set in [config.toml](config.toml) and [static/CNAME](static/CNAME). Do not edit the generated branch by hand.

## Troubleshooting

- **Theme missing or inconsistent:** check `go version` and `hugo mod graph`. The import in [config.toml](config.toml) should resolve to the HugoTeX version pinned in [go.mod](go.mod). Run `go mod download` to fetch the pinned dependencies and `go mod verify` to check the module cache.
- **Post missing:** check `hugo list drafts`, its publication date and the distinction between Writing and Selected work.
- **Game or media missing:** open the Hugo URL, not a template via `file://`. Check the browser console, failed requests and filename case. Echo Islands needs WebGL 2; the original game is available at `/periapsis/#orbit`.
- **Old version still visible:** check the deployed commit and both Actions runs, then refresh without cache. For static game modules, inspect the versioned imports as well as the entry script.
