# Pathfinder 2e sheet for FumbleVTT

> [!NOTE]
> This project was developed with AI coding assistants under human direction. Every change was
> reviewed and tested by the maintainer before release. It still comes without warranty; see
> [License](#license).

A [Pathfinder Second Edition](https://paizo.com/pathfinder) (Remaster) character sheet for
[FumbleVTT](https://github.com/fumblevtt/fumble), the self-hosted virtual tabletop. It adds up your
modifiers and DCs, and rolls checks, Strikes and damage from the sheet into the room's chat.

> [!NOTE]
> This is an unofficial fan creation. It is not published, endorsed or specifically approved by
> Paizo Inc. See [Legal](#legal).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/preview-dark.webp">
  <img src="docs/preview-light.webp" alt="The Pathfinder 2e character sheet in FumbleVTT" width="700">
</picture>

## Features

- Four parts, like the paper sheet: statistics, abilities and inventory, notes and actions, spells.
- Calculates AC, saves, skills, Perception, Strikes, class DC and spell statistics from attributes,
  proficiency ranks, level and items.
- Rolls checks with multiple attack penalty, optional DC and degree of success.
- Rolls damage and critical damage.
- Tracks Hero Points with a reroll in the chat, dying and wounded with recovery checks, Bulk, Focus
  Points and spell slots.
- English and German.

## Installation

### Install

1. In your FumbleVTT room, open **Room management → Modules** (gamemasters and assistants).
2. Paste the link to this repository: `https://github.com/fumblevtt/sheet-pathfinder2`
3. Turn the module on. Players can now create Pathfinder 2e characters.

### Upgrade

Click _Update_ next to the module.

### Uninstall

Remove the module in the same list. Characters are kept and open again once you reinstall it.

## Using the sheet

- **Proficiency:** click T, E, M or L to set a rank.
- **Checks:** click a blue value to roll it. Shift+click adds a situational modifier and a DC; with
  a DC, the chat shows the degree of success.
- **Strikes:** the three values are the first, second and third attack of a turn. Tick _Agile_ for
  the smaller penalty. Enter damage as a formula such as `1d8+4`.
- **Raised shield:** adds the shield's bonus to AC while ticked.
- **Hero Points:** after your check, the chat offers a reroll for one Hero Point. The new result
  counts.
- **Dying:** _Recovery DC_ rolls the flat check and adjusts dying and wounded.
- **Bulk:** enter a number, or `L` for a light item (`3L` for three).
- **By hand:** maximum Hit Points, the shield's Broken Threshold, damage bonuses and the effects of
  conditions are not calculated.

## Legal

Paizo, Pathfinder, and the Pathfinder logo are registered trademarks of Paizo Inc. The game mechanics
come from Pathfinder Player Core © 2023 Paizo Inc. and are used under the ORC License.

The MIT license covers this module's source code only. It does not cover the Pathfinder name or
rules, nor the bundled icon and fonts. [NOTICE.md](NOTICE.md) has the ORC notice and lists all of
them with their licenses.

## Development

Requires [Bun](https://bun.sh) and Git. The module builds against the SDK of a FumbleVTT checkout
next to it.

```sh
git clone https://github.com/fumblevtt/fumble.git
git clone https://github.com/fumblevtt/sheet-pathfinder2.git
(cd fumble && bun install)
(cd fumble/packages/sdk && bun run build && bun link)
cd sheet-pathfinder2
bun install
bun run dev
```

`bun run dev` rebuilds `dist/` on save. When FumbleVTT runs in development mode, administrators can
link this folder in **Room management → Modules** instead of a GitHub link. Changes show up on
reload.

Check everything:

```sh
bun run format:check && bun run lint && bun run typecheck && bun test && bun run build
```

The built files in `dist/` are committed, because FumbleVTT installs the module straight from
GitHub: run `bun run build` and commit `dist/` before releasing. See the
[module SDK](https://github.com/fumblevtt/fumble/blob/main/packages/sdk/README.md) for how modules
work.

## License

[MIT](LICENSE), for the source code. See [Legal](#legal).
