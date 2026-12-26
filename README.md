# Timak Themes

Five dark themes for the Code tab of the Claude desktop app. Most of them are live scenes that react to your chat: they change as the context fills up, and respond when Claude runs a tool or you click the background.

| Theme | Command | The look |
| --- | --- | --- |
| **Blue** (default) | `/theme-timak-blue` | Navy-to-cobalt gradient, electric-blue accent, serif headings |
| **Orange** | `/theme-timak-orange` | Copper and olive contour hills with rising embers. More rings light up as the context fills |
| **Volt** | `/theme-timak-volt` | Neon blobs melting together on deep violet. They get bigger and faster as the context fills |
| **Sakura** | `/theme-timak-sakura` | An anime-style sky over a hillside city, with falling petals. The time of day follows the context: morning when it's empty, sunset past 75%, a starry night from 90% |
| **Tree** | `/theme-timak-tree` | A tree drawn as a circuit board, always fully grown. As the context fills, more leaves fall, heaps build up beside the message box and the tree sways harder |

| Blue | Orange | Volt |
| --- | --- | --- |
| ![Blue: navy gradient with strings of light](docs/blue.png) | ![Orange: copper and olive glow with contour hills](docs/orange.png) | ![Volt: soft neon glows on deep violet](docs/volt.png) |

| Sakura, day | Sakura, sunset | Sakura, night |
| --- | --- | --- |
| ![Sakura by day](docs/sakura-day.png) | ![Sakura at sunset](docs/sakura-sunset.png) | ![Sakura at night](docs/sakura-night.png) |

| Tree, empty chat | Tree, full chat |
| --- | --- |
| ![Tree with an empty chat](docs/tree-empty.png) | ![Tree with a full chat and a pile of leaves](docs/tree-full.png) |

These pictures show the backgrounds only, drawn from the theme code, without a chat on top. Tree's leaves are added as the app draws them; Volt's moving blobs appear only in the app.

Every theme adds a band above the message box with bars for your 5-hour and weekly limits, then context, then session cost, so you can see usage with the sidebar closed. Sakura also warns at 80% and 90% context.

## Install

Type these in a Claude Code chat:

```
/plugin marketplace add ti-mak/timak-themes
```

```
/plugin install timak-themes@timak-themes
```

Or, if you have the `claude` command in your terminal:

```bash
claude plugin marketplace add ti-mak/timak-themes
```

```bash
claude plugin install timak-themes@timak-themes --scope user
```

Start a new chat afterwards. Timak Blue turns on by itself.

## Use

- Press the theme's name at the end of the bar above the message box to switch without typing, even while Claude is replying. *Make default* sets it for your other chats and new ones.
- `/timak-themes` opens a pane with a live preview of each look. Press one to switch.
- Or switch directly with the commands in the table. They change the chat you're in; *Make default* changes the rest.
- Add a number to preview a theme at that context level, for example `/theme-timak-sakura 90`. Run the command without a number to follow the real context again.

In a terminal, use the commands instead of the pane. The animated backdrops are made for the desktop app.

## Remove

```
/plugin uninstall timak-themes@timak-themes
```

## How it's built

Each look has a colour file and, for the animated ones, a shader that draws the backdrop on the GPU. `hooks/register.tsx` registers the commands and the themes pane. The code is in [`plugins/timak-themes`](plugins/timak-themes).

## Licence

[MIT](LICENSE). Use them, change them, make your own. Made by [Timak](https://github.com/ti-mak).
