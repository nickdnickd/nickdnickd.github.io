# Working on nickdnickd.com

These instructions apply to the Hugo site in this repository. Read [README.md](README.md) for setup, source paths, recording preparation and deployment. Use the site’s own templates and assets as the source of truth.

## Start here

- Check `git status --short --branch` and review existing diffs, including staged changes. Preserve unrelated work and untracked files. Do not reset the checkout or update dependencies as incidental cleanup.
- Match the request. For a review or fact-check, report findings and propose edits. For a local preview, do not publish. If asked to review a draft together, leave changes uncommitted unless explicitly told otherwise.
- Keep the change scoped to the requested feature. This is a static Hugo site with plain CSS, JavaScript and local game modules. No frontend package installation is needed.

## Editorial and design choices

- Preserve Nick’s first-person voice and original blog wording. For factual corrections, quote the relevant line, explain the issue, cite the evidence and suggest the smallest useful edit. Apply prose changes only when requested.
- Keep the introduction high-level. Put employer and role details in Experience. Never invent accomplishments, dates, measurements or species identifications.
- Keep the portfolio readable first. Use the Austin birds and stationary oak as quiet details. Keep links and headings clear, respect reduced motion and retain the pause control. Test touch, keyboard focus and narrow screens.
- Start sound only from user interaction. Use approved, authentic clips for homepage birds. Label synthetic examples in the lab and keep user-selected audio processing in the browser.
- Treat the repository and published assets as public. Keep résumés, original WAVs, reference photos, precise location metadata and personal paths out of commits. Use reviewed excerpts and matching spectrograms only.

## Implementation notes

- Edit the homepage in `layouts/home.html` and its partials. Preserve published URLs, including `#lab` and `#orbit`. Check `site.GetPage` references before renaming any content.
- The homepage and sound lab share `assets/portfolio.css`. Check both if changing shared styles. Keep the bird player’s MP3 and WebP basenames identical. When adding a fourth bird, account for the three-entry timing and perch arrays in `assets/birds.js`.
- Game files in `static/` are not fingerprinted. When changing a versioned asset, bump its `?v=` where it’s referenced, including any versioned parent that imports it. Check `layouts/shortcodes/maker-rider.html` → `static/js/maker.js` → art and flight modules, and `layouts/periapsis/single.html` → stylesheets and `static/echo/main.mjs` → `music.mjs`.
- Override HugoTeX in the site’s own layouts. Manage the theme through Hugo’s Go module import in `config.toml`. For upgrades, review `go.mod` and `go.sum` together and check `hugo mod graph`. Keep vendored Three.js licenses intact.
- Build into a temporary directory and stage explicit paths. Keep the ignored Hugo output and local state (`public/`, `resources/`, `.hugo_build.lock`) out of commits.

## Verification

Run the [production build](README.md#verify-and-publish) for site changes. Run `git diff --check` and inspect new files separately. When Node is available, run `node --check` once per changed script in `assets/*.js`, `static/js/*.js` and `static/echo/*.mjs` (for example, `node --check static/echo/main.mjs`).

Test the affected rows in a browser at desktop and phone widths:

| Area | What to verify |
| --- | --- |
| Homepage | Check navigation, project links and writing order. Scroll past the hero; birds should reach usable perches without blocking links. Check pause and reduced motion. |
| Bird player | Select each bird by tap or keyboard. Check species, audio, synchronized image and cursor. Switch clips, pause, replay and dismiss with Escape. |
| Sound lab | Open the demo and a local recording. Change excerpts, drag the band, compare Original / Keep / Remove, then reset and stop. Check for unexpected uploads. |
| Ride the Maker | Check the crossing, thumper, manual hooks, rotation, dives, sietch finish and separate Keep bonus. Test Space, arrows and held touch controls. |
| Periapsis | Load both `/periapsis/` and `/periapsis/#orbit` directly. Test movement and sound after a user gesture in each. |

## Handoff and publishing

- Report what changed, checks performed, what remains untested and whether the result is local, committed, pushed or live. Do not claim real-device testing from a resized browser.
- Commit or push only when authorized. A commit request alone does not authorize a push. Before publishing, check the remote branch, intended diff and staged files. Never force-push or manually deploy around the workflow.
- A push to `main` triggers publication. Verify both Actions stages and the actual public pages before calling it live. If blocked, report the failing step and link to the run.
