# DOM Golf

Play 64 holes of HTML golf. Trim each HTML fragment without changing the DOM it produces. Your score is the fragment's UTF-8 byte count. Select the course name below the landscape to switch courses.

The game saves your edits, best shots and last hole on each course in local storage. It imports earlier Island Nine scores. Reopen the same site in the same browser profile to continue. Changing domains or clearing site data starts a separate game. If storage is blocked, progress lasts until you leave the page.

**Reset** returns to the starting HTML. **Restore best shot** replaces an edit with your shortest successful shot for that hole.

| Course | Holes | Focus |
| --- | ---: | --- |
| Island Nine | 9 | HTML essentials |
| The Back Nine | 9 | Combinations of parsing rules |
| Foster Island | 9 | Table construction and foster parenting |
| The Adoption Agency | 9 | Misnested formatting and reconstruction |
| Foreign Territory | 9 | SVG and MathML integration points |
| Character Country | 9 | Character references and Unicode |
| The Quirks Course | 9 | Quirks mode and legacy elements |
| The Nineteenth Hole | 1 | A bonus challenge combining several rules |

Each hole compares the DOM of two fragments parsed inside a detached `div`. The Quirks Course uses a document without a doctype. All other courses use standards mode. Replay parses each prefix in the same mode as the hole.

Open `site/index.html` to play offline. Spacefast publishes the `site/` directory using the settings in `sf.jsonc`.

## Scorecards

After your first successful shot, open **Scorecard → Share scorecard**. Add an optional player name and save the PNG, or share it directly in browsers that support file sharing. The card shows your best score for each hole. Totals and par cover the holes you completed. **Copy score** copies a completed course as text.

The game creates the image locally. It excludes solutions and does not save the player name. The embedded handwriting font is [Caveat](https://github.com/googlefonts/caveat) from `@fontsource/caveat` 5.3.1 (`caveat-latin-600-normal.woff2`), licensed under the [SIL Open Font License](site/Caveat-OFL.txt).

## Link previews

The four-second Open Graph video shows a shot on Island Nine. Its first frame is the PNG preview. Playing the game never loads either file.

After changing the logo, Island Nine landscape or tagline, run `npm ci` and `node share.js` from `tests/` to regenerate the PNG, MP4 and favicon. The script requires Chrome and FFmpeg with the `libx264` encoder.

## Tests

Run `npm ci` and `npm test` from `tests/`. The tests use installed Chrome by default. Set `BROWSER` to `firefox` or `webkit` to use a Playwright browser, or set `BROWSER_PATH` to select an executable.
