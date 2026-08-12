# Pokémon Rejuvenation Team Builder

An unofficial, availability-aware team builder for Pokémon Rejuvenation v14.

## Features

- Six-member team planning saved locally in the browser
- Story-progress, route, type, and one-time-encounter filtering
- Encounter locations and availability milestones
- Species-specific level-up, TM, tutor, and egg-move guidance
- EV sliders, IV controls, natures, abilities, held items, and levels
- Pokémon Showdown-format team export
- Responsive dark interface

## Run locally

Install [Node.js](https://nodejs.org/) 22.13 or newer, then run:

```bash
npm install
npm run dev
```

Open the local address displayed in the terminal.

To create a production build:

```bash
npm run build
```

## Main files

- `app/page.tsx`: interface and team-builder behavior
- `app/globals.css`: layout, colors, typography, and responsive styling
- `app/layout.tsx`: metadata and Rubik font configuration
- `public/data/rejuvenation.json`: Pokémon, encounters, items, and availability
- `public/data/learnsets.json`: species-specific move guidance
- `public/rejuvenation-logo.png`: header logo

## Sources

- [Rejuvenation Wiki](https://rejuvenation.wiki.gg/)
- [Pokémon Showdown](https://pokemonshowdown.com/)
- The supplied Pokémon Rejuvenation v14 guide workbook
- [Pokémon Database](https://pokemondb.net/)

This is a work in progress and may not always be correct. Always confirm important details against the Rejuvenation Wiki.

Pokémon and Pokémon Rejuvenation are owned by their respective rights holders. This is an unofficial fan-made utility.
