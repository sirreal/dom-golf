# DOM Golf

Play nine holes of HTML golf. Trim each HTML fragment without changing the DOM it produces. Your score is the fragment's UTF-8 byte count. Best shots are stored in your browser.

Open `site/index.html` to play offline. Spacefast publishes the `site/` directory using the settings in `sf.jsonc`.

## Tests

Run `npm ci` and `npm test` from `tests/`. The tests use installed Chrome by default. Set `BROWSER` to `firefox` or `webkit` to use a Playwright browser, or set `BROWSER_PATH` to select an executable.
