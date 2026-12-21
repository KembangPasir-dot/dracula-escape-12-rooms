// Escape-room engine: data-driven rooms, mirror mechanic, inventory,
// tiered hints, castle map, autosave, timer/score/stars, free replay.
import { ROOMS, TOTALS } from "./rooms.js";
import { sfx, setMuted, isMuted } from "./audio.js";

const $ = (id) => document.getElementById(id);
const SAVE_KEY = "dracula-escape-12-rooms-v1";
let S = freshState();
function freshState() {
  return { room: 0, unlocked: 1, done: {}, clues: {}, inv: [], score: 0, hints: 0, seconds: 0, mirror: false, finished: false };
}
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
function load() {
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) S = { ...freshState(), ...JSON.parse(raw) }; } catch (e) {}
}
const room = () => ROOMS[S.room];
const doneCount = (r) => (S.done[r] || []).length;
const totalDone = () => ROOMS.reduce((a, _, i) => a + doneCount(i), 0);
const totalClues = () => ROOMS.reduce((a, _, i) => a + (S.clues[i] || []).length, 0);
const nextPuzzle = () => room().puzzles.findIndex((_, i) => !(S.done[S.room] || []).includes(i));

let toastTimer = null;
function toast(msg) {
  const t = $("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 3400);
}
function fmtTime(s) { return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); }

function render() {
  const r = room();
  $("roomImg").src = r.img;
  $("roomTitle").textContent = r.name;
  $("storyHead").textContent = r.name.split("· ")[1] || r.name;
  $("storyText").textContent = r.story;
  const np = nextPuzzle();
  $("objective").textContent = np < 0 ? "Room escaped! Choose the next room on the map 🗺"
    : "Next: " + r.puzzles[np].title + (r.puzzles[np].kind === "mirror" ? " — raise the mirror (M)!" : "");
  $("lockStat").textContent = "🔒 " + totalDone() + "/" + TOTALS.locks;
  $("clueStat").textContent = "✦ " + totalClues() + "/" + TOTALS.clues;
  $("scoreStat").textContent = "★ " + S.score;
  $("timerStat").textContent = "⏱ " + fmtTime(S.seconds);
  $("mirrorBtn").classList.toggle("on", S.mirror);
  $("roomFrame").classList.toggle("mirrorOn", S.mirror);
  renderHotspots(r); renderLocks(r); renderClues(r); renderInventory();
  save();
}
function renderHotspots(r) {
  const box = $("hotspots"); box.innerHTML = "";
  r.puzzles.forEach((p, i) => {
    const done = (S.done[S.room] || []).includes(i);
    const b = document.createElement("button");
    b.className = "hotspot" + (done ? " done" : "") + (p.kind === "mirror" && !done ? " mirrorOnly" : "");
    b.style.left = p.x + "%"; b.style.top = p.y + "%";
    b.innerHTML = (done ? "✓ OPEN · " : "🔒 LOCK · ") + p.title.split("· ")[1] + "<small>" + p.kind + " puzzle</small>";
    b.onclick = () => openPuzzle(i);
    box.appendChild(b);
  });
  r.clues.forEach((c, i) => {
    const found = (S.clues[S.room] || []).includes(i);
    const b = document.createElement("button");
    b.className = "hotspot clue" + (found ? " found" : "") + (c.mirror && !found ? " mirrorOnly" : "");
    b.style.left = c.x + "%"; b.style.top = c.y + "%";
    b.innerHTML = "✦<small>" + c.label + "</small>";
    b.onclick = () => readClue(i);
    box.appendChild(b);
  });
}
function renderLocks(r) {
  const np = nextPuzzle();
  $("locksHead").textContent = "Four locks · " + doneCount(S.room) + "/4 open";
  $("lockList").innerHTML = r.puzzles.map((p, i) => {
    const done = (S.done[S.room] || []).includes(i);
    const cls = done ? "done" : i === np ? "next" : "locked";
    const tag = p.kind === "code" ? " ⌨️ keypad" : p.kind === "dial" ? " 🎛️ dial" : "";
    return `<li class="${cls}">${done ? "✓" : "🔒"} ${p.title}${tag}</li>`;
  }).join("");
}
function renderClues(r) {
  const found = S.clues[S.room] || [];
  $("clueCount").textContent = "(" + found.length + "/2 in this room)";
  if (!found.length) return;
  $("clueList").innerHTML = found.map((i) => "<li>✦ " + r.clues[i].text + "</li>").join("");
}
function renderInventory() {
  $("inventory").innerHTML = S.inv.length
    ? S.inv.map((it) => `<span class="invItem">${it}</span>`).join("")
    : '<span class="invItem">🪞 silver mirror (from the gate chest)</span>';
}
function readClue(i) {
  const c = room().clues[i];
  if (c.mirror && !S.mirror) { toast("Something shimmers here… raise the mirror (M)."); return; }
  if (!(S.clues[S.room] || []).includes(i)) {
    S.clues[S.room] = [...(S.clues[S.room] || []), i]; S.score += 25; sfx.clue();
  } else sfx.click();
  showModal("✦ Hidden clue — " + c.label, c.text, `<button class="bigBtn" onclick="document.getElementById('modalWrap').hidden=true">Noted ✓</button>`);
  render();
}
function solve(i, p) {
  S.done[S.room] = [...(S.done[S.room] || []), i];
  if (p.item && !S.inv.includes(p.item)) S.inv.push(p.item);
  S.score += 100; sfx.unlock();
  closeModal(); toast("🔓 " + p.reward); render();
  if (doneCount(S.room) === 4) setTimeout(roomWin, 650);
}
function roomWin() {
  const last = S.room === ROOMS.length - 1;
  S.unlocked = Math.max(S.unlocked, Math.min(ROOMS.length, S.room + 2));
  const stars = S.hints === 0 ? "★★★" : S.hints <= 3 ? "★★☆" : "★☆☆";
  if (last) { S.finished = true; sfx.dawn(); } else sfx.win();
  showModal(last ? "🌅 You escaped Dracula's Castle!" : "🎉 " + room().name + " — escaped!",
    (last ? `All 12 rooms, 48 locks, ${totalClues()} of 24 hidden clues, in ${fmtTime(S.seconds)}. Score ${S.score}. The Count sends his regards — and a strongly worded letter.`
          : `Four locks open. Score ${S.score} · time ${fmtTime(S.seconds)} · clues ${totalClues()}/24. The castle map now shows the next room.`),
    `<div class="stars">${stars}</div><div class="center">` +
    (last ? `<button class="bigBtn" id="againBtn">↺ Play again</button> <button class="bigBtn" id="freeBtn">🗺 Free rooms</button>`
          : `<button class="bigBtn" id="nextBtn">Next room →</button> <button class="bigBtn" id="freeBtn">🗺 Map</button>`) + "</div>");
  const nb = $("nextBtn"); if (nb) nb.onclick = () => { S.room++; closeModal(); render(); toast(ROOMS[S.room].name); };
  const ab = $("againBtn"); if (ab) ab.onclick = () => { S = freshState(); closeModal(); render(); };
  $("freeBtn").onclick = showMap;
  render();
}
function openPuzzle(i) {
  const p = room().puzzles[i];
  if ((S.done[S.room] || []).includes(i)) { toast("✓ Already open: " + p.title); return; }
  const np = nextPuzzle();
  if (i !== np) { sfx.wrong(); toast("🔒 Locked in sequence — first: " + room().puzzles[np].title); return; }
  sfx.click();
  if (p.kind === "find") return showModal(p.icon + " " + p.title, p.text,
    `<div class="center"><button class="bigBtn" id="takeBtn">Take it</button></div>`),
    $("takeBtn").onclick = () => solve(i, p);
  if (p.kind === "use") {
    if (!S.inv.includes(p.need)) return showModal(p.icon + " " + p.title, p.text + ` You need: ${p.need}.`, "");
    return showModal(p.icon + " " + p.title, p.text,
      `<div class="center"><button class="bigBtn" id="useBtn">Use ${p.need}</button></div>`),
      $("useBtn").onclick = () => solve(i, p);
  }
  if (p.kind === "mirror") {
    if (!S.mirror) return showModal("🪞 " + p.title, p.text + " Raise the silver mirror first (M) — illusions cannot hide from it.",
      `<div class="center"><button class="bigBtn" id="raiseBtn">🪞 Raise mirror</button></div>`),
      $("raiseBtn").onclick = () => { setMirror(true); closeModal(); toast("🪞 The illusion shimmers… click the revealed lock!"); };
    return showModal("🪞 " + p.title, p.text + " In the mirror, the truth stands revealed.",
      `<div class="center"><button class="bigBtn" id="takeBtn">Claim what the mirror shows</button></div>`),
      $("takeBtn").onclick = () => solve(i, p);
  }
  if (p.kind === "code") return keypadModal(i, p);
  if (p.kind === "dial") return dialModal(i, p);
  if (p.kind === "sequence") return sequenceModal(i, p);
  if (p.kind === "choice") return choiceModal(i, p);
}
function keypadModal(i, p) {
  let entered = "";
  showModal("⌨️ " + p.title, p.text + " Find both hidden clues (✦) — one needs the mirror.",
    `<div class="codeDisplay" id="codeDisp">${"·".repeat(p.code.length)}</div>
     <div class="keypad">${[1,2,3,4,5,6,7,8,9,"⌫",0,"⏎"].map((k) => `<button data-k="${k}">${k}</button>`).join("")}</div>`);
  document.querySelectorAll(".keypad button").forEach((b) => b.onclick = () => {
    const k = b.dataset.k; sfx.click();
    if (k === "⌫") entered = entered.slice(0, -1);
    else if (k === "⏎") {
      if (entered === p.code) return solve(i, p);
      sfx.wrong(); toast("✗ The keypad buzzes. Re-read the clues ✦."); entered = "";
    } else if (entered.length < p.code.length) entered += k;
    $("codeDisp").textContent = entered.padEnd(p.code.length, "·");
    if (entered.length === p.code.length && entered === p.code) solve(i, p);
  });
}
function dialModal(i, p) {
  const vals = p.code.split("").map(() => 0);
  showModal("🎛️ " + p.title, p.text,
    `<div class="dialRow">${vals.map((_, d) => `<div class="dial"><div class="wheel" id="wheel${d}">0</div><button data-d="${d}">▲ turn</button></div>`).join("")}</div>
     <div class="center"><button class="bigBtn" id="dialTry">Try the dial</button></div>`);
  document.querySelectorAll("[data-d]").forEach((b) => b.onclick = () => {
    const d = +b.dataset.d; vals[d] = (vals[d] + 1) % 10; sfx.click();
    $("wheel" + d).textContent = vals[d];
    $("wheel" + d).style.transform = `rotate(${vals[d] * 36}deg)`;
  });
  $("dialTry").onclick = () => vals.join("") === p.code ? solve(i, p)
    : (sfx.wrong(), toast("✗ The dial clunks. The clues know the numbers ✦."));
}
function sequenceModal(i, p) {
  let step = 0;
  showModal(p.icon + " " + p.title, p.text + ` (${p.seq.length} steps)`,
    `<div class="seqRow">${p.choices.map((c) => `<button class="seqBtn" data-c="${c}">${c}</button>`).join("")}</div>
     <p class="center" id="seqProg">Step 1 of ${p.seq.length}</p>`);
  document.querySelectorAll(".seqBtn").forEach((b) => b.onclick = () => {
    if (b.dataset.c === p.seq[step]) {
      step++; sfx.clue(); b.classList.add("lit");
      setTimeout(() => b.classList.remove("lit"), 260);
      if (step === p.seq.length) return solve(i, p);
      $("seqProg").textContent = `Step ${step + 1} of ${p.seq.length}`;
    } else { step = 0; sfx.wrong(); toast("✗ Wrong note — the sequence resets."); $("seqProg").textContent = `Step 1 of ${p.seq.length}`; }
  });
}
function choiceModal(i, p) {
  showModal(p.icon + " " + p.title, p.text,
    p.options.map((o, k) => `<button class="choiceBtn" data-k="${k}">${"ABC"[k]}. ${o}</button>`).join(""));
  document.querySelectorAll(".choiceBtn").forEach((b) => b.onclick = () =>
    +b.dataset.k === p.answer ? solve(i, p) : (sfx.wrong(), toast("✗ The castle chuckles. Think again.")));
}
function showModal(title, text, body) {
  $("modalTitle").textContent = title; $("modalText").textContent = text;
  $("modalBody").innerHTML = body || ""; $("modalWrap").hidden = false;
}
function closeModal() { $("modalWrap").hidden = true; }
function setMirror(on) { S.mirror = on; if (on) sfx.mirror(); render(); }
function showHint() {
  const np = nextPuzzle(); if (np < 0) return toast("Room escaped — open the map 🗺");
  const p = room().puzzles[np]; S.hints++; S.score = Math.max(0, S.score - 15);
  const level = Math.min(3, S.hints);
  const hints = [
    "Look at the glowing lock: " + p.title + ". Sparkles ✦ are clues in plain sight.",
    p.kind === "mirror" ? "Raise the silver mirror (M) — one clue and this lock only exist in reflection."
      : p.kind === "code" || p.kind === "dial" ? "Both hidden clues hold the numbers. One clue needs the mirror (M)."
      : p.need ? "You need " + p.need + " — it came from an earlier lock in this room."
      : "Read the lock's text slowly; the order it mentions is the order to act.",
    p.code ? "The combination is " + p.code + " — from this room's two clues."
      : p.seq ? "The sequence is " + p.seq.join(" → ") + "."
      : p.options ? "The answer is: " + p.options[p.answer] + "."
      : "Click the glowing " + p.icon + " lock and take/use what it offers.",
  ];
  showModal("💡 Hint " + level + "/3 (−15★)", hints[level - 1], "");
  render();
}
function showMap() {
  showModal("🗺 Castle map — 12 rooms, 48 locks",
    "Rooms you have unlocked stay open for free replay. Progress autosaves.",
    `<div class="mapGrid">${ROOMS.map((r, i) => {
      const open = i < S.unlocked, done = doneCount(i) === 4;
      return `<button class="mapCell ${done ? "done" : ""} ${i === S.room ? "now" : ""}" data-r="${i}" ${open ? "" : "disabled"}>
        ${done ? "✓" : open ? "🔓" : "🔒"} ${r.name}<br><small>${doneCount(i)}/4 locks · ${(S.clues[i] || []).length}/2 clues</small></button>`;
    }).join("")}</div>`);
  document.querySelectorAll(".mapCell").forEach((b) => b.onclick = () => {
    S.room = +b.dataset.r; closeModal(); render(); toast(ROOMS[S.room].name);
  });
}
// Screenshot/demo presets: ?shot=1..4 renders real game states for captures.
function applyShotPreset(n) {
  S = freshState();
  const give = (roomIdx, locks, clues, inv, score) => {
    S.room = roomIdx; S.unlocked = roomIdx + 1;
    S.done[roomIdx] = locks; S.clues[roomIdx] = clues; S.inv = inv; S.score = score; S.seconds = 754;
  };
  if (n === 1) { give(0, [0, 1], [0], ["🗝️ Brass key", "🪞 Silver mirror"], 225); S.mirror = true; }
  if (n === 2) { give(2, [0, 1, 2], [0, 1], ["🔖 Gilt bookmark", "🧭 Brass compass", "🗺️ Castle map"], 350); }
  if (n === 3) { give(10, [0, 1, 2], [0, 1], ["🌙 Moon lens", "⭐ Star key", "🪐 Planet gear"], 1250); }
  if (n === 4) { give(11, [0, 1], [0], ["💛 Golden heart", "🗝️ Dawn key"], 4650); S.mirror = true; S.unlocked = 12; }
  render();
  if (n === 2) openPuzzle(3);
  if (n === 3) openPuzzle(3);
  // shot 4: throne room in full frame, mirror raised, illusion lock revealed
}
function init() {
  load(); render();
  $("mirrorBtn").onclick = () => setMirror(!S.mirror);
  $("hintBtn").onclick = showHint;
  $("mapBtn").onclick = showMap;
  $("soundBtn").onclick = (e) => { setMuted(!isMuted()); e.target.textContent = isMuted() ? "🔇" : "🔊"; };
  $("resetBtn").onclick = () => showModal("↺ Restart campaign?", "All rooms, locks and score reset.",
    `<div class="center"><button class="bigBtn" id="yesReset">Yes, restart</button></div>`) ||
    ($("yesReset").onclick = () => { S = freshState(); closeModal(); render(); });
  $("modalClose").onclick = closeModal;
  $("modalWrap").addEventListener("click", (e) => { if (e.target.id === "modalWrap") closeModal(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
    if (e.key.toLowerCase() === "m") setMirror(!S.mirror);
    if (e.key.toLowerCase() === "h") showHint();
  });
  $("roomFrame").addEventListener("mousemove", (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
    $("roomImg").style.transform = `translate(${-dx * 14}px, ${-dy * 10}px) scale(1.03)`;
  });
  setInterval(() => { if (!S.finished) { S.seconds++; $("timerStat").textContent = "⏱ " + fmtTime(S.seconds); if (S.seconds % 10 === 0) save(); } }, 1000);
  const shot = new URLSearchParams(location.search).get("shot");
  if (shot) applyShotPreset(+shot);
  else toast("🦇 Click the glowing locks. Sparkles ✦ hide clues — the mirror reveals more.");
}
init();
