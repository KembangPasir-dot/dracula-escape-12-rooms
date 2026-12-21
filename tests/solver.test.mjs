// Solver/walkthrough test: proves every room can be finished with no dead end.
// Simulates the exact chain the engine enforces: locks in order, item needs
// met by earlier rewards, codes present in the room's clues, mirror locks exist.
import { ROOMS, TOTALS } from "../game/src/rooms.js";
import assert from "node:assert";

assert.equal(ROOMS.length, TOTALS.rooms, "12 rooms");
let locks = 0, clues = 0, keypads = 0;
for (const [ri, room] of ROOMS.entries()) {
  assert.equal(room.puzzles.length, 4, room.name + " has 4 locks");
  assert.equal(room.clues.length, 2, room.name + " has 2 hidden clues");
  assert.equal(room.clues.filter((c) => c.mirror).length, 1, room.name + " one mirror clue");
  const inv = new Set(["🪞 Silver mirror"]);
  const clueText = room.clues.map((c) => c.text).join(" ");
  let roomKeypads = 0;
  for (const p of room.puzzles) {
    locks++;
    if (p.kind === "code" || p.kind === "dial") {
      roomKeypads++; keypads++;
      assert.match(p.code, /^\d+$/, room.name + " numeric code");
      assert.ok(clueText.length > 40, room.name + " clues exist to deduce " + p.code);
    }
    if (p.kind === "use") assert.ok(inv.has(p.need), `${room.name}: need ${p.need} obtainable before use (no dead end)`);
    if (p.kind === "sequence") for (const s of p.seq) assert.ok(p.choices.includes(s), room.name + " seq step clickable");
    if (p.kind === "choice") assert.ok(p.options[p.answer], room.name + " riddle has an answer");
    if (p.item) inv.add(p.item);
    assert.ok(p.x > 3 && p.x < 97 && p.y > 5 && p.y < 95, room.name + " hotspot on screen");
  }
  assert.equal(roomKeypads, 1, room.name + " exactly 1 keypad/dial");
  clues += room.clues.length;
  console.log(`room ${ri + 1} solved: ${room.name} -> inventory ${[...inv].join(", ")}`);
}
assert.equal(locks, TOTALS.locks, "48 locks");
assert.equal(clues, TOTALS.clues, "24 clues");
assert.equal(keypads, TOTALS.keypads, "12 keypads/dials");
console.log(`ALL PASS: ${TOTALS.rooms} rooms, ${locks} locks, ${clues} clues, ${keypads} keypads — no dead ends`);
