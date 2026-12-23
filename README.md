# Steno practice

**Open the app: <https://nilscc.github.io/steno-practice/>**

Drills, free writing and a live paper tape for learning [Lapwing](https://lapwing.aerick.ca) steno theory. One static page, no account. Progress stays in the browser, can be exported and imported as JSON, and can be kept in a private GitHub repo.

## Touch drills

Single chords for the phone, on big on-screen keys and without a steno keyboard: left hand, vowels, right hand, and homophone conflicts. Tap or swipe the keys, or hold a chord and lift. The numbers are part of the progress and its sync. Progress copied from the earlier separate Steno drills app loads with **Load backup** on the Progress page.

## Input

The app uses the best input it can get:

1. **Typed text.** Works everywhere, with Plover or on-board translation. Drills check the text.
2. **Local helper.** For Firefox and Zen. A small program reads the keyboard and passes its strokes to the page.
3. **WebHID.** Chrome, Edge and Chromium read the keyboard directly. Press **Connect Uni**.

With 2 and 3 the app sees every stroke, so it can show a real tape in a sidebar beside every page, name the wrong keys and compare your outlines with shorter ones. Both read the paper tape events of the [Javelin](https://github.com/jthlim/javelin-steno) firmware. The keyboard picture is The Uni v4.

In Free writing the sidebar suggests outlines on every undo, moves on to others when the same word comes out again, and looks up words you fingerspell or type. Words that needed a lookup are counted and can be drilled. A word without an outline can get a free one, saved in the user dictionary on the Uni.

## Progress in a GitHub repo

Optional, on the Progress page. Make a private repo, then a [fine-grained token](https://github.com/settings/personal-access-tokens/new) for only that repo with Contents set to read and write, and paste both into the app once per browser. After each round the app merges its progress with `progress.json` in that repo and commits it. The browser copy is always saved first, so nothing is lost offline or without a token.

The token is stored in the browser for the site's address and sent only to `api.github.com`. Other pages under the same `github.io` name share that storage, so do not host code there that you do not trust.

## Build

    python3 build.py        # writes dist/

Open the file directly or host it. Pushing to `main` deploys it to GitHub Pages (set Pages to "GitHub Actions" in the repository settings).

The hosted build is a PWA: it can be installed and works offline. Open copies look for a new deployment every minute and reload by themselves once no round is open and nothing was typed for 20 seconds. `python3 build.py FILE.html` writes a single file without these parts.

## Helper (Linux)

    python3 build.py && python3 helper/uni-helper.py

Then open <http://localhost:8321>. To use the hosted page with it, name its address: `--allow-origin https://name.github.io`.

The helper listens on this computer only and refuses every other site. It opens the keyboard only while the app is open, and stores nothing. The app can look up words and outlines through it and save a new outline to the keyboard's user dictionary, nothing else.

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
    python3 tools/words.py path/to/lapwing-base.json data/lw.json data/words.txt    # needs pip install wordfreq
    python3 tools/parts.py path/to/lapwing-base.json data/lw.json data/briefs.json data/words.txt data/parts.txt
    python3 tools/touch.py path/to/lapwing-for-beginners path/to/lapwing-base.json data/lw.json data/touch.json

## Tests

    npm i playwright && python3 build.py && node test/app.mjs && node test/touch.mjs && node test/helper.mjs && node test/update.mjs && node test/github.mjs

## Licence

GPL v3, see `LICENSE`. The drills, sentences and briefs come from [Lapwing for Beginners](https://github.com/aerickt/lapwing-for-beginners) by Aerick (GPL v3). The dictionary data comes from [plover-lapwing-aio](https://github.com/aerickt/plover-lapwing-aio) by Aerick (MIT, see `data/LICENSE-lapwing-dictionary.txt`). `data/words.txt` is sorted by word frequency from [wordfreq](https://github.com/rspeer/wordfreq) by Robyn Speer (data CC BY-SA 4.0).
