# timak-themes

Five dark brand looks for the Claude desktop app's Code tab, built from Timak's own design tokens.

- **Timak Blue** (`/theme-timak-blue`): the PSI Median Runner look. A deep navy-to-cobalt gradient backdrop, #4d8dff electric-blue accent, serif headings.
- **Timak Orange** (`/theme-timak-orange`): the portfolio's dark mode, now with a live "Copper Field" backdrop. Copper contour hills (top right) and olive ones (bottom left) with embers rising between them. More rings light up, the copper glow grows and more embers rise as the chat's context fills; past 75% it warms toward amber. It dims while Claude works, the corner glow swells once at each tool call, and clicking the bare background sends out a copper ripple. `/theme-timak-orange 80` previews it at 80%.

- **Timak Volt** (`/theme-timak-volt`): loud neon on deep violet. Hot pink, lime, cyan, violet and amber blobs melt together on the GPU. More blobs, bigger and faster, as the context fills; they churn and dim while Claude works, get a kick at each tool call, and rush to wherever you click on the bare background before drifting home. Pink speech-bubble messages for you, lime-edged ones for Claude. `/theme-timak-volt 80` previews it at 80%.

- **Timak Sakura** (`/theme-timak-sakura`): an original anime-style sky over a hillside city with a cherry tree and falling petals. The time of day is the chat's context: morning at 0%, a pink and gold afternoon around half, sunset with the city lights on past 75%, a starry night from 90%. A toast warns at 80% and 90% context. Clicks throw a burst of petals; tool calls send a gust.

- **Timak Tree** (`/theme-timak-tree`): a tree drawn as a circuit board, in the data tree colours of Timak's portfolio homepage, always fully grown, at the left, with faint circuit lines over the whole window behind it and a dark overlay on top, darker still behind the chat, so text stays readable. As the context fills, more leaves fall (two dozen at an empty chat, 120 when it's full), heaps of them build up on both sides of the message box, and the tree sways harder. It dims while Claude works, and holds still under Reduce Motion. Replies, command output and your own messages sit on solid cards, whatever the Mac's Increase Contrast setting; a message with pictures keeps the app's own bubble inside its card. Light runs along its traces and a slow glow drifts through them. `/theme-timak-tree 80` previews it at 80%.

**Usage band (every look).** A band above the message box shows the 5-hour limit (with the reset time) and the weekly limit, each with a slim bar (a 12-cell text bar in the terminal), then context with the same bar, then the session cost. The bars take the colours of the theme you're on, and turn red from 90%.

**Smooth:** every scene follows the context a point at a time as the chat fills, and its animations carry on through each change instead of starting over.

**The switcher in the band:** the button at the end of the usage band names the theme that is on. It opens a row of all five; a press changes this chat at once, with nothing sent, so a reply under way goes on. *Make default* gives the theme to every chat that has none of its own: new ones at once, open ones at their next message. *Previews* opens the pane. (App only.)

**Switching:** `/timak-themes` opens a Themes pane with a live preview of each look; press one to switch. In the terminal the pane lists them by name.

The last theme you pick is remembered across sessions. Timak Blue is the default.
