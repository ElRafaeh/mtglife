# MTG Life

**English** · [Español](README.es.md)

A life counter for Magic: The Gathering, built for Commander, that turns a
jailbroken Kindle into the scoreboard at the centre of the table. E-ink in the
middle, every player's panel rotated towards their seat, and a battery that lasts
for weeks.

<img src="docs/screenshots/en/board.png" alt="Four-player board" width="720">

> The screenshots were taken in a desktop browser at 1648 × 1236. The interface
> scales to the screen size, so it looks the same on the device apart from the font.

## Features

### Board

- 2 to 6 players, with a starting life of 40, 30 or 20.
- Tap the left half of your panel to lose 1 life and the right half to gain 1.
  The `−5` and `+5` buttons sit in the bottom row.
- The running change (`−2`, `+7`…) shows under your life total for a few seconds,
  so you can check what you just entered at a glance.
- Each panel shows its player's counters: poison, commander tax, monarch and
  initiative.
- A player dies at 0 life, 10 poison counters or 21 damage from a single commander.
  Their panel turns grey with a skull.

### Tables

Every player count comes with several layouts: seats at the top, at the bottom and
on the sides. Each panel is rotated to face whoever sits on that side.

<img src="docs/screenshots/en/layouts.png" alt="Players and table layout picker" width="720">

This is a six-player table with two players on the sides, one of them eliminated:

<img src="docs/screenshots/en/six.png" alt="Six-player table with side seats" width="720">

### Commander damage

Tap **Commander** on your panel. The whole table turns to face you: your panel
shows your life, and the others show the damage each opponent's commander has dealt
to you. Damage you enter is also taken off your life. **+ Partner** gives an
opponent two commanders, each tracked separately.

<img src="docs/screenshots/en/commander.png" alt="Commander damage mode" width="720">

### More counters

The **More** button opens the player's sheet, rotated towards them: poison,
commander tax (in steps of 2), monarch, initiative, partner and eliminated.

<img src="docs/screenshots/en/more.png" alt="A player's More sheet" width="720">

### Menu

The round button in the centre of the table opens the menu. Swiping down also opens
it, and swiping up closes it.

<img src="docs/screenshots/en/menu.png" alt="Menu open" width="720">

- **Restart** asks for confirmation, starts a new game and picks who goes first.
- **Random** has a d20, a d6, a coin and the who-goes-first draw, which lights up
  panels around the table until it stops on one.
- **Settings** changes players and table, starting life, landscape or portrait,
  whether the top row is rotated towards the players sitting opposite, and the
  language.
- **Exit** closes the app.

<img src="docs/screenshots/en/random.png" alt="Random screen" width="720">

The game saves itself: if you close the app or the Kindle switches off, it picks up
where you left it.

### Language

The app comes in English and Spanish. Switch it from the menu, under **Settings**,
with the **Language / Idioma** row. The choice is saved with the game.

<img src="docs/screenshots/en/settings.png" alt="Settings, with the language row" width="720">

## Requirements

- A jailbroken Kindle. It is developed and tested on the 2022 basic Kindle
  (11th generation, 6-inch screen). Everything is drawn relative to the screen
  size, so it should work on other models, but none has been tested.
- Support for *scriptlets*: the `.sh` files in the `documents` folder that show up
  in the library as if they were books. The Universal Hotfix installed alongside
  the jailbreak adds it.
- [KOReader](https://github.com/koreader/koreader) installed in `/mnt/us/koreader`.
  It is only needed for full screen; without it the app works, but with the system
  bars on top. The reason is explained below.

## Installation

There is nothing to install on your computer: seven files get copied to the Kindle.
Download or clone this repository and plug the Kindle in over USB.

### By hand, on any system

1. Create a folder called `mtglife` at the root of the Kindle and copy the contents
   of `app/` into it. On the device it has to end up at `/mnt/us/mtglife`, with
   `index.html` and `config.xml` directly inside.
2. Copy `MTGLife.sh` into the Kindle's `documents` folder.
3. Eject the Kindle. **MTG Life** shows up in the library with its icon.
4. Open it like a book.

You can drag the files across in a file manager or use the terminal.

### Linux and macOS, from the terminal

From the repository folder, replacing `KINDLE` with wherever yours is mounted:

```sh
KINDLE="/media/$USER/Kindle"      # on macOS usually /Volumes/Kindle
mkdir -p "$KINDLE/mtglife"
cp app/* "$KINDLE/mtglife/"
cp MTGLife.sh "$KINDLE/documents/"
sync
```

Then eject it from the system before unplugging the cable.

### Windows, with the script

`tools/deploy.ps1` makes those same copies. If the Kindle is not on `D:`, pass its
letter with `-Drive`:

```powershell
.\tools\deploy.ps1
.\tools\deploy.ps1 -Drive E:
```

### Notes

The paths are written inside `MTGLife.sh` and `app/fullscreen.sh`. To use a
different folder, change `APP_DIR` in both.

If you clone the repository on Windows, the scripts must keep their LF line endings
or the Kindle will not run them. `.gitattributes` already enforces this.

### What the launcher does

`MTGLife.sh` does four things every time you open it:

1. Registers the app in `/var/local/appreg.db` under the id `com.local.mtglife`, so
   the Kindle's application manager knows how to open it with `mesquite`, its web
   app engine.
2. Stops the previous instance and clears its cache, so the latest version of the
   files is always loaded.
3. Starts the app.
4. Runs `fullscreen.sh` in the background to remove the system bars.

### Updating

Replace the files in `/mnt/us/mtglife` with the ones in `app/` (or run `deploy.ps1`
again) and reopen the app. Since the launcher clears the cache, nothing needs
restarting. The boot screen shows the version number (`MTG Life v27…`), which is
handy for confirming the new one loaded.

### Uninstalling

Delete the `mtglife` folder and `documents/MTGLife.sh`. To remove the registration
as well, from a terminal on the Kindle (kterm or SSH):

```sh
sqlite3 /var/local/appreg.db "DELETE FROM properties WHERE handlerId='com.local.mtglife'; DELETE FROM handlerIds WHERE handlerId='com.local.mtglife';"
```

## Full screen

Kindle web apps open with the title bar and the search bar on top, and `mesquite`
has no option to remove them. On a life counter those bars eat exactly the edge
where someone is sitting.

The trick lies in the Kindle's window manager, which decides which bars to draw by
reading a few flags in each window's title:

```
L:A_N:application_PC:TS_ID:com.local.mtglife     title bar and search
L:A_N:application_PC:N_ID:com.local.mtglife      no bars
```

`xtitle.lua` connects to the Kindle's X server, finds the app's window and replaces
`PC:TS` with `PC:N`. Because `mesquite` restores the original title from time to
time, it checks every second and a half and changes it again. It exits on its own
when the window closes.

### Why KOReader is needed

The Kindle ships with no tool for changing window properties (`xprop`,
`xdotool`…) and no interpreter to write one in. Building a binary would mean
setting up an ARM hard-float cross-compilation toolchain.

KOReader already bundles a `luajit` built for the Kindle, so `xtitle.lua` borrows
it: it speaks the X11 protocol by hand over the `/tmp/.X11-unix/X0` socket, with no
libraries. KOReader only has to be installed, not running; the one thing used from
it is the `/mnt/us/koreader/luajit` executable.

### If the bars do not go away

`fullscreen.sh` writes a log to `/mnt/us/mtglife/wm.log` on every launch. The log
messages are in Spanish; a successful run looks like this:

```
12:38:47 conectado a X, raíz 0x51
12:38:48 ventana: L:A_N:application_PC:TS_ID:com.local.mtglife
12:38:48 renombrada -> L:A_N:application_PC:N_ID:com.local.mtglife
```

| In the log | What it means |
| --- | --- |
| `no encuentro /mnt/us/koreader/luajit` | KOReader is not installed, or is in another folder. |
| `no se pudo conectar a /tmp/.X11-unix/X0` | The X server refuses the connection. |
| `no apareció la ventana` | The app did not open within 30 seconds. |
| The file does not exist | `fullscreen.sh` never ran: check that it is in `/mnt/us/mtglife`. |

## Development

The Kindle's browser is WebKit 533, from 2010. That shapes all the code:

- Plain ES5 JavaScript: no `let`/`const`, arrow functions or template strings.
- CSS with no flexbox, no variables and no `vh`/`vw`. Everything is placed with
  absolute positions computed in JavaScript from the screen size.
- Black, white and greys only, and no animations: it is e-ink.
- Icons are embedded in `script.js` as base64 PNGs.
- `index.html` prints any JavaScript error on screen, because otherwise the Kindle
  just stays blank with no clue.
- Interface texts live in the `T` table at the top of `script.js`, one block per
  language. Code comments are in Spanish.

To try it without a Kindle, `script.js` runs in any modern browser: if
`window.MTG_PREVIEW` exists before it loads, it uses that object instead of the
Kindle APIs. `tools/build_preview.ps1` relies on this to generate
`preview/contador-mtg.html`, a single page with the app inside a simulated Kindle:

```powershell
.\tools\build_preview.ps1
```

### Layout

| Path | Purpose |
| --- | --- |
| `app/` | What gets copied to the Kindle, into `/mnt/us/mtglife`. |
| `app/config.xml` | Widget manifest: permissions, gestures and storage. |
| `app/index.html` | Boot page. |
| `app/script.js` | The whole application. |
| `app/style.css` | Styles. |
| `app/fullscreen.sh` | Runs `xtitle.lua` with KOReader's `luajit`. |
| `app/xtitle.lua` | Removes the system bars by changing the window title. |
| `MTGLife.sh` | Launcher. Goes in `documents`; registers and opens the app and starts full screen. |
| `tools/deploy.ps1` | Copies `app/` and the launcher to a Kindle connected over USB. |
| `tools/build_preview.ps1` | Generates the preview from `tools/preview_template.html`. |
| `tools/*.png` | Source images for the icons embedded in `script.js` and for the launcher icon. |
| `docs/screenshots/` | The images in the READMEs, in English (`en/`) and Spanish (`es/`). |

## License

[MIT](LICENSE).
