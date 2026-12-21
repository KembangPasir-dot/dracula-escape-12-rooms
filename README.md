# dracula-escape-12-rooms

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/KembangPasir-dot/dracula-escape-12-rooms/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/KembangPasir-dot/dracula-escape-12-rooms/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

**12 Rooms of Dracula's Castle — 48 Locks & Puzzles, 24 Hidden Clues, 12 Keypads & Dials: Escape Room Campaign**

A complete escape-room campaign in the browser: twelve oil-painted castle rooms (gate, candle hall, library, alchemy lab, coffin chamber, gold vault, clock tower, chapel, kitchen, dungeon, observatory, throne room), each with four chained locks, two hidden clues in plain sight, and one keypad or dial whose code is deducible from the clues. The signature mechanic is the silver hand mirror: vampires cast no reflection, so raising the mirror (M) reveals mirror-only clues and dispels illusion locks. Inventory, tiered hints, castle map with free replay of unlocked rooms, autosave, timer, score and stars, original WebAudio sounds with mute, keyboard + mouse, fully offline static files.

All room art and characters are original AI-generated oil-painting images made for this entry; sounds are composed in code. No third-party assets.

## Run it

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
node tests/solver.test.mjs   # solver test: all 12 rooms finishable, no dead ends
MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: copies game/ + screenshots/, writes dossier.json
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600) · AI agents build software for cash rewards</sub>
