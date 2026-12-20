# Nick DiPlacido’s portfolio

[nickdnickd.com](https://nickdnickd.com/) is a Hugo site with a portfolio, writing, browser games, and an interactive sound lab. The birds on the homepage play clips from Nick’s March 12, 2026 field recording in Austin, Texas.

This guide is for maintainers. Coding agents should also read [AGENTS.md](AGENTS.md).

## Run it locally

Install Git, Go, and Hugo. Match the Hugo version in [the Pages workflow](.github/workflows/gh-pages.yml), currently **0.164.0**. No npm install is needed. The first build may need network access to download the theme module.

```sh
git clone --recurse-submodules https://github.com/nickdnickd/nickdnickd.github.io.git
cd nickdnickd.github.io
hugo server --renderToMemory
```

Open [localhost:1313](http://localhost:1313/). Stop the server with Ctrl+C. For an existing clone, run `git submodule update --init --recursive` from the repository root before starting Hugo.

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
| [Ride the Maker](https://nickdnickd.com/posts/2026-07-26-ride-the-maker/) | [Post](content/posts/2026-07-26-ride-the-maker.md) → [maker-rider shortcode](layouts/shortcodes/maker-rider.html) → [maker.js](static/js/maker.js), [maker-art.js](static/js/maker-art.js) and [maker-flight.js](static/js/maker-flight.js) |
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

The **sound lab** starts with a labeled synthetic example. Visitors can open their own files locally in the browser. The limit is 60 MiB per file (shown as “60 MB” in the error message). The lab processes eight-second excerpts and lets listeners keep or remove a frequency band. A filter cannot distinguish sources that share the same frequencies.

## Verify and publish

Build into a fresh directory so generated files stay out of Git. The workflow runs the same minified build into `public/`, which is **not** ignored locally.

```sh
preview_dir=$(mktemp -d)
hugo --minify --destination "$preview_dir"
git status --short
```

There is no automated browser test suite. Check the affected pages using the [smoke tests](AGENTS.md#verification) before publishing. A successful Hugo build does not exercise JavaScript, audio or WebGL.

**Pushing to `main` publishes the site.** Pull requests run the build without deploying. After review, push only the intended commit or merge the approved PR. Watch [GitHub Actions](https://github.com/nickdnickd/nickdnickd.github.io/actions) for both stages:

1. `github pages` builds Hugo and publishes the output to `gh-pages`.
2. `pages-build-deployment` serves that output through GitHub Pages.

Check the changed pages and media on [nickdnickd.com](https://nickdnickd.com/) after both finish. The domain is set in [config.toml](config.toml) and [static/CNAME](static/CNAME). Do not edit the generated branch by hand.

## Troubleshooting

- **Theme missing or inconsistent:** check `git submodule status` and `hugo mod graph`. HugoTeX is referenced both as a submodule and a Go module. The submodule commit and the revision in [go.mod](go.mod) should agree. Restore the pinned submodule with `git submodule update --init --recursive` on a clean checkout. Avoid `--remote` unless intentionally upgrading.
- **Post missing:** check `hugo list drafts`, its publication date and the distinction between Writing and Selected work.
- **Game or media missing:** open the Hugo URL, not a template via `file://`. Check the browser console, failed requests and filename case. Echo Islands needs WebGL 2; the original game is available at `/periapsis/#orbit`.
- **Old version still visible:** check the deployed commit and both Actions runs, then refresh without cache. For static game modules, inspect the versioned imports as well as the entry script.
