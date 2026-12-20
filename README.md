# DOM Golf

Play 64 holes of HTML golf. Trim each HTML fragment without changing the DOM it produces. Your score is the fragment's UTF-8 byte count. Select the course name below the landscape to switch courses. Your browser saves your best shots and last hole on each course, including any earlier Island Nine scores.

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

## Tests

Run `npm ci` and `npm test` from `tests/`. The tests use installed Chrome by default. Set `BROWSER` to `firefox` or `webkit` to use a Playwright browser, or set `BROWSER_PATH` to select an executable.
