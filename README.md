# Steno practice

Drills, free writing and a live paper tape for learning [Lapwing](https://lapwing.aerick.ca) steno theory. One static page, no account, progress stays in the browser (export and import as JSON).

## Input

The app uses the best input it can get:

1. **Typed text.** Works everywhere, with Plover or on-board translation. Drills check the text.
2. **Local helper.** For Firefox and Zen. A small program reads the keyboard and passes its strokes to the page.
3. **WebHID.** Chrome, Edge and Chromium read the keyboard directly. Press **Connect Uni**.

With 2 and 3 the app sees every stroke, so it can show a real tape, name the wrong keys and compare your outlines with shorter ones. Both read the paper tape events of the [Javelin](https://github.com/jthlim/javelin-steno) firmware. The keyboard picture is The Uni v4.

## Build

    python3 build.py        # writes dist/

Open the file directly or host it. Pushing to `main` deploys it to GitHub Pages (set Pages to "GitHub Actions" in the repository settings).

The hosted build is a PWA: it can be installed and works offline. Open copies look for a new deployment every minute and reload by themselves once no round is open and nothing was typed for 20 seconds. `python3 build.py FILE.html` writes a single file without these parts.

## Helper (Linux)

    python3 build.py && python3 helper/uni-helper.py

Then open <http://localhost:8321>. To use the hosted page with it, name its address: `--allow-origin https://name.github.io`.

The helper listens on this computer only and refuses every other site. It opens the keyboard only while the app is open, and stores nothing.

On NixOS, as a flake input:

    imports = [ inputs.steno-practice.nixosModules.default ];
    services.uni-helper = {
      enable = true;
      allowOrigins = [ "https://name.github.io" ];
    };

The module also adds the udev rule that Chromium needs.

## Data

`data/` is generated from the book and its dictionary:

    python3 tools/drills.py path/to/lapwing-for-beginners path/to/lapwing-base.json data/lw.json
    python3 tools/briefs.py path/to/lapwing-base.json data/lw.json data/briefs.json

## Tests

    npm i playwright && python3 build.py && node test/app.mjs && node test/helper.mjs && node test/update.mjs

## Licence

GPL v3, see `LICENSE`. The drills, sentences and briefs come from [Lapwing for Beginners](https://github.com/aerickt/lapwing-for-beginners) by Aerick (GPL v3). The dictionary data comes from [plover-lapwing-aio](https://github.com/aerickt/plover-lapwing-aio) by Aerick (MIT, see `data/LICENSE-lapwing-dictionary.txt`).
