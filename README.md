# Pathfinder 2e sheet for FumbleVTT

> [!NOTE]
> This project was developed with AI coding assistants under human direction. Every change was
> reviewed and tested by the maintainer before release. It still comes without warranty; see
> [License](#license).

A [Pathfinder Second Edition](https://paizo.com/pathfinder) (Remaster) character sheet for
[FumbleVTT](https://github.com/fumblevtt/fumble), the self-hosted virtual tabletop. It adds up your
modifiers and DCs, applies conditions, tracks your turn and rolls into the room's chat.

> [!NOTE]
> This is an unofficial fan creation. It is not published, endorsed or specifically approved by
> Paizo Inc. See [Legal](#legal).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/preview-dark.webp">
  <img src="docs/preview-light.webp" alt="The Pathfinder 2e character sheet in FumbleVTT" width="700">
</picture>

## Features

- **Encounter tab for the whole fight:** Hit Points, AC, conditions, your turn, Strikes, saves and
  everything you pinned, without changing tabs.
- **Conditions that count:** 31 conditions and your own bonuses change every number they apply to.
  Each number shows how it adds up.
- **Turn tracking:** Strikes, actions and spells use up actions or your reaction, and the multiple
  attack penalty follows.
- **Spells:** search and filter them, and cast them from slots, Focus Points or daily uses.
- **Rolls in the chat:** checks with optional DC and degree of success, damage, critical damage and
  Hero Point rerolls.
- **Eight tabs:** Character, Encounter, Actions, Skills, Feats, Inventory, Spells and Journal, each
  with a read mode for playing and an edit mode.
- **Optional portrait.**
- Light and dark theme, narrow windows and touchscreens, English and German.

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

### Basics

- **Edit mode:** _Edit_ opens the values of the current tab as inputs, _Done_ closes them. A new
  character starts in edit mode.
- **Rolling:** click a button with a die to roll it. The three dots next to it open the breakdown, a
  situational modifier and a DC. Shift+click does the same.
- **Dotted numbers** such as AC and DCs show how they add up when clicked.
- **Pins:** the pin on the Actions, Skills and Spells tabs puts an entry on the Encounter tab.
- **Portrait:** choose an image on the Character tab in edit mode.

### In a fight

- **Your turn:** _Start turn_ restores actions and reaction, lowers the shield and applies slowed,
  stunned and quickened. _End turn_ lowers frightened by 1 and ends expired effects. Click the
  diamonds to correct the actions left.
- **Strikes:** a Strike uses one action and rolls with the current multiple attack penalty. Between
  turns it uses your reaction instead.
- **Hit Points:** enter an amount and choose _Damage_, _Heal_ or _Temp_. At 0 the sheet sets dying
  and prone. _Shield Block_ needs a raised shield and your reaction.
- **Conditions:** _Add_ picks a condition, a bonus or penalty of your own, or a plain note. Click a
  condition to read what it does.
- **Dying:** _Recovery DC_ rolls the flat check and adjusts dying and wounded.
- **Hero Points:** after your check, the chat offers a reroll for one Hero Point. The new result
  counts.

### Spells and equipment

- **Casting:** _Cast_ uses up the actions and the slot, Focus Point or daily use. It asks when there
  is a choice of rank or actions. _Daily preparations_ restores everything.
- **Damage** is a formula such as `1d8+4`.
- **Bulk:** enter a number, or `L` for a light item (`3L` for three).

### What stays with you

- Flat checks, for example against concealed or stupefied, and persistent damage.
- Penalties that depend on the situation, such as deafened. Enter them as situational modifiers.
- Maximum Hit Points, the shield's Broken Threshold and damage bonuses from your class.

## Legal

Paizo, Pathfinder, and the Pathfinder logo are registered trademarks of Paizo Inc. The game mechanics
come from Pathfinder Player Core © 2023 Paizo Inc. and are used under the ORC License.

The MIT license covers this module's source code only. It does not cover the Pathfinder name or
rules. [NOTICE.md](NOTICE.md) has the ORC notice and the licenses of the bundled TypeBox and Grenze
font.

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
