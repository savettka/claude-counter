# Claude Counter

A minimal browser extension that shows token count, cache timer, and usage bars on claude.ai.

> **Modified version.** This is a modified copy of [she-llac/claude-counter](https://github.com/she-llac/claude-counter) v0.4.2, released under the MIT licence. It fixes the layout after the late-2026 claude.ai redesign.
>
> Changes in 0.5.x:
> - The usage row sits inside the input box again, on home, project and chat pages, and re-attaches itself if claude.ai re-renders.
> - Pace colours: each bar turns green, amber or red depending on whether usage is ahead of the time gone in the window.
> - A solid, readable tooltip, with only one shown at a time.
> - The row wraps in a narrow input box, so Session and Weekly no longer overlap.
> - Bigger, lighter row text.
> - 0.5.4: finds the input box when claude.ai adds extra wrapper layers (fixes the row dropping below the box, including in incognito chats).
> - 0.5.5: in a narrow input box, the row switches to two tidy lines (text left, bars right, bars the same width) instead of a ragged wrap.
> - 0.5.6: the Stop button shown while a reply streams no longer covers the end of the weekly text. The row now keeps clear of any button at its right end, not only Send.
> - 0.5.7: in the compact input box (the `+` and mic buttons on the same line as the text), the usage row no longer covers the `+` button. The row now gets its own line, with the buttons below it.
> - 0.6.0: seven themes for the empty gap between the `+` and mic buttons in the compact input box: Sakura cat, Night owl, Autumn fox, Winter penguin, Ocean jellyfish, Pixel slime and Neon meter (or Off). Each is an original animated scene; the mascot walks the gap and its face follows session usage (happy under 50%, focused, sweating from 80%, dizzy from 95%). Pick one by clicking the Claude Counter icon in the toolbar; open claude.ai tabs switch straight away. Needs the `storage` permission to remember the choice. Nothing in the gap blocks clicks, and animation stops when the system asks for reduced motion.
> - 0.6.1: the mascot now walks the whole gap and back. Before, the scene restarted every second, so it never got far. At each end it stops, and a speech bubble pops up with your session % and a line for its mood (all good, pace yourself, getting close!, nearly out!). Then it turns and walks back. Hover over the mascot to pause it and see the bubble. Click it to make it jump and show session and weekly usage. Clicking the mascot never refreshes usage.
> - 0.6.2: two new Angel themes. Angel blush: "Angel" in a plum italic serif on a blush strip, between two rose-gold wings, with a small halo and a drifting feather. Angel ivory: "Angel" pressed into ivory card with a gold halo and a soft passing light. Their accent turns amber from 80% session use and red from 95%. Both fonts are bundled inside the extension (SIL Open Font License), so nothing loads from the web.
>
> Download the ready-to-install zip from [Releases](../../releases). In Chrome or Brave, open `chrome://extensions` (or `brave://extensions`), turn on Developer mode, and drag the zip in. Remove any older version first.

## Screenshots

Usage row inside the input box:

![Usage row inside the input box](docs/usage-row.png)

Narrow input box: two aligned lines:

![Usage row on two lines in a narrow input box](docs/usage-row-narrow.png)

Hover tooltip with pace hint:

![Tooltip showing usage, time gone and pace](docs/tooltip.png)

Input box themes (0.6.0), shown in the gap between `+` and the mic in the compact input box. Each scene is animated, and the mascot's face changes with session usage (happy, focused, sweating, dizzy):

![The seven input box themes: Sakura cat, Night owl, Autumn fox, Winter penguin, Ocean jellyfish, Pixel slime and Neon meter](docs/themes.png)

Pick a theme by clicking the Claude Counter icon in the browser toolbar:

<img src="docs/theme-picker.png" width="320" alt="Theme picker popup with a live preview of each theme and an Off option">

Screenshots taken on a local test page that loads the extension's own theme code.

## Features

- **Token count** — Approximate token count for the current conversation, with a mini progress bar against the 200k context limit
- **Cache timer** — Countdown showing how long the conversation remains cached (cheaper to continue)
- **Usage bars** — Session (5-hour) and weekly (7-day) usage from Claude's native API, with progress bars and reset countdowns (more accurate than the rounded /usage page)

## Installation

**Chrome / Edge / Brave / Chromium**

1. Download the latest `claude-counter-X.Y.Z.zip` from [Releases](../../releases/latest)
2. Go to `chrome://extensions` (or `brave://extensions`, `edge://extensions`) and enable **Developer mode**
3. Remove any older version of Claude Counter, then drag and drop the zip onto the page

**Firefox and userscript**

This modified version is released for Chromium browsers only. The Firefox add-on and the userscript are available from the original project: [she-llac/claude-counter](https://github.com/she-llac/claude-counter). They do not include the fixes listed above.

## How it works

- Intercepts Claude's API responses to read conversation data and usage info
- Uses a vendored tokenizer (`o200k_base`) for approximate token counting
- Uses Claude’s `/usage` plus live SSE `message_limit` data; the SSE provides exact, unrounded utilization fractions, so the progress bars are more accurate than the rounded percentages shown on Claude’s native /usage page
- Watches for DOM changes to inject UI elements as you navigate

## Privacy

- All data stays local — no external servers, no tracking
- Reads your `lastActiveOrg` cookie to query Claude's `/usage` endpoint
- Makes requests only to `claude.ai`

## Credits

- Token counting via [gpt-tokenizer](https://github.com/niieani/gpt-tokenizer) (MIT)
- Inspired by [Claude Usage Tracker](https://github.com/lugia19/Claude-Usage-Extension) by lugia19

## License

MIT
