# Steno practice

**Open the app: <https://nilscc.github.io/steno-practice/>**

Drills and a live paper tape for learning [Lapwing](https://lapwing.aerick.ca) steno theory. One static page, no account. Progress stays in the browser, can be exported and imported as JSON, and can be kept in a private GitHub repo.

## Word order

Drills go through their words in book order or as an even shuffle. The even shuffle is random, but the app counts the turns of every word in every exercise and takes the words with the fewest first, so all come up equally often. A missed word comes back in the next rounds until it was written right twice in a row. Such words take at most about a third of a round.

## Daily practice

Set a daily goal in minutes or words on the Practice page (10 minutes at first). **Start** gives rounds from what you pick: everything read so far, only the briefs, or one chapter or section. Only chapters ticked as read are used. The sections take turns, and words missed lately come first. Sections with mistakes come up more often, up to three times as often as normal. Each practice day without a mistake makes a section rarer, down to a fifth of normal but never out. A section that was not practised for 14 days is back to normal.

Words of all other drills count towards the goal too. In the touch drills every finished answer counts as a word. They are not part of the summary of mistakes, because their chords belong to no section. A pause counts for 30 seconds at most, and a skipped word does not count as a word. Each day keeps the goal it had, so a new goal does not change the streak. With progress in a GitHub repo, practice from several devices adds up.

Once the goal is reached, a summary lists the mistakes of the day per chapter with the missed words. It names a section as worth another look if at least 3 words and a fifth of all its words were missed within 7 days, one of them today. Review drills are not part of it.

## Touch drills

Single chords for the phone, on big on-screen keys and without a steno keyboard: left hand, vowels, right hand, and homophone conflicts. Tap or swipe the keys, or hold a chord and lift. After a wrong chord the app names the word it would have written. The numbers are part of the progress and its sync. Progress copied from the earlier separate Steno drills app loads with **Load backup** on the Progress page.

## Input

The app uses the best input it can get:

1. **Typed text.** Works everywhere, with Plover or on-board translation. Drills check the text.
2. **Local helper.** For Firefox and Zen. A small program reads the keyboard and passes its strokes to the page.
3. **WebHID.** Chrome, Edge and Chromium read the keyboard directly. Press **Connect Uni**.

With 2 and 3 the app sees every stroke, so it can show a real tape in a sidebar beside every page, and name the wrong keys. Both read the paper tape events of the [Javelin](https://github.com/jthlim/javelin-steno) firmware. The keyboard picture is The Uni v4.

Hints while you write anywhere are the job of the separate [overlay](https://github.com/nilscc/steno).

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

The helper listens on this computer only and refuses every other site. It opens the keyboard only while the app is open, and stores nothing. The page cannot send commands to the keyboard through it.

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
    python3 tools/parts.py path/to/lapwing-base.json data/parts.txt
    python3 tools/touch.py path/to/lapwing-for-beginners path/to/lapwing-base.json data/lw.json data/touch.json

`tools/words.py` makes the word list of the overlay and is not used here.

## Tests

    npm i playwright && python3 build.py && node test/app.mjs && node test/daily.mjs && node test/touch.mjs && node test/helper.mjs && node test/update.mjs && node test/github.mjs

## Licence

GPL v3, see `LICENSE`. The drills, sentences and briefs come from [Lapwing for Beginners](https://github.com/aerickt/lapwing-for-beginners) by Aerick (GPL v3). The dictionary data comes from [plover-lapwing-aio](https://github.com/aerickt/plover-lapwing-aio) by Aerick (MIT, see `data/LICENSE-lapwing-dictionary.txt`).
