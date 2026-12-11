// Datumkiezer: klik op een datumveld (input met data-kalender) en er klapt een maandkalender open.
// Het veld blijft gewoon een tekstveld met dd-mm-jjjj, dus typen werkt ook nog.
import { datumVan } from "./uren.js";

const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const DAGKOPPEN = ["ma", "di", "wo", "do", "vr", "za", "zo"];

const twee = (n) => String(n).padStart(2, "0");
const nl = (j, m, d) => `${twee(d)}-${twee(m + 1)}-${j}`;            // m is 0-11
const iso = (j, m, d) => `${j}-${twee(m + 1)}-${twee(d)}`;
/** "5-10-2026" naar { j, m, d } of null. */
function lees(t) {
  const x = String(t).trim().match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (!x) return null;
  const j = +x[3], m = +x[2] - 1, d = +x[1];
  const dt = new Date(Date.UTC(j, m, d));
  return dt.getUTCFullYear() === j && dt.getUTCMonth() === m && dt.getUTCDate() === d ? { j, m, d } : null;
}

let pop = null, veld = null, toonJ = 0, toonM = 0;

function sluit() {
  pop?.remove(); pop = null; veld = null;
}

function kies(j, m, d) {
  const v = veld;
  v.value = nl(j, m, d);
  v.dispatchEvent(new Event("input", { bubbles: true }));
  v.dispatchEvent(new Event("change", { bubbles: true }));
  sluit();
  v.focus();
}

function teken() {
  const vandaag = datumVan(new Date());
  const gekozen = lees(veld.value);
  const gekozenIso = gekozen ? iso(gekozen.j, gekozen.m, gekozen.d) : "";
  const eerste = new Date(Date.UTC(toonJ, toonM, 1));
  const start = (eerste.getUTCDay() + 6) % 7;                         // maandag = 0
  const dagenInMaand = new Date(Date.UTC(toonJ, toonM + 1, 0)).getUTCDate();
  const weken = Math.ceil((start + dagenInMaand) / 7);

  let cellen = "";
  for (let i = 0; i < weken * 7; i++) {
    const dt = new Date(Date.UTC(toonJ, toonM, i - start + 1));
    const j = dt.getUTCFullYear(), m = dt.getUTCMonth(), d = dt.getUTCDate();
    const k = iso(j, m, d);
    const klassen = ["kal-dag",
      m !== toonM && "kal-anders",
      i % 7 >= 5 && "kal-weekend",
      k === vandaag && "kal-vandaag",
      k === gekozenIso && "kal-gekozen"].filter(Boolean).join(" ");
    cellen += `<button type="button" class="${klassen}" data-dag="${k}" aria-label="${d} ${MAANDEN[m]} ${j}">${d}</button>`;
  }

  pop.innerHTML = `
    <div class="kal-kop">
      <button type="button" class="kal-pijl" data-stap="-1" aria-label="Vorige maand">‹</button>
      <span>${MAANDEN[toonM]} ${toonJ}</span>
      <button type="button" class="kal-pijl" data-stap="1" aria-label="Volgende maand">›</button>
    </div>
    <div class="kal-raster">${DAGKOPPEN.map((d) => `<span class="kal-dagkop">${d}</span>`).join("")}${cellen}</div>
    <div class="kal-voet"><button type="button" class="kal-vandaag-knop">Vandaag</button></div>`;
}

function plaats() {
  const r = veld.getBoundingClientRect();
  pop.style.top = `${r.bottom + window.scrollY + 4}px`;
  let links = r.left + window.scrollX;
  const breedte = pop.offsetWidth;
  if (links + breedte > document.documentElement.clientWidth + window.scrollX - 8)
    links = Math.max(8, document.documentElement.clientWidth + window.scrollX - breedte - 8);
  pop.style.left = `${links}px`;
}

function open(input) {
  if (veld === input && pop) return;
  sluit();
  veld = input;
  const g = lees(input.value);
  const v = datumVan(new Date()).split("-").map(Number);
  toonJ = g ? g.j : v[0]; toonM = g ? g.m : v[1] - 1;
  pop = document.createElement("div");
  pop.className = "kalender";
  pop.setAttribute("role", "dialog");
  pop.addEventListener("mousedown", (e) => e.preventDefault());     // focus blijft in het veld
  pop.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.stap) {
      const dt = new Date(Date.UTC(toonJ, toonM + Number(b.dataset.stap), 1));
      toonJ = dt.getUTCFullYear(); toonM = dt.getUTCMonth(); teken();
    } else if (b.dataset.dag) {
      const [j, m, d] = b.dataset.dag.split("-").map(Number); kies(j, m - 1, d);
    } else if (b.classList.contains("kal-vandaag-knop")) {
      const [j, m, d] = datumVan(new Date()).split("-").map(Number); kies(j, m - 1, d);
    }
  });
  document.body.appendChild(pop);
  teken(); plaats();
}

// Eén keer koppelen voor de hele pagina; werkt ook voor velden die later opnieuw getekend worden.
document.addEventListener("focusin", (e) => { if (e.target.matches?.("input[data-kalender]")) open(e.target); });
document.addEventListener("click", (e) => {
  if (e.target.matches?.("input[data-kalender]")) return open(e.target);
  if (pop && !e.composedPath().includes(pop)) sluit();       // na opnieuw tekenen is de knop al weg, dus via het pad
});
document.addEventListener("input", (e) => {
  if (e.target !== veld || !pop) return;
  const g = lees(veld.value);                                        // getypte datum: kalender springt mee
  if (g) { toonJ = g.j; toonM = g.m; }
  teken();
});
document.addEventListener("keydown", (e) => {
  if (!pop) return;
  if (e.key === "Escape" || e.key === "Tab") sluit();
});
window.addEventListener("resize", () => pop && plaats());
// Als het veld verdwijnt (scherm opnieuw getekend), de kalender ook sluiten.
new MutationObserver(() => { if (veld && !veld.isConnected) sluit(); }).observe(document.body, { childList: true, subtree: true });
