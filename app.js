const STORAGE_FACE_KEY = "copper_face_data_url";
const STORAGE_JOURNAL_KEY = "copper_journal_v1";

const head = document.getElementById("head");
const faceRig = document.getElementById("faceRig");
const faceImg = document.getElementById("faceImg");
const emptyState = document.getElementById("emptyState");
const faceInput = document.getElementById("faceInput");
const blushL = document.getElementById("blushL");
const blushR = document.getElementById("blushR");

const LINES = {
  DARK_ROMANCE: "Red flags detected. I’m keeping an eye on this chapter.",
  SMUT: "WHOA. Dimming my sensors for privacy…",
  THRILLER: "Did the floorboards just creak?!",
  YA: "Plot twist incoming—one more chapter?",
  COZY: "Warm desk, quiet pages, zero rush."
};

const state = {
  genre: "COZY",
  title: "Untitled Book",
  author: "Unknown",
  seconds: 0,
  running: false
};

function setFaceFromDataUrl(dataUrl) {
  faceImg.src = dataUrl;
  faceImg.classList.add("active");
  emptyState.classList.add("hidden");
  try { localStorage.setItem(STORAGE_FACE_KEY, dataUrl); } catch (_) {}
  doubleBlink();
  servoNudge(0, -4, 4, 1.04);
}

function handleFile(file) {
  if (!file || !file.type.startsWith("image/")) return;
  const reader = new FileReader();
  reader.onload = () => setFaceFromDataUrl(reader.result);
  reader.readAsDataURL(file);
}

function blink() {
  head.classList.add("blink");
  setTimeout(() => head.classList.remove("blink"), 150);
}

function doubleBlink() {
  blink();
  setTimeout(blink, 240);
}

function servoNudge(x, y, deg, scale = 1) {
  faceRig.style.transform = `translate(${x}px, ${y}px) rotate(${deg}deg) scale(${scale})`;
  setTimeout(() => {
    const idleY = state.running ? -2 : 0;
    const idleScale = state.running ? 1.02 : 1;
    faceRig.style.transform = `translate(0px, ${idleY}px) rotate(0deg) scale(${idleScale})`;
  }, 550);
}

function detectGenre(text) {
  const t = text.toLowerCase();
  if (/smut|spice|spicy|erotica/.test(t)) return "SMUT";
  if (/dark|haunting|stalker|mafia|villain/.test(t)) return "DARK_ROMANCE";
  if (/thriller|murder|killer|horror|ghost/.test(t)) return "THRILLER";
  if (/academy|court|crown|magic|ya/.test(t)) return "YA";
  return "COZY";
}

function applyMood() {
  const isSpicy = state.genre === "SMUT" || state.genre === "DARK_ROMANCE";
  head.classList.toggle("spicy", isSpicy);
  faceImg.classList.toggle("spicy", state.genre === "SMUT");
  faceImg.classList.toggle("thriller", state.genre === "THRILLER");
  faceImg.classList.toggle("sleepy", state.seconds >= 3600 && !state.running);
  blushL.classList.toggle("active", isSpicy);
  blushR.classList.toggle("active", isSpicy);
  document.getElementById("speech").textContent = LINES[state.genre] || LINES.COZY;

  if (state.genre === "THRILLER") servoNudge(-6, -3, -5, 1.05);
  else if (isSpicy) servoNudge(4, 2, 5, 1.03);
  else servoNudge(0, -3, 0, 1.02);
  doubleBlink();
}

function formatTime(sec) {
  const h = String(Math.floor(sec / 3600)).padStart(2, "0");
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function renderJournal() {
  const items = JSON.parse(localStorage.getItem(STORAGE_JOURNAL_KEY) || "[]");
  const box = document.getElementById("journal");
  box.innerHTML = items.length
    ? items.map((e) => (
        `<div class="entry"><div><strong>${e.title}</strong> <span style="color:var(--muted)">${e.author}</span><br><small style="color:var(--amber)">${e.genre}</small></div><div>${formatTime(e.seconds)}</div></div>`
      )).join("")
    : `<div style="color:var(--muted);font-size:13px;">No sessions logged yet.</div>`;
}

// Drag & drop face onto COPPER
head.addEventListener("dragover", (e) => { e.preventDefault(); head.classList.add("dragover"); });
head.addEventListener("dragleave", () => head.classList.remove("dragover"));
head.addEventListener("drop", (e) => {
  e.preventDefault();
  head.classList.remove("dragover");
  handleFile(e.dataTransfer.files?.[0]);
});

document.getElementById("loadFaceBtn").onclick = () => faceInput.click();
faceInput.onchange = (e) => handleFile(e.target.files?.[0]);
document.getElementById("clearFaceBtn").onclick = () => {
  localStorage.removeItem(STORAGE_FACE_KEY);
  faceImg.removeAttribute("src");
  faceImg.classList.remove("active");
  emptyState.classList.remove("hidden");
};

document.getElementById("applyBtn").onclick = () => {
  state.title = document.getElementById("bookTitle").value.trim() || "Untitled Book";
  state.author = document.getElementById("bookAuthor").value.trim() || "Unknown";
  const g = document.getElementById("genreSelect").value;
  state.genre = g === "AUTO" ? detectGenre(`${state.title} ${state.author}`) : g;
  document.getElementById("genreSelect").value = state.genre;
  applyMood();
};

document.getElementById("toggleBtn").onclick = (e) => {
  state.running = !state.running;
  e.target.textContent = state.running ? "Pause" : "Start Reading";
  servoNudge(0, state.running ? -4 : 2, state.running ? -3 : 0, state.running ? 1.04 : 1);
  blink();
};

document.getElementById("resetBtn").onclick = () => {
  state.running = false;
  state.seconds = 0;
  document.getElementById("toggleBtn").textContent = "Start Reading";
  document.getElementById("timer").textContent = "00:00:00";
};

document.getElementById("saveBtn").onclick = () => {
  const items = JSON.parse(localStorage.getItem(STORAGE_JOURNAL_KEY) || "[]");
  items.unshift({ title: state.title, author: state.author, genre: state.genre, seconds: state.seconds });
  localStorage.setItem(STORAGE_JOURNAL_KEY, JSON.stringify(items.slice(0, 25)));
  renderJournal();
};

setInterval(() => {
  if (!state.running) return;
  state.seconds++;
  document.getElementById("timer").textContent = formatTime(state.seconds);
  if (state.seconds % 12 === 0) {
    const dir = (state.seconds / 12) % 2 === 0 ? 4 : -4;
    servoNudge(dir, -2, dir * 0.7, 1.03);
  }
}, 1000);

setInterval(() => {
  const r = Math.random();
  if (r < 0.35) doubleBlink();
  else if (r < 0.7) blink();
  servoNudge((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, state.running ? 1.02 : 1);
}, 2600);

const savedFace = localStorage.getItem(STORAGE_FACE_KEY);
if (savedFace) setFaceFromDataUrl(savedFace);
renderJournal();
applyMood();
