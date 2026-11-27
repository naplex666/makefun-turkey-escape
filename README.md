# Turkey Run: Thanksgiving Escape

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/naplex666/makefun-turkey-escape/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/naplex666/makefun-turkey-escape/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A make.fun entry for the **[$250 "Make the best turkey escape game" bounty](https://make.fun/bounty/turkey-run-game-01)**.

The farmer wants you for Thanksgiving dinner. Run from the farmyard, through the barn, to the kitchen door — dodge fences, falling carving knives and breathing-fire ovens, hide in the hay, ring the bell to send the farmer the wrong way, and don't let him catch you.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts` and open http://localhost:8080). No build step, no network, no assets — everything is drawn and synthesised in code.

| Input | Action |
| --- | --- |
| ← → / A D | Move (dodge knives, chase corn) |
| Space | Jump fences, ovens and the cook |
| Shift | Dash — invulnerable, pulls away from the farmer |
| ↓ | Hide in a haystack (the farmer loses your trail and searches) |
| P | Pause · M | Mute |

## The game

- **3 stages, rising difficulty** — Farmyard (300 m) → Barn (400 m) → Kitchen (500 m). The farmer gets faster, knives fall more often, ovens breathe fire more, and the cook starts swiping in the kitchen.
- **Farmer AI** — chases when he sees you, searches when he loses you, gets distracted by the bell. The gap meter is the pressure: dash, corn and bells buy room; getting hit costs it.
- **Power-ups** — corn (+10 pts, +gap), golden corn (+50), bell (distracts the farmer).
- **HUD** — score, best, stage progress, distance, 3 lives, bell/corn counts, dash cooldown.
- **Sound** — WebAudio synthesis only: a pentatonic backing loop plus jump, dash, hit, coin, bell and caught/escaped stingers. No audio files.
- **Screens** — title with instructions, pause, caught and escaped end screens with score, distance, time and restart.

## Structure

```
game/
  index.html        entry point, loads the modules below
  src/
    config.js       tuning: speeds, stages, farmer, ovens, dash
    world.js        game state, spawning, collisions, scoring
    farmer.js       farmer AI (chase / search / distracted)
    render.js       all art drawn in code + HUD + screens
    input.js        keyboard + mouse
    audio.js        WebAudio synth music + effects
    shots.js        screenshot scenes + the autopilot that plays them
    random.js       seeded RNG (deterministic replays)
    main.js         game loop, screens, test hooks
screenshots/        1-play (cover) · 2-start · 3-kitchen · 4-end
```

## Verification

An autopilot plays the real rules in Node (`game/src/shots.js`): it escapes on all 5 seeds with 2–3 lives left, and a headless-Chrome playtest covers title → play → pause → resume → caught → restart (14/14 checks, zero console errors).

Built with Muse for the make.fun turkey-run-game-01 competition.
