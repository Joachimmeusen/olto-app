/* Olto : maquette fonctionnelle. Tout est local (localStorage), fausses données, aucun réseau. */
"use strict";
const RECIPES = DATA.recipes;
const RID = {}; RECIPES.forEach(r => RID[r.id] = r);
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const pad = n => String(n).padStart(2, "0");
const dkey = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const pdate = k => { const p = k.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const monday = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DOWL = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const dow = d => (d.getDay() + 6) % 7;
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const fmtMin = m => m >= 60 ? Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) : "") : m + " min";
const rangeLabel = m => { const e = addDays(m, 6); return m.getMonth() === e.getMonth() ? m.getDate() + " – " + e.getDate() + " " + MON[m.getMonth()].slice(0, 3) : m.getDate() + " " + MON[m.getMonth()].slice(0, 3) + " – " + e.getDate() + " " + MON[e.getMonth()].slice(0, 3); };

/* ---------- état (localStorage) ---------- */
const KEY = "olto-demo-v2";
function seed() {
  const m = monday(today()), k = i => dkey(addDays(m, i));
  const plan = {}; plan[k(0)] = { Dinner: 0 }; plan[k(1)] = { Lunch: 10, Dinner: 3 }; plan[k(2)] = { Lunch: 9, Dinner: 4 };
  plan[k(3)] = { Dinner: 2 }; plan[k(4)] = { Dinner: 11 }; plan[k(5)] = { Dinner: 6 }; plan[k(6)] = { Lunch: 8 };
  const t = dkey(today()); plan[t] = Object.assign({ Lunch: 9, Dinner: 4 }, plan[t] || {});
  const st = {
    saved: { 0: ["Weeknight"], 1: [], 2: [], 4: ["Weeknight"], 5: [], 3: [] }, colls: ["Weeknight", "Sunday ideas", "Freezer"],
    plan, list: [], drinks: {}, goal: 2000, recent: ["polenta", "high protein lunch"], ratings: {}, notes: {}, mine: {}, serv: {}, votes: {}, reviews: {},
    units: "metric", diet: ["High protein", "Dairy-free"], notifs: { "Weekly recipes": 1, "Planner reminder": 1, "Cooking timers": 1, "New recipes": 0, "Offers and news": 0 },
    profile: { name: "Emma", email: "emma@example.com" }, premium: false, onboarded: false
  };
  st.drinks[t] = [{ k: "Coffee", ml: 250, t: "08:10" }, { k: "Water", ml: 500, t: "12:30" }, { k: "Tea", ml: 250, t: "14:05" }, { k: "Water", ml: 250, t: "15:40" }];
  st.list = buildList(plan, Array.from({ length: 7 }, (_, i) => k(i)));
  st.list.slice(0, 4).forEach(i => i.done = true);
  return st;
}
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function resetDemo() { try { localStorage.removeItem(KEY); sessionStorage.clear(); } catch (e) {} location.reload(); }

/* Un jour du planning = [{ s: créneau, id: recette }]. L'ancien format (un seul repas par créneau) est converti. */
const asMeals = v => Array.isArray(v) ? v : Object.keys(v || {}).map(s => ({ s, id: v[s] }));
const planAdd = (k, s, id) => (S.plan[k] = S.plan[k] || []).push({ s, id });

/* ---------- liste de courses ---------- */
function qtyStr(n, u) { const x = Math.round(n * 10) / 10; return (String(x).replace(/\.0$/, "")) + (u ? " " + u : ""); }
function buildList(plan, dates, base) {
  const items = (base || []).slice();
  dates.forEach(d => asMeals(plan[d]).forEach(({ id }) => {
    const r = RID[id]; if (!r) return;
    ((S && S.mine && S.mine[id] && S.mine[id].ing) || r.ing).forEach(g => {
      const ex = items.find(i => i.name === g.name && i.u === g.u && !i.manual);
      if (ex) { ex.n += g.n; if (ex.src.indexOf(r.name) < 0) ex.src += ", " + r.name; }
      else items.push({ id: "i" + Math.random().toString(36).slice(2, 8), name: g.name, n: g.n, u: g.u, aisle: g.aisle, src: r.name, done: false });
    });
  }));
  return items;
}
if (!S || !S.plan) { S = null; S = seed(); save(); }
/* Une version adaptée par l'IA est une recette à part, privée, reconstruite à partir de l'originale. */
function addAdapted(a) { RID[a.id] = Object.assign({}, RID[a.from], a, { free: false, adapted: true }); }
(S.adapted || []).forEach(addAdapted);
Object.keys(S.plan).forEach(k => { S.plan[k] = asMeals(S.plan[k]); });
const AISLES = ["Produce", "Dairy", "Meat and fish", "Pantry", "Bakery", "Other"];

/* ---------- gabarits ---------- */
const ico = (n, c, st) => '<svg class="ico ' + (c || "") + '" aria-hidden="true"' + (st ? ' style="' + st + '"' : "") + '><use href="#i-' + n + '"/></svg>';
const photoCss = r => "--bg:" + r.bg + ";--f:" + r.f + ";--g:" + r.g + ";--img:url(../photos/" + r.photo + ".webp)";
const photo = (r, extra) => '<div class="photo real" style="' + photoCss(r) + '"><span class="plate"></span>' + (extra || "") + "</div>";
const isSaved = id => Object.prototype.hasOwnProperty.call(S.saved, id);
function rcard(r) {
  const tag = (r.free ? '<span class="tag tag-free tl-top">Free</span>' : S.premium ? "" : '<span class="tag tag-prem tl-top">' + ico("lock", "sm", "width:12px;height:12px") + "Premium</span>") + '<span class="tag tag-src tl">' + (r.src === "jb" ? "Olto" : "Library") + "</span>";
  const heart = '<button class="circ ghost tr' + (isSaved(r.id) ? " on" : "") + '" data-a="heart" data-id="' + r.id + '" aria-label="Save recipe">' + ico("heart") + "</button>";
  return '<article class="rc" data-a="recipe" data-id="' + r.id + '"><div class="photo real" style="' + photoCss(r) + '"><span class="plate"></span>' + tag + heart + "</div><h3>" + esc(r.name) +
    '</h3><div class="meta"><span>' + ico("clock") + fmtMin(r.mins) + "</span><span>" + (r.adapted ? ico("spark") + "Your version" : ico("star") + '<b class="num" style="color:var(--ink)">' + r.rate + "</b> (" + r.votes + ")") + '</span></div><div class="hl-row"><span class="hl t-bold num">' + r.prot + " g protein</span></div></article>";
}
const grid = list => '<div class="grid">' + list.map(rcard).join("") + "</div>";
const hcard = r => '<article class="hc" data-a="recipe" data-id="' + r.id + '">' + photo(r, r.free ? '<span class="tag tag-free tl-top">Free</span>' : "") + "<b>" + esc(r.name) + "</b><span>" + ico("clock", "sm") + fmtMin(r.mins) + " · " + r.prot + " g protein</span></article>";
const navHtml = active => '<nav class="nav"><div class="nav-brand">' + ico("hat", "lg") + "</div>" + [["Home", "home", "home"], ["Recipes", "book", "recipes"], ["Planner", "cal", "planner"], ["List", "cart", "list"]]
  .map(t => '<a class="nav-i' + (t[0] === active ? " on" : "") + '" data-a="nav" data-v="' + t[2] + '">' + ico(t[1]) + "<span>" + t[0] + "</span></a>").join("") + "</nav>";
const shell = (inner, active, split) => '<div class="app"><main class="main">' + inner + "</main>" + navHtml(active) + "</div>";
const topbar = (title, o) => { o = o || {}; return '<div class="topbar"><div style="display:flex;gap:12px;align-items:center">' + (o.back ? '<span class="circ" data-a="back">' + ico("chev-l") + "</span>" : "") + '<h1 class="t-h1">' + title + '</h1></div><div class="tools">' + (o.pre || "") +
  (o.heart === false ? "" : '<button class="circ" data-a="go" data-v="saved" aria-label="Saved">' + ico("heart") + "</button>") + '<span class="av" data-a="go" data-v="me">' + esc(S.profile.name.charAt(0).toUpperCase()) + "</span></div></div>"; };
const chipsH = (items, on, grp) => '<div class="chips">' + items.map((t, i) => '<span class="chip' + (i === on ? " on" : "") + '" data-a="chip" data-g="' + grp + '" data-i="' + i + '">' + esc(t) + "</span>").join("") + "</div>";
const btn = (t, cls, icon, a) => '<button class="btn ' + (cls || "btn-primary") + ' l block"' + (a ? ' data-a="' + a + '"' : "") + ">" + (icon ? ico(icon, "sm") : "") + t + "</button>";
const sheet = (title, body, foot, tall) => '<div class="scrim"><div class="sheet' + (tall ? " tall" : "") + '"><span class="grab"></span><button class="circ close" data-a="back" aria-label="Close">' + ico("x") + '</button><h2 class="t-h2" style="padding-inline-end:44px">' + title + "</h2>" + (body || "") + (foot || "") + "</div></div>";
const searchbar = (ph, o) => { o = o || {}; return '<div class="tools" style="gap:10px"><div class="search"' + (o.input ? ' style="box-shadow:inset 0 0 0 1.5px var(--ink);background:#fff"' : ' data-a="go" data-v="search"') + ">" + ico("search") +
  (o.input ? '<input id="q" class="sinp" type="search" enterkeyhint="search" autocomplete="off" placeholder="' + ph + '" value="' + esc(o.value || "") + '">' : "<span>" + ph + "</span>") + "</div>" +
  (o.filt ? '<button class="circ" style="width:48px;height:48px" data-a="go" data-v="s:filters" aria-label="Filters">' + ico("sliders") + "</button>" : "") + "</div>"; };
const stars = (n, act) => Array.from({ length: 5 }, (_, i) => '<svg class="ico' + (i >= n ? " off" : "") + '"' + (act ? ' data-a="star" data-i="' + (i + 1) + '"' : "") + '><use href="#i-star"/></svg>').join("");
const empty = (icon, h, p, foot) => '<div class="empty" style="padding:28px 8px"><span class="big">' + ico(icon) + '</span><h2 class="t-h2">' + h + '</h2><p class="t-body" style="color:var(--ink-2);max-width:30ch">' + p + "</p>" + (foot || "") + "</div>";

/* ---------- boissons ---------- */
const DRINKS = { Water: "#19b5ff", Coffee: "#c2651f", Tea: "#3fcf5a", Juice: "#ff9100", Milk: "#ffd54a", Smoothie: "#ff4d94", Soda: "#9a5cff", Other: "#00c9b7" };
/* Récipients dessinés en SVG : l'anse fait partie de la tasse. */
const CUPS = {
  glass: c => '<path d="M9 6h22l-3 33a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4z" fill="' + c + '" fill-opacity=".22"/><path d="M10.2 18h19.600L28 39a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4z" fill="' + c + '"/><path d="M14 22l1.300 15" stroke="#fff" stroke-opacity=".6" stroke-width="2.400" stroke-linecap="round"/>',
  mug: c => '<path d="M28 19h3a7.500 7.500 0 0 1 0 15h-4" fill="none" stroke="' + c + '" stroke-width="4" stroke-linecap="round"/><path d="M5 13h24v22a8 8 0 0 1-8 8h-8a8 8 0 0 1-8-8z" fill="' + c + '"/><path d="M11 19v14" stroke="#fff" stroke-opacity=".55" stroke-width="2.400" stroke-linecap="round"/><path d="M13 8c-2-2 2-3 0-6M21 8c-2-2 2-3 0-6" fill="none" stroke="' + c + '" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>',
  can: c => '<rect x="12" y="4" width="16" height="4" rx="1.500" fill="#c9c5bd"/><rect x="9" y="7" width="22" height="37" rx="7" fill="' + c + '"/><path d="M14 14v22" stroke="#fff" stroke-opacity=".55" stroke-width="2.400" stroke-linecap="round"/>',
  bot: c => '<rect x="15" y="2" width="10" height="6" rx="2" fill="' + c + '"/><path d="M16 8h8v5c5 2 8 5 8 10v17a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5V23c0-5 3-8 8-10z" fill="' + c + '" fill-opacity=".22"/><path d="M8 26h24v14a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z" fill="' + c + '"/><path d="M13 29v11" stroke="#fff" stroke-opacity=".6" stroke-width="2.400" stroke-linecap="round"/>'
};
const vessel = (k, shape, size) => { shape = shape || ({ Coffee: "mug", Tea: "mug", Soda: "can" }[k] || "glass"); return '<span class="cup ' + (size || "") + '"><svg viewBox="0 0 40 48" aria-hidden="true">' + CUPS[shape](DRINKS[k]) + "</svg></span>"; };
const todayLog = () => S.drinks[dkey(today())] || (S.drinks[dkey(today())] = []);
const drinkTotal = () => todayLog().reduce((a, x) => a + x.ml, 0);
function glassLayers() {
  const gl = [[]]; let room = S.goal;
  todayLog().forEach(x => { let ml = x.ml; while (ml > 0) { const take = Math.min(room, ml); gl[gl.length - 1].push({ k: x.k, ml: take }); ml -= take; room -= take; if (room === 0 && ml > 0) { gl.push([]); room = S.goal; } } });
  return gl;
}
const glassOne = (layers, cls, p) => '<div class="dg ' + (cls || "") + (p && p.pop ? " pop" : "") + '"><div class="dg-liq' + (p ? " still" : "") + '">' + layers.map((x, i) => '<i class="' + (p && p.last && i === layers.length - 1 ? "new" : "") + '" style="height:' + (x.ml * 100 / S.goal) + "%;background:" + DRINKS[x.k] + '"></i>').join("") + '</div><div class="dg-marks"><i></i><i></i><i></i></div></div>';
function glass(cls) { const gl = glassLayers(), p = UI.pour; return '<div class="dg-set' + (gl.length > 1 ? " multi" : "") + '">' + gl.map((l, gi) => glassOne(l, cls, p && { last: gi >= p.n - 1, pop: gi >= p.n })).join("") + "</div>"; }
const overMl = () => Math.max(0, drinkTotal() - S.goal);
const leftTxt = () => overMl() ? "+" + overMl() + " ml over your goal" : drinkTotal() >= S.goal ? "Goal reached" : (S.goal - drinkTotal()) + " ml to go";
const litres = ml => String(Math.round(ml / 10) / 100).replace(/0$/, "");
function drinksCard() {
  const t = drinkTotal(), shelf = ["Water", "Coffee", "Tea"].map(k => '<button class="dg-add tint" style="--c:' + DRINKS[k] + '" data-a="drink" data-k="' + k + '" data-ml="250">' + vessel(k) + "<b>" + k + "</b><span>+250 ml</span></button>").join("") +
    '<button class="dg-add tint more" style="--c:#8d877d" data-a="go" data-v="s:drink-add"><span class="cup plus">' + ico("plus") + "</span><b>More</b><span>other drink</span></button>";
  return '<section class="hs"><div class="sh">Drinks today<button class="dots" data-a="go" data-v="s:drink-menu" aria-label="Drinks options">•••</button></div><div class="dk drk-card"><div class="dg-top" data-a="go" data-v="drinks">' + glass() + '<div class="dg-read"><b class="dg-total">' + litres(t) + ' L</b><span>of ' + litres(S.goal) + ' L goal</span><em class="dg-left' + (t > S.goal ? " over" : "") + '">' + leftTxt() + '</em></div></div><div class="dg-shelf">' + shelf + "</div></div></section>";
}
function addDrink(k, ml, name) {
  const n = new Date(); todayLog().push({ k, ml, name: name || undefined, t: pad(n.getHours()) + ":" + pad(n.getMinutes()) });
  save(); const was = drinkTotal() - ml < S.goal && drinkTotal() >= S.goal; return was;
}

/* ---------- recherche et filtres ---------- */
const UI = { chip: { all: 0, category: 0, results: 0 }, fil: [], sort: "Popular", coll: 0, q: "", dsel: { k: "Water", ml: 250 }, tab: "ing", cat: "Pasta" };
const CHIPS = { category: ["All", "Under 30 min", "One-pot", "Vegetarian", "High protein"], results: ["All", "Under 30 min", "High protein", "Free only"] };
function chipPass(r, label) {
  switch (label) {
    case "Dinner": return r.meal === "Dinner"; case "Under 30 min": return r.mins <= 30; case "High protein": return r.tags.indexOf("High protein") >= 0;
    case "Vegetarian": return r.tags.indexOf("Vegetarian") >= 0 || r.tags.indexOf("Vegan") >= 0; case "One-pot": return r.cat === "Sheet-pan" || r.cat === "Soups"; case "Free only": return r.free; default: return true;
  }
}
const FILTERS = [["I want something", ["High protein", "Speedy", "Easy", "Budget friendly", "Good to freeze", "Good to reheat", "Healthy"]],
  ["Only show me", ["Vegetarian", "Nut-free", "Egg-free", "Gluten-free", "Dairy-free", "Pescatarian", "Vegan"]], ["What kind of meal", ["Dinner", "Lunch", "Breakfast", "Snacks", "Sides", "Dessert"]], ["From", ["Olto", "Library"]]];
function filPass(r, f) {
  if (f === "Speedy") return r.mins <= 30; if (f === "Snacks") return r.meal === "Snacks"; if (["Dinner", "Lunch", "Breakfast", "Sides", "Dessert"].indexOf(f) >= 0) return r.meal === f;
  if (f === "Olto") return r.src === "jb"; if (f === "Library") return r.src === "lib"; if (f === "Nut-free" || f === "Egg-free" || f === "Gluten-free" || f === "Dairy-free") return r.tags.indexOf(f) >= 0 || r.tags.indexOf("Vegan") >= 0 || (f === "Egg-free" && !r.ing.some(i => /egg/.test(i.name)));
  return r.tags.indexOf(f) >= 0;
}
const applyFil = (list, fil) => list.filter(r => (fil || UI.fil).every(f => filPass(r, f)));
function sortList(list) { return UI.sort === "Latest" ? list.slice().sort((a, b) => b.id - a.id) : list.slice().sort((a, b) => b.votes - a.votes); }
function searchRecipes(q) {
  const t = q.toLowerCase().split(/\s+/).filter(Boolean); if (!t.length) return [];
  return RECIPES.filter(r => { const hay = (r.name + " " + r.cat + " " + r.meal + " " + r.tags.join(" ") + " " + r.ing.map(i => i.name).join(" ")).toLowerCase(); return t.every(x => hay.indexOf(x) >= 0); });
}

/* ---------- toast ---------- */
const toastEl = document.getElementById("toast");
function toast(msg, act) {
  toastEl.innerHTML = esc(msg) + (act ? ' <a data-a="toastact">' + esc(act.label) + "</a>" : "");
  toastEl.className = "on" + (act ? " act" : ""); toast.fn = act && act.fn; clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.className = "", act ? 4200 : 1900);
}
const soon = () => toast("Pas encore dans la maquette");

/* ---------- routeur ---------- */
const V = {}, ACT = {}, HOOK = {}, IN = {};
const view = document.getElementById("view");
let stack = [], timers = [];
const isSheet = v => v.indexOf("s:") === 0;
const cur = () => stack[stack.length - 1];
const NAV = ["home", "recipes", "planner", "list"];
function viewHtml(v, p) { if (V[v]) return V[v](p || {}); if (SCREENS[v]) return SCREENS[v]; return '<div class="app"><main class="main"><h1 class="t-h1">Missing</h1><p>' + esc(v) + "</p></main></div>"; }
const SKEL = { home: 1, recipes: 1, recipe: 1, category: 1, all: 1, browse: 1, saved: 1, planner: 1, list: 1, drinks: 1, me: 1, plan: 1 };
const sk = (w, h, r, m) => '<div class="skel" style="width:' + w + ";height:" + h + "px;border-radius:" + (r == null ? 10 : r) + "px;flex:none" + (m ? ";margin:" + m : "") + '"></div>';
function skeleton(v) {
  if (v === "recipe") return '<div class="app"><main class="main" style="padding:0;gap:14px;display:flex;flex-direction:column">' + sk("100%", 300, 0) + '<div style="padding:0 20px;display:grid;gap:12px;justify-items:center">' + sk("70%", 30, 12) + sk("45%", 16) + sk("90%", 14) + sk("80%", 14) + '<div style="display:flex;gap:10px;width:100%">' + sk("33%", 58, 18) + sk("33%", 58, 18) + sk("33%", 58, 18) + "</div>" + sk("100%", 48, 24) + [1, 2, 3, 4].map(() => sk("100%", 22)).join("") + "</div></main>" + navHtml("Recipes") + "</div>";
  const card = '<div style="display:grid;gap:8px">' + sk("100%", 150, 22) + sk("80%", 14) + sk("50%", 12) + "</div>";
  const row = '<div style="display:flex;gap:12px">' + sk("46%", 20, 10) + sk("20%", 20, 10) + "</div>";
  return shell('<div style="display:flex;justify-content:space-between;align-items:center;padding-top:4px">' + sk("46%", 32, 12) + '<div style="display:flex;gap:8px">' + sk("40px", 40, 99) + sk("40px", 40, 99) + "</div></div>" + sk("100%", 120, 22) + row +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">' + card + card + card + card + "</div>", { home: "Home", planner: "Planner", list: "List" }[v] || "Recipes");
}
/* --- Passages de l'onboarding : entre deux questions le contenu glisse, sinon une vague (ou le cercle) recouvre l'écran. */
function obPass(old, el, dir) {
  view.appendChild(el);
  const paper = x => !!x.querySelector(".o2-paper"), slide = (dir === "ob-slide" || dir === "ob-back") && paper(old) && paper(el);
  const kind = slide ? dir : dir === "ob-drop" ? dir : "ob-wave";
  const ms = slide ? 640 : kind === "ob-drop" ? 560 : 900;
  el.classList.add(kind);
  if (slide) { el.classList.add("ob-over", "ob-quiet"); old.classList.add("ob-under"); if (dir === "ob-back") old.classList.add("back"); }
  const wave = kind === "ob-wave" ? waveIn(el, ms) : null;
  busy(ms);
  setTimeout(() => { old.remove(); el.classList.remove(kind, "ob-over"); if (wave) wave.cancel(); }, ms - 10);
}
/* la même vague que le bas de page, qui monte en s'amplifiant puis s'aplanit */
function waveIn(el, ms) {
  if (!el.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  const w = el.offsetWidth, h = el.offsetHeight, x = n => (n * w / 390).toFixed(1);
  const shape = (y, k) => { const a = (y + 12 * k).toFixed(1), b = (y - 14 * k).toFixed(1); y = y.toFixed(1);
    return 'path("M0 ' + y + "C" + x(28) + " " + y + " " + x(46) + " " + a + " " + x(92) + " " + a + "C" + x(140) + " " + a + " " + x(148) + " " + b + " " + x(195) + " " + b + "C" + x(242) + " " + b + " " + x(250) + " " + a + " " + x(298) + " " + a + "C" + x(344) + " " + a + " " + x(362) + " " + y + " " + w + " " + y + "L" + w + " " + h + "L0 " + h + 'Z")'; };
  return el.animate([{ clipPath: shape(h + 30, 1) }, { clipPath: shape(h * .5, 2.6), offset: .5 }, { clipPath: shape(-50, 1) }], { duration: ms, easing: "cubic-bezier(.45,0,.25,1)", fill: "both" });
}

/* --- Moteur d'affichage -------------------------------------------------------
   Principe : un écran = un cadre (.scr) qui reste en place. Quand l'état change, on COMPARE le nouveau HTML
   au DOM existant et on ne touche que ce qui a changé (morph). Rien n'est rechargé : le défilement, le focus,
   les animations en cours et les transitions CSS (coches, hauteur de l'eau...) restent intacts.
   Un changement d'écran crée un nouveau cadre qui glisse par-dessus (ou découvre) l'ancien. */
function morphInto(parent, html) { const t = document.createElement("template"); t.innerHTML = html; morphKids(parent, t.content); }
function morphKids(a, b) {
  const ak = Array.from(a.childNodes).filter(n => !(n.dataset && n.dataset.ghost)), bk = Array.from(b.childNodes);
  bk.forEach((n, i) => {
    const o = ak[i];
    if (!o) return a.appendChild(n);
    if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName) return a.replaceChild(n, o);
    if (o.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
    if (o.isEqualNode(n)) return;
    patchEl(o, n);
  });
  for (let j = ak.length - 1; j >= bk.length; j--) ak[j].remove();
}
function syncAttrs(o, n) {
  Array.from(o.attributes).forEach(at => { if (!n.hasAttribute(at.name)) o.removeAttribute(at.name); });
  Array.from(n.attributes).forEach(at => { if (o.getAttribute(at.name) !== at.value) o.setAttribute(at.name, at.value); });
}
function patchEl(o, n) {
  const tag = o.nodeName;
  if (tag === "INPUT" || tag === "TEXTAREA") {
    const was = tag === "INPUT" ? o.getAttribute("value") : o.defaultValue, now = tag === "INPUT" ? n.getAttribute("value") : n.textContent;
    syncAttrs(o, n); if (tag === "TEXTAREA") o.defaultValue = now;
    if (was !== now && document.activeElement !== o) o.value = now || "";   // on ne touche pas à ce que la personne a tapé
    return;
  }
  syncAttrs(o, n); morphKids(o, n);
}
let frame = null, frameEntry = null, frameIdx = -1;
function baseOf() { let i = stack.length - 1; while (i > 0 && isSheet(stack[i].v)) i--; return { e: stack[i], i }; }
const mainEl = () => frame && $(".main", frame);
function saveScroll() { if (frame && frameEntry && !frameEntry.loading) { const m = mainEl(); if (m) frameEntry.sy = m.scrollTop; } }
function busy(ms) { view.classList.add("busy"); clearTimeout(busy.t); busy.t = setTimeout(() => view.classList.remove("busy"), ms); }
function frameHtml(base, top) { let h = base.loading ? skeleton(base.v) : viewHtml(base.v, base.p); if (isSheet(top.v) && !base.loading) h += viewHtml(top.v, top.p); return '<div class="sb"></div>' + h; }
function paint(kind) {
  timers.forEach(clearTimeout); timers = []; clearInterval(render.tick);
  const top = cur(), { e: base, i } = baseOf(), html = frameHtml(base, top);
  if (frame && base === frameEntry) {
    const had = $(".scrim:not([data-ghost])", frame), ghost = had ? had.cloneNode(true) : null;
    morphInto(frame, html);
    if (ghost && !$(".scrim:not([data-ghost])", frame)) { ghost.dataset.ghost = "1"; ghost.classList.add("out"); ghost.style.pointerEvents = "none"; frame.appendChild(ghost); setTimeout(() => ghost.remove(), 280); }
    if (kind === "reveal") { frame.classList.add("reveal"); setTimeout(() => frame && frame.classList.remove("reveal"), 500); }
  } else {
    const el = document.createElement("div"); el.className = "frame gf scr"; el.innerHTML = html;
    const old = frame, dir = kind || (i < frameIdx ? "pop" : "push");
    if (!old) view.appendChild(el);
    else if (dir === "tab" && $(".nav", old) && $(".nav", el)) { const same = frameEntry && frameEntry.v === base.v; morphInto(old, html); const m = $(".main", old); if (m) { if (same) m.scrollTo({ top: 0, behavior: "smooth" }); else m.scrollTop = 0; } if (!same) { old.classList.add("reveal"); setTimeout(() => old.classList.remove("reveal"), 500); } frameEntry = base; frameIdx = i; HOOKS(old, top); return; }
    else if (dir === "pop") { view.insertBefore(el, old); el.classList.add("in-pop"); old.classList.add("out-pop"); busy(400); setTimeout(() => { old.remove(); el.classList.remove("in-pop"); }, 390); }
    else if (dir === "push") { view.appendChild(el); el.classList.add("in-push"); old.classList.add("under"); busy(400); setTimeout(() => { old.remove(); el.classList.remove("in-push"); }, 390); }
    else if (dir.indexOf("ob-") === 0) obPass(old, el, dir);
    else { view.appendChild(el); el.classList.add("in-fade"); busy(320); setTimeout(() => { old.remove(); el.classList.remove("in-fade"); }, 310); }
    frame = el; frameEntry = base; frameIdx = i;
    const m = $(".main", el); if (m && base.sy) m.scrollTop = base.sy;
  }
  UI.pour = null;
  if (base.loading) timers.push(setTimeout(() => { base.loading = false; if (frameEntry === base) paint("reveal"); }, base.ms || 380));
  else HOOKS(frame, top);
}
const HOOKS = (el, top) => (HOOK[top.v] || (() => 0))(el, top.p);
const render = () => paint();
function go(v, p, o) {
  o = o || {}; if (!V[v] && !SCREENS[v]) return soon();
  saveScroll();
  const e = { v, p }; let kind;
  if (isSheet(v)) { if (o.swap && isSheet(cur().v)) stack[stack.length - 1] = e; else stack.push(e); return paint(); }
  if (o.reset) { const bothTabs = NAV.indexOf(v) >= 0 && NAV.indexOf(baseOf().e.v) >= 0; stack = [e]; kind = bothTabs ? "tab" : "fade"; }
  else if (o.replace) { stack[stack.length - 1] = e; kind = "fade"; }
  else { if (SKEL[v] && !o.keep) { e.loading = true; e.ms = 380; } stack.push(e); kind = o.kind || (o.fade ? "fade" : "push"); }
  paint(kind);
}
const isAuto = e => /^ob\d+$/.test(e.v) && OBAUTO[+e.v.slice(2)] !== undefined;
function back() { if (stack.length > 1) { const was = cur(); stack.pop(); while (stack.length > 1 && isAuto(cur())) stack.pop(); paint(isSheet(was.v) ? undefined : /^ob\d/.test(was.v) && /^ob\d/.test(cur().v) ? "ob-back" : "pop"); } }
function backTo(v) { const i = stack.map(x => x.v).lastIndexOf(v); if (i < 0) return go(v, {}, { reset: true }); stack.length = i + 1; paint("pop"); }
function refresh() { paint(); }
function closeSheets() { while (stack.length > 1 && isSheet(cur().v)) stack.pop(); paint(); }
addEventListener("popstate", () => { history.pushState({}, ""); back(); });

/* ---------- actions communes ---------- */
ACT.nav = n => go(n.dataset.v, {}, { reset: true });
ACT.back = () => back();
const needPrem = id => !S.premium && !(RID[id] && RID[id].free);
ACT.go = n => { const p = n.dataset.p ? JSON.parse(n.dataset.p) : {}; if (n.dataset.v === "s:ai" && !S.premium) return go("s:prem", { id: p.id, why: "ai" }); go(n.dataset.v, p); };
ACT.recipe = n => go("recipe", { id: +n.dataset.id, tab: "ing" });
ACT.toastact = () => { if (toast.fn) toast.fn(); toastEl.className = ""; };
toastEl.addEventListener("click", e => { if (e.target.closest("[data-a=toastact]")) ACT.toastact(); });
/* Coeur : on enregistre tout de suite (il se remplit) et on propose les collections. Sans Premium : la fenêtre Premium. */
function tapSave(id) {
  if (!S.premium) return go("s:prem", { id, why: "save" });
  if (!isSaved(id)) { S.saved[id] = []; save(); }
  go("s:collections", { id });
}
ACT.heart = (n, e) => { e.stopPropagation(); tapSave(+n.dataset.id); };
ACT.chip = n => { UI.chip[n.dataset.g] = +n.dataset.i; refresh(); };

view.addEventListener("click", e => {
  const t = e.target, top = cur();
  if (isSheet(top.v) && !t.closest(".sheet,.mqm") && !t.closest(".ck-alert")) return back();
  const n = t.closest("[data-a]");
  if (n && view.contains(n) && ACT[n.dataset.a]) { e.preventDefault(); return ACT[n.dataset.a](n, e); }
  if (SCREENS[top.v]) staticClick(t);
});
view.addEventListener("input", e => { const f = IN[e.target.id]; if (f) f(e.target); });
view.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "q") { const q = e.target.value.trim(); if (q) { S.recent = [q].concat(S.recent.filter(x => x !== q)).slice(0, 6); save(); e.target.blur(); } } });

/* ---------- écrans statiques (réglages, abonnement) ---------- */
const run = (a, n) => {
  if (typeof a === "function") return a(n);
  const c = a.charAt(0), k = a.slice(1);
  if (a === "<") return back(); if (c === "~") { stack.pop(); return go(k); } if (c === "!") return go(k, {}, { reset: true }); if (c === "^") return backTo(k);
  go(a);
};
const T = (msg, a) => n => { toast(msg); run(a, n); };
const seg = n => { Array.from(n.parentElement.children).forEach(x => x.classList.remove("on")); n.classList.add("on"); };
const tog = n => n.classList.toggle("on");
function meRow(n) {
  const t = n.textContent.trim(), m = { "Plan and billing": "plan", "Edit profile": "profile", "Food preferences": "diet", "Units and language": "units", "Notifications": "notifs", "Export my data": "export", "Help and contact": "help", "Sign out": "signout", "Delete my account": "del1" };
  for (const k in m) if (t.indexOf(k) === 0) return go(m[k]); soon();
}
const RULES = {
  open: [[".btn", null, () => { try { sessionStorage.setItem("olto-seen", "1"); } catch (e) {} S.onboarded ? go("home", {}, { reset: true }) : go("ob0", {}, { kind: "ob-wave" }); }]],
  me: [[".row", null, meRow]],
  profile: [[".btn", "Save", () => { const i = $$("input.input"); if (i[0] && i[0].value.trim()) S.profile.name = i[0].value.trim().split(" ")[0]; save(); toast("Profile saved"); back(); }]],
  diet: [[".chip", null, n => { const t = n.textContent.trim(), i = S.diet.indexOf(t); i < 0 ? S.diet.push(t) : S.diet.splice(i, 1); n.classList.toggle("on"); save(); }], [".btn", "Save", T("Preferences saved", "<")]],
  units: [["button", "Metric", n => { S.units = "metric"; save(); seg(n); }], ["button", "US", n => { S.units = "us"; save(); seg(n); }]],
  notifs: [["button[aria-label]", null, n => { S.notifs[n.getAttribute("aria-label")] = n.classList.toggle("on") ? 1 : 0; save(); }]],
  help: [[".btn", "Send", "help-sent"]], "help-sent": [[".btn", "Back to Me", "!me"]],
  del1: [[".btn", "Continue", "del2"], [".btn", "Keep my", "!me"]], del2: [[".btn", "Email me", "del3"], [".btn", "Cancel", "!me"]],
  del3: [[".btn", "Delete", () => { toast("Demo data reset"); setTimeout(resetDemo, 600); }], [".btn", "Keep my", "!me"]],
  signout: [[".btn", "Sign out", T("Demo: you stay signed in", "<")], [".btn", "Cancel", "<"]],
  export: [[".btn", "Request", "export-done"]], "export-done": [[".btn", "Back to Me", "!me"]],
  plan: [[".row", "Change plan", "change-plan"], [".row", "Receipts", "receipts"], [".lnk-btn", null, "cancel1"]],
  "change-plan": [[".btn", "Switch", T("Plan changed (demo)", "<")]],
  cancel1: [[".btn", "Continue", "cancel2"], [".btn", "Keep my plan", "^plan"]], cancel2: [[".btn", "Pause", T("Paused for a month (demo)", "^plan")], [".btn", "No thanks", "cancel3"]],
  cancel3: [[".btn", "Cancel my plan", "cancelled"], [".btn", "Keep my plan", "^plan"]], cancelled: [[".btn", "Back to the app", "!home"], [".btn", "I changed", "reactivate"]],
  reactivate: [[".btn", "Reactivate", T("Plan reactivated (demo)", "^plan")]],
  video: [[".btn", "See instructions", "<"], [".circ", null, "<"]],
  "list-done": [[".btn", "Clear", () => { S.list = []; save(); toast("List cleared"); go("list", {}, { reset: true }); }], [".btn", "Keep", "<"]]
};
const GLOBAL = [["[aria-label=Close]", null, "<"], ["[aria-label=Back]", null, "<"], [".topbar .circ:not([aria-label])", null, "<"],
  [".nav-i", null, n => { go(NAV[Array.from(n.parentElement.querySelectorAll(".nav-i")).indexOf(n)], {}, { reset: true }); }], [".tools .av", null, "me"]];
const match = (n, r) => n.matches(r[0]) && (!r[1] || n.textContent.trim().indexOf(r[1]) === 0);
function staticClick(t) {
  const top = cur(), sheetOpen = $(".scrim");
  for (let n = t; n && n !== view; n = n.parentElement) for (const L of [RULES[top.v] || [], GLOBAL]) for (const r of L) if (match(n, r)) return run(r[2], n);
  const b = t.closest(".btn,.row"); if (sheetOpen && b) return back();
  if (t.closest("button,.btn,.row,a,.circ")) soon();
}
HOOK["gen-wait"] = () => { timers.push(setTimeout(() => { UI.genDone && UI.genDone(); }, 2400)); };
HOOK.profile = el => { const i = $$("input.input", el); if (i[0]) i[0].value = S.profile.name; };
HOOK.diet = el => $$(".chip", el).forEach(c => c.classList.toggle("on", S.diet.indexOf(c.textContent.trim()) >= 0));
HOOK.notifs = el => $$("button[aria-label]", el).forEach(b => { const v = S.notifs[b.getAttribute("aria-label")]; if (v !== undefined) b.classList.toggle("on", !!v); });
HOOK.units = el => $$("button", el).forEach(b => { if (/^(Metric|US)$/.test(b.textContent.trim())) b.classList.toggle("on", b.textContent.trim().toLowerCase() === S.units); });

/* ---------- Home ---------- */
const CATS = ["Pasta", "Fish", "Soups", "Breakfast", "Sheet-pan", "Bowls"];
const catRecipe = c => RECIPES.find(r => r.cat === c);
/* Le prochain repas : ce qui reste à manger aujourd'hui (demain après 22 h). */
function nextMeal() {
  const h = new Date().getHours(), late = h >= 22, d = late ? addDays(today(), 1) : today();
  const open = [["Breakfast", 10], ["Lunch", 15], ["Snack", 17], ["Dinner", 22]].filter(x => late || h < x[1]).map(x => x[0]);
  const p = S.plan[dkey(d)] || [], m = open.map(x => p.find(y => y.s === x)).find(Boolean), s = m && m.s;
  return { d, day: late ? "tomorrow" : "today", slot: s || open.find(x => x !== "Snack"), r: m ? RID[m.id] : null };
}
function nextCard() {
  if (!S.premium) {
    const back = lapsedPlan();
    return '<section class="hs"><div class="sh">Up next</div><div class="tn nothing" data-a="planprem"><div class="body"><small>' + (back ? "Your plan is waiting" : "Premium") + "</small><b>" + (back ? "Pick up your week where you left it" : "Plan your week with Premium") + "</b><span>" + (back ? "Restart your subscription to use your plan again." : "Know what’s for dinner, every night.") + '</span><button class="btn btn-primary s">' + ico("lock", "sm") + (back ? "Get Premium again" : "Try Premium for free") + "</button></div></div></section>";
  }
  const m = nextMeal(), slot = m.slot.toLowerCase();
  const body = m.r
    ? '<div class="tn" data-a="recipe" data-id="' + m.r.id + '">' + photo(m.r) + '<div class="body"><small>' + m.slot + " · " + m.day + "</small><b>" + esc(m.r.name) + "</b><span>" + ico("clock", "sm") + fmtMin(m.r.mins) + " · " + m.r.prot + ' g protein</span><button class="btn btn-primary s" data-a="cook" data-id="' + m.r.id + '">Start cooking</button></div></div>'
    : '<div class="tn nothing" data-a="planit" data-d="' + dkey(m.d) + '" data-s="' + m.slot + '"><div class="body"><small>Nothing planned</small><b>What’s for ' + slot + " " + (m.day === "today" ? "today" : "tomorrow") + '?</b><span>Pick a recipe and it shows up here.</span><button class="btn btn-primary s">Plan ' + slot + "</button></div></div>";
  return '<section class="hs"><div class="sh">Up next<a data-a="nav" data-v="planner">Open Planner</a></div>' + body + "</section>";
}
const catCards = () => '<div class="hrow bigcats">' + CATS.map(c => '<div class="bcat" data-a="go" data-v="category" data-p=\'{"c":"' + c + '"}\'>' + photo(catRecipe(c)) + "<i>" + c + "</i></div>").join("") + "</div>";
V.home = () => {
  const t = today();
  const date = DOWL[dow(t)] + " " + t.getDate() + " " + MON[t.getMonth()];
  const top = '<div class="topbar hello"><div><span class="t-small">' + date + '</span><h1 class="t-h1">Hello, ' + esc(S.profile.name) + '</h1></div><div class="tools"><button class="circ" data-a="go" data-v="saved" aria-label="Saved">' + ico("heart") + '</button><span class="av" data-a="go" data-v="me">' + esc(S.profile.name.charAt(0).toUpperCase()) + "</span></div></div>";
  const row = (title, list) => list.length ? '<section class="hs"><div class="sh">' + title + '<a data-a="nav" data-v="recipes">See all</a></div><div class="hrow bigrow">' + list.map(hcard).join("") + "</div></section>" : "";
  const savedL = Object.keys(S.saved).map(i => RID[i]);
  return shell('<div class="home">' + top + nextCard() + (S.hideDrinks ? "" : drinksCard()) + '<section class="hs"><div class="sh">What do you fancy?<a data-a="nav" data-v="recipes">See all</a></div>' + catCards() + "</section>" +
    row("Quick dinners", RECIPES.filter(r => r.mins <= 30 && r.meal !== "Snacks" && r.meal !== "Dessert").slice(0, 8)) + row("High protein", RECIPES.filter(r => r.tags.indexOf("High protein") >= 0).slice(0, 8)) +
    row("Your saved recipes", savedL.slice(0, 8)) + row("Free to try", RECIPES.filter(r => r.free)) + row("Sweet things", RECIPES.filter(r => r.meal === "Dessert" || r.meal === "Snacks")) + "</div>", "Home");
};
ACT.planit = n => { UI.pk = { tab: "Saved", q: "" }; go("s:pl-pick", { d: n.dataset.d, s: n.dataset.s }); };
const startPour = () => ({ n: glassLayers().length });
ACT.drink = n => { UI.pour = startPour(); const was = addDrink(n.dataset.k, +n.dataset.ml); if (was) toast("Goal reached for today"); refresh(); };
ACT.cook = (n, e) => { e.stopPropagation(); if (!S.premium) return go("s:prem", { id: +n.dataset.id, why: "cook" }); go("cook", { id: +n.dataset.id, step: 0 }); };

/* ---------- boissons ---------- */
const WEEKPAST = [{ Water: 1250, Coffee: 250, Juice: 250 }, { Water: 750, Tea: 250, Juice: 250 }, { Water: 1500, Coffee: 500 }, { Water: 1500, Coffee: 250, Tea: 500 }, { Water: 1000, Coffee: 500 }, { Water: 1500, Coffee: 250, Tea: 250 }];
V.drinks = () => {
  const log = todayLog(), t = drinkTotal(), tot = {}, named = {}; log.forEach(x => { tot[x.k] = (tot[x.k] || 0) + x.ml; const l = x.name || x.k; (named[l] = named[l] || { k: x.k, ml: 0 }).ml += x.ml; });
  const legend = Object.keys(named).map(l => '<span><i style="background:' + DRINKS[named[l].k] + '"></i>' + esc(l) + " <b>" + named[l].ml + " ml</b></span>").join("");
  const rows = log.map((x, i) => ({ x, i })).reverse().map(o => '<div class="row">' + vessel(o.x.k, "", "sm") + '<div class="body"><b>' + esc(o.x.name || o.x.k) + '</b><span class="val">' + o.x.t + '</span></div><span class="val">' + o.x.ml + ' ml</span><span class="x" data-a="deldrink" data-i="' + o.i + '">' + ico("x", "sm") + "</span></div>").join("");
  const hero = '<div class="dg-hero">' + glass("xl") + '<div class="dg-read"><b>' + litres(t) + " L</b><span>of " + litres(S.goal) + ' L goal</span><em class="dg-left' + (t > S.goal ? " over" : "") + '">' + leftTxt() + '</em><a data-a="go" data-v="s:drink-goal">Edit goal</a></div></div><div class="dg-legend">' + legend + "</div>";
  const days = Array.from({ length: 7 }, (_, i) => { const d = addDays(today(), i - 6), k = i === 6 ? tot : (S.drinks[dkey(d)] ? S.drinks[dkey(d)].reduce((a, x) => (a[x.k] = (a[x.k] || 0) + x.ml, a), {}) : WEEKPAST[i]); return { d, k, today: i === 6 }; });
  const cols = days.map(o => { const total = Object.values(o.k).reduce((a, b) => a + b, 0), bar = Object.keys(o.k).map(k => '<i style="height:' + (o.k[k] * 130 / 2500) + "px;background:" + DRINKS[k] + '"></i>').join("");
    const det = (o.today ? "Today" : DOW[dow(o.d)] + " " + o.d.getDate()) + " · " + (Object.keys(o.k).map(k => k + " " + o.k[k] + " ml").join(", ") || "nothing logged");
    return '<button class="dw-day' + (o.today ? " on" : "") + '" data-a="dwday" data-day="' + esc(det) + '"><span class="dw-bar">' + bar + "<b>" + litres(total) + "</b></span><em>" + DOW[dow(o.d)] + "</em></button>"; }).join("");
  const totals = days.map(o => Object.values(o.k).reduce((a, b) => a + b, 0));
  const week = '<div class="sh">Last 7 days</div><div class="dk dw"><p class="dw-sum"><b>' + (totals.reduce((a, b) => a + b, 0) / 7000).toFixed(1) + " L</b> a day on average · goal reached " + totals.filter(x => x >= S.goal).length + ' days</p><div class="dw-plot"><div class="dw-goal"><span>' + litres(S.goal) + ' L</span></div>' + cols + '</div><p class="dw-detail">Tap a day to see what you drank.</p></div>';
  return shell(topbar("Drinks", { back: true, heart: false }) + hero + '<div class="sh">Today</div><div class="rl">' + (rows || '<p class="t-small">Nothing logged yet.</p>') + "</div>" + btn("Add a drink", "btn-primary", "plus", "go").replace('data-a="go"', 'data-a="go" data-v="s:drink-add"') + week + '<div class="list"><div class="row" data-a="drinkshome"><div class="body"><b style="font-weight:600">Show on Home screen</b></div><span class="switch' + (S.hideDrinks ? "" : " on") + '"></span></div></div>', "Home");
};
ACT.deldrink = n => { todayLog().splice(+n.dataset.i, 1); save(); refresh(); };
ACT.dwday = n => { const w = n.closest(".dw"); $$(".dw-day", w).forEach(x => x.classList.toggle("on", x === n)); $(".dw-detail", w).textContent = n.dataset.day; };
V["s:drink-add"] = () => {
  const sel = UI.dsel;
  const kinds = Object.keys(DRINKS).map(k => '<button class="dg-pick tint' + (sel.k === k ? " on" : "") + '" style="--c:' + DRINKS[k] + '" data-a="dpick" data-k="' + k + '">' + vessel(k) + "<b>" + k + "</b></button>").join("");
  const mine = (S.myDrinks || []).map(n => '<span class="chip' + (sel.name === n ? " on" : "") + '" data-a="dname" data-n="' + esc(n) + '">' + esc(n) + "</span>").join("");
  const name = sel.k === "Other" ? '<div class="field"><label for="dname">What is it?</label><input id="dname" class="input" maxlength="24" autocomplete="off" placeholder="e.g. Cappuccino" value="' + esc(sel.name || "") + '"></div>' + (mine ? '<div class="chips">' + mine + "</div>" : "") : "";
  const sizes = [["Glass", 250, ""], ["Mug", 350, "mug"], ["Bottle", 500, "bot"], ["Large", 750, "bot"]].map(s => '<button class="dg-pick' + (sel.ml === s[1] ? " on" : "") + '" data-a="dpick" data-ml="' + s[1] + '">' + vessel(sel.k, s[2] || "glass") + "<b>" + s[0] + "</b><span>" + s[1] + " ml</span></button>").join("");
  return sheet("Add a drink", '<div class="dg-grid">' + kinds + "</div>" + name + '<div class="fgroup"><h4>Size</h4><div class="dg-grid">' + sizes + "</div></div>", btn("Add " + sel.ml + " ml", "btn-primary", "", "dadd"), true);
};
IN.dname = el => { UI.dsel.name = el.value; };
ACT.dname = n => { UI.dsel.name = n.dataset.n; $("#dname").value = n.dataset.n; refresh(); };
ACT.dpick = n => { if (n.dataset.k) UI.dsel.k = n.dataset.k; if (n.dataset.ml) UI.dsel.ml = +n.dataset.ml; refresh(); };
ACT.dadd = () => {
  const { k, ml } = UI.dsel, name = k === "Other" ? (UI.dsel.name || "").trim() : "";
  if (name) S.myDrinks = [name].concat((S.myDrinks || []).filter(x => x !== name)).slice(0, 4);
  UI.pour = startPour(); const was = addDrink(k, ml, name); back(); toast(was ? "Goal reached for today" : (name || k) + " added");
};
V["s:drink-menu"] = () => {
  const opt = (ic, t, a, extra) => '<div class="row" data-a="' + a + '"' + (extra || "") + '><span class="lead">' + ico(ic) + '</span><div class="body"><b style="font-weight:500">' + t + "</b></div></div>";
  return sheet("Drinks", '<div class="list">' + opt("glass", "See details and history", "drinkpage") + opt("edit", "Edit daily goal", "drinkgoal") + opt("x", "Hide from Home", "drinkshome") + "</div>");
};
ACT.drinkpage = () => { stack.pop(); go("drinks"); };
ACT.drinkgoal = () => go("s:drink-goal", {}, { swap: true });
ACT.drinkshome = () => {
  S.hideDrinks = !S.hideDrinks; save(); const fromMenu = cur().v === "s:drink-menu"; fromMenu ? back() : refresh();
  if (fromMenu) toast("Drinks hidden from Home", { label: "Undo", fn: () => { S.hideDrinks = false; save(); refresh(); } });
};
V["s:drink-goal"] = () => sheet("Your daily goal", '<div class="dk-pick"><span class="stepper big"><i data-a="goal" data-d="-250">−</i><b>' + litres(S.goal) + ' L</b><i data-a="goal" data-d="250">+</i></span><span class="t-small">a day · about ' + Math.round(S.goal / 250) + " glasses</span></div>", btn("Save goal", "btn-primary", "", "back"));
ACT.goal = n => { S.goal = Math.max(1000, Math.min(4000, S.goal + +n.dataset.d)); save(); refresh(); };

/* ---------- Recipes ---------- */
const filBar = () => UI.fil.length ? '<div class="cnt-line"><span><b>' + applyFil(RECIPES).length + " recipes</b> · " + UI.fil.map(esc).join(", ") + '</span><a data-a="filclear" style="text-decoration:underline">Clear</a></div>' : "";
/* Classements de la page Recipes (exemples : au backend, ces champs viennent de la base et du back-office). */
const CUISINE = { Italian: [0, 6, 11], Mexican: [19], Asian: [5], Mediterranean: [3, 7] };
const INGR = { Salmon: /salmon/i, Chicken: /chicken(?! (stock|broth))/i, Eggs: /\beggs?\b/i, Pasta: /pappardelle|macaroni|spaghetti|penne|\bpasta\b|soba|\bmac\b/i, Chocolate: /chocolate/i };
const tagged = t => RECIPES.filter(r => r.tags.indexOf(t) >= 0);
const COLLECTIONS = { "Cosy winter bowls": () => RECIPES.filter(r => r.cat === "Soups" || r.cat === "Pasta"), "Weeknight winners": () => tagged("Easy"), "Sweet weekend": () => RECIPES.filter(r => r.meal === "Snacks" || r.meal === "Dessert") };
const DIETS = ["High protein", "Vegetarian", "Healthy", "Budget friendly"];
const NEW_IDS = [19, 13, 16, 11];
const BROWSE = {
  time: v => ({ title: v + " min or less", list: RECIPES.filter(r => r.mins <= +v) }),
  coll: v => ({ title: v, list: COLLECTIONS[v]() }),
  diet: v => ({ title: v, list: tagged(v) }),
  world: v => ({ title: v, list: CUISINE[v].map(i => RID[i]) }),
  ingr: v => ({ title: v, list: RECIPES.filter(r => INGR[v].test(r.name) || r.ing.some(i => INGR[v].test(i.name))) }),
  new: () => ({ title: "New this week", list: NEW_IDS.map(i => RID[i]) })
};
const recipeCount = n => n + (n === 1 ? " recipe" : " recipes");
const goBrowse = (k, v) => ' data-a="go" data-v="browse" data-p=\'' + JSON.stringify({ k, v }) + "'";
const allChips = on => '<div class="chips">' + ["All recipes"].concat(CATS).map((t, i) => '<span class="chip' + (i === on ? " on" : "") + '" data-a="allchip" data-i="' + i + '">' + t + "</span>").join("") + "</div>";
const psec = (title, body, more) => '<section class="ps"><div class="sh">' + title + (more || "") + "</div>" + body + "</section>";
/* Une tuile de temps : la mosaïque montre des recettes propres à sa tranche, la liste prend tout ce qui est en dessous. */
const timeTile = (max, min, cls) => '<div class="tt ' + cls + '"' + goBrowse("time", String(max)) + ">" + RECIPES.filter(r => r.mins > min && r.mins <= max).slice(0, 4).map(r => photo(r)).join("") + "<b>" + max + "<small>min or less</small></b></div>";
V.recipes = () => {
  const fancy = '<div class="cats">' + CATS.map(c => '<div class="cat" data-a="go" data-v="category" data-p=\'{"c":"' + c + '"}\'>' + photo(catRecipe(c)) + "<i>" + c + "</i></div>").join("") + "</div>";
  const time = '<div class="tmos">' + timeTile(20, 0, "big") + timeTile(30, 20, "") + timeTile(45, 30, "") + "</div>";
  const colls = '<div class="hrow colls">' + Object.keys(COLLECTIONS).map((name, i) => { const list = COLLECTIONS[name](); return '<div class="clc"' + goBrowse("coll", name) + ">" + photo(list[i ? 1 : 0]) + "<i><b>" + name + "</b><small>" + recipeCount(list.length) + "</small></i></div>"; }).join("") + "</div>";
  const diet = '<div class="diet">' + DIETS.map((t, i) => '<div class="dtile"' + goBrowse("diet", t) + "><b>" + t + "<small>" + recipeCount(tagged(t).length) + "</small></b>" + photo(tagged(t)[[0, 3, 2, 3][i]]) + "</div>").join("") + "</div>";
  const world = '<div class="hrow world">' + Object.keys(CUISINE).map(k => '<div class="wd"' + goBrowse("world", k) + ">" + photo(RID[CUISINE[k][0]]) + "<i>" + k + "</i></div>").join("") + "</div>";
  const ingr = '<div class="hrow ingr">' + Object.keys(INGR).map(k => '<div class="ig"' + goBrowse("ingr", k) + ">" + photo(BROWSE.ingr(k).list[0]) + "<span>" + k + "</span></div>").join("") + "</div>";
  const fresh = '<div class="hrow bigrow">' + NEW_IDS.map(i => hcard(RID[i])).join("") + "</div>";
  return shell('<div class="browse">' + topbar("Recipes") + searchbar("Search recipes", { filt: true }) + allChips(-1) +
    psec("What do you fancy?", fancy) + psec("How much time do you have?", time) + psec("Collections", colls) + psec("Eat your way", diet) +
    psec("Around the world", world) + psec("Start from an ingredient", ingr) + psec("New this week", fresh, "<a" + goBrowse("new", "") + ">See all</a>") +
    '<button class="btn btn-soft l block" data-a="allchip" data-i="0">See all ' + RECIPES.length + " recipes</button></div>", "Recipes");
};
V.all = () => {
  const cat = CATS[UI.chip.all - 1], list = sortList(applyFil(RECIPES).filter(r => !cat || r.cat === cat));
  return shell('<div class="alltop">' + topbar("All recipes", { back: true }) + "</div>" + searchbar("Search recipes", { filt: true }) + allChips(UI.chip.all) + filBar() +
    '<div class="cnt-line"><span><b>' + recipeCount(list.length) + "</b></span><span>Sort: " + UI.sort + "</span></div>" + (list.length ? grid(list) : empty("search", "Nothing matches", "Try removing a filter.")), "Recipes");
};
ACT.allchip = n => { UI.chip.all = +n.dataset.i; if (cur().v === "all") refresh(); else go("all"); };
/* La puce choisie reste visible, même en bout de rangée. */
HOOK.all = el => { const c = $(".chips .chip.on", el); if (c) c.parentElement.scrollLeft += c.getBoundingClientRect().left - c.parentElement.getBoundingClientRect().left - 20; };
V.browse = p => {
  const b = BROWSE[p.k](p.v), list = sortList(b.list);
  return shell('<div class="alltop">' + topbar(b.title, { back: true }) + "</div>" + '<div class="cnt-line"><span><b>' + recipeCount(list.length) + "</b></span><span>Sort: " + UI.sort + "</span></div>" + grid(list), "Recipes");
};
ACT.filclear = () => { UI.fil = []; refresh(); };
V.category = p => {
  const c = p.c || UI.cat; UI.cat = c; const all = RECIPES.filter(r => r.cat === c), list = sortList(applyFil(all).filter(r => chipPass(r, CHIPS.category[UI.chip.category])));
  return shell(topbar("Recipes", { back: true }) + '<div class="cathero"><div class="sq">' + photo(all[0]) + "</div><b>" + c + "</b><span>" + all.length + " recipes · cooked " + (all.reduce((a, r) => a + r.votes, 0) * 12) + " times</span></div>" +
    chipsH(CHIPS.category, UI.chip.category, "category") + (list.length ? grid(list) : empty("search", "Nothing here", "Try another filter.")), "Recipes");
};
V["s:filters"] = () => {
  const groups = FILTERS.map(g => '<div class="mf"><h4>' + g[0] + "</h4>" + g[1].map(f => '<div class="mfr' + (UI.fil.indexOf(f) >= 0 ? " on" : "") + '" data-a="fil" data-f="' + f + '"><span>' + f + "</span><b>" + RECIPES.filter(r => filPass(r, f)).length + "</b></div>").join("") + "</div>").join("");
  const popl = '<div class="popl"><span class="' + (UI.sort === "Popular" ? "on" : "") + '" data-a="sort" data-s="Popular">Popular</span><span class="' + (UI.sort === "Latest" ? "on" : "") + '" data-a="sort" data-s="Latest">Latest</span></div>';
  return sheet("Search", popl + '<div class="mfs">' + groups + "</div>", '<div class="foot"><button class="btn btn-soft l" data-a="filclear">Reset</button><button class="btn btn-primary l" data-a="filshow">Show ' + applyFil(RECIPES).length + " recipes</button></div>", true);
};
ACT.fil = n => { const f = n.dataset.f, i = UI.fil.indexOf(f); i < 0 ? UI.fil.push(f) : UI.fil.splice(i, 1); refresh(); };
ACT.sort = n => { UI.sort = n.dataset.s; refresh(); };
ACT.filshow = () => { closeSheets(); if (cur().v === "recipes" && UI.fil.length) { UI.chip.all = 0; go("all"); } };

/* ---------- Search ---------- */
function searchResults(q) {
  if (!q.trim()) return '<div class="sh">Recent' + (S.recent.length ? '<a data-a="clearrecent">Clear</a>' : "") + '</div><div class="rl">' + (S.recent.map(t => '<div class="row" data-a="recent" data-q="' + esc(t) + '"><span class="lead">' + ico("clock") + '</span><div class="body"><b style="font-weight:500">' + esc(t) + '</b></div><span class="x" data-a="delrecent" data-q="' + esc(t) + '">' + ico("x", "sm") + "</span></div>").join("") || '<p class="t-small">Your searches will show up here.</p>') +
    '</div><div class="sh">Popular right now</div>' + grid(sortList(RECIPES).slice(0, 4));
  const base = searchRecipes(q), list = applyFil(base).filter(r => chipPass(r, CHIPS.results[UI.chip.results]));
  if (!base.length) return empty("search", "No recipe for “" + esc(q.trim()) + "”", "Check the spelling or try fewer words. You can also browse by category.", '<button class="btn btn-primary l" data-a="clearq">Clear search</button>') + '<div class="sh">Popular right now</div>' + grid(sortList(RECIPES).slice(0, 2));
  return chipsH(CHIPS.results, UI.chip.results, "results") + '<div class="cnt-line"><span><b>' + list.length + " recipe" + (list.length === 1 ? "" : "s") + "</b> for “" + esc(q.trim()) + "”</span><span>Sort: Best match</span></div>" + (list.length ? grid(list) : empty("search", "Nothing with these filters", "Try “All”."));
}
V.search = () => shell(topbar("Search") + searchbar("Search recipes", { input: true, value: UI.q, filt: true }) + '<div id="sres">' + searchResults(UI.q) + "</div>", "Recipes");
HOOK.search = el => { const i = $("#q", el); if (i && !UI.q) setTimeout(() => i.focus(), 60); };
IN.q = el => { UI.q = el.value; const r = $("#sres"); if (r) r.innerHTML = searchResults(UI.q); };
ACT.recent = n => { UI.q = n.dataset.q; refresh(); };
ACT.delrecent = (n, e) => { e.stopPropagation(); S.recent = S.recent.filter(x => x !== n.dataset.q); save(); IN.q({ value: UI.q }); };
ACT.clearrecent = () => { S.recent = []; save(); IN.q({ value: UI.q }); toast("Recent searches cleared"); };
ACT.clearq = () => { UI.q = ""; refresh(); };
const _chip = ACT.chip; ACT.chip = n => { if (n.dataset.g === "results") { UI.chip.results = +n.dataset.i; $("#sres").innerHTML = searchResults(UI.q); } else _chip(n); };

/* ---------- Saved et collections ---------- */
V.saved = () => {
  const names = ["All saved"].concat(S.colls), ids = Object.keys(S.saved).map(Number).filter(id => UI.coll === 0 || S.saved[id].indexOf(S.colls[UI.coll - 1]) >= 0);
  const chips = '<div class="chips">' + names.map((t, i) => '<span class="chip' + (i === UI.coll ? " on" : "") + '" data-a="coll" data-i="' + i + '">' + esc(t) + "</span>").join("") + '<span class="chip" data-a="go" data-v="s:new-coll">+ New</span></div>';
  if (!Object.keys(S.saved).length) return shell(topbar("Saved", { back: true, heart: false }) + '<div class="hero-empty"><div class="coll-ph">' + [0, 4, 1].map(i => photo(RID[i])).join("") + "</div><h2>Nothing saved yet</h2><p>Tap the heart on any recipe to keep it here. Make collections like “Weeknight” or “Sunday ideas”.</p>" + btn("Explore recipes", "btn-primary", "", "nav").replace('data-a="nav"', 'data-a="nav" data-v="recipes"') + "</div>", "Recipes");
  return shell(topbar("Saved", { back: true, heart: false }) + chips + (ids.length ? grid(ids.map(i => RID[i])) : empty("heart", "Nothing in this collection", "Open a recipe and choose “Save to…” to add it here.")), "Recipes");
};
ACT.coll = n => { UI.coll = +n.dataset.i; refresh(); };
V["s:collections"] = p => {
  const id = p.id, mem = S.saved[id] || [];
  const rows = S.colls.map((c, i) => { const ids = Object.keys(S.saved).filter(k => S.saved[k].indexOf(c) >= 0), r = RID[ids[0]] || RECIPES[(i * 3 + 1) % RECIPES.length], on = mem.indexOf(c) >= 0;
    return '<div class="row" data-a="inColl" data-id="' + id + '" data-c="' + esc(c) + '">' + photo(r) + '<div class="body"><b>' + esc(c) + '</b><span class="val">' + recipeCount(ids.length) + '</span></div><span class="check' + (on ? " on" : "") + '">' + (on ? ico("check", "sm") : "") + "</span></div>"; }).join("");
  return sheet("Save to…", '<div class="cpick"><div class="row" style="min-height:64px" data-a="go" data-v="s:new-coll" data-p=\'{"id":' + id + '}\'><span class="lead">' + ico("plus") + '</span><div class="body"><b>New collection</b></div></div>' + rows + "</div>", btn("Done", "btn-primary", "", "back") + '<button class="btn btn-ghost block" data-a="unsave" data-id="' + id + '">Remove from saved</button>');
};
ACT.unsave = n => { delete S.saved[+n.dataset.id]; save(); back(); toast("Removed from saved"); };
ACT.inColl = n => { const id = +n.dataset.id, c = n.dataset.c; if (!isSaved(id)) S.saved[id] = []; const a = S.saved[id], i = a.indexOf(c); i < 0 ? a.push(c) : a.splice(i, 1); save(); refresh(); };
V["s:new-coll"] = p => sheet("New collection", '<div class="field"><label for="cn">Collection name</label><input id="cn" class="input" placeholder="Weeknight dinners"></div><p class="t-small">You can add recipes to it right after, or from any recipe.</p>', btn("Create collection", "btn-primary", "", "mkcoll").replace("<button", "<button data-id='" + (p.id == null ? "" : p.id) + "'"));
ACT.mkcoll = n => { const v = ($("#cn").value || "").trim(); if (!v) return toast("Give it a name"); if (S.colls.indexOf(v) < 0) S.colls.push(v); if (n.dataset.id !== "") { const id = +n.dataset.id; if (!isSaved(id)) S.saved[id] = []; S.saved[id].push(v); } save(); back(); toast("Collection created"); refresh(); };

/* ---------- Fiche recette ---------- */
const serv = id => S.serv[id] || 4;
const ingList = r => S.mine[r.id] ? S.mine[r.id].ing : r.ing;
function num(x) { const v = Math.round(x * 10) / 10; return String(v).replace(/\.0$/, ""); }
function qty(g, id) {
  let n = g.n * serv(id) / 4, u = g.u;
  if (S.units === "us") { if (u === "g") { n /= 28.35; u = "oz"; } else if (u === "ml") { n /= 29.57; u = "fl oz"; } else if (u === "l") { n *= 33.8; u = "fl oz"; } }
  return num(n) + (u ? " " + u : "");
}
const budget = r => r.tags.indexOf("Budget friendly") >= 0 ? "Low" : r.mins > 40 || /salmon|steak|burrata/.test(r.name.toLowerCase()) ? "High" : "Medium";
const REV = [["Tom", "#6fd6a3", "1 week ago", 5, "Swapped one ingredient with the AI button and it still worked. Will make again.", 128], ["Maya", "var(--ink)", "3 days ago", 5, "Ready in no time and the whole family asked for seconds.", 64], ["Lina", "#ff86b6", "2 weeks ago", 4, "Needed a bit more salt, otherwise perfect.", 17],
  ["Noah", "#6cc3ee", "1 month ago", 5, "Made it for friends on Saturday. Gone in minutes.", 12], ["Camille", "#ffab2e", "1 month ago", 4, "Great on a weeknight. I halved the quantities and it was just right.", 9], ["Eli", "#a9c957", "2 months ago", 5, "Simple, tasty, and not many dishes to wash.", 5]];
function reviewsHtml(r) {
  const id = r.id, mine = S.reviews[id] || [], nNotes = Math.max(3, Math.round(r.votes / 7)) + mine.length, all = mine.map(m => ({ n: S.profile.name, c: "#ff86b6", d: "Just now", s: m.s, tx: m.tx, v: 0, me: 1 })).concat(REV.map((x, i) => ({ n: x[0], c: x[1], d: x[2], s: x[3], tx: x[4], v: x[5], k: i })));
  const vk = x => id + "-" + (x.k == null ? "me" : x.k), score = x => x.v + (S.votes[vk(x)] || 0);
  all.sort((a, b) => score(b) - score(a));
  const shown = UI.more === id ? all : all.slice(0, 3);
  const list = shown.map((x, i) => { const key = id + "-" + (x.k == null ? "me" : x.k), my = S.votes[key] || 0; return '<div class="rv vt"><div class="votes"><span class="' + (my === 1 ? "on" : "") + '" data-a="vote" data-k="' + key + '" data-d="1">' + ico("arr-up", "sm") + "</span><b>" + (x.v + (my === 1 ? 1 : my === -1 ? -1 : 0)) + '</b><span class="' + (my === -1 ? "on" : "") + '" data-a="vote" data-k="' + key + '" data-d="-1">' + ico("arr-dn", "sm") + '</span></div><div class="rvb"><div class="h"><span class="av" style="background:' + x.c + '">' + esc(x.n.charAt(0)) + "</span><div><b>" + esc(x.n) + "</b>" + (i === 0 && !x.me ? '<span class="tag tag-new" style="margin-inline-start:6px">Top review</span>' : "") + "<br><span>" + x.d + '</span></div><span class="rt" style="margin-inline-start:auto">' + stars(x.s) + "</span></div><p>" + esc(x.tx) + "</p></div></div>"; }).join("");
  const dist = [[5, 78], [4, 16], [3, 4], [2, 1], [1, 1]].map(d => "<div>" + d[0] + '<i style="--w:' + d[1] + '%"></i></div>').join("");
  return '<div class="liked"><h3>Did you like this recipe?</h3><div class="stars-big">' + stars(S.ratings[id] || 0, true) + '</div><h4>Leave a note</h4><div class="ta" data-a="go" data-v="s:rate" data-p=\'{"id":' + id + '}\'>' + (S.notes[id] ? esc(S.notes[id]) : "Tell us what you think…") + "</div></div>" +
    '<div class="revs"><div class="avg"><div class="n">' + r.rate + '<span class="rt">' + stars(Math.round(r.rate)) + "</span><small>" + r.votes + ' ratings</small></div><div class="dist">' + dist + '</div></div><div class="sh">' + nNotes + ' notes</div><div>' + list + "</div>" + (UI.more === id ? "" : '<button class="btn line block" data-a="morenotes" data-id="' + id + '">See all ' + nNotes + " notes</button>") + "</div>";
}
ACT.morenotes = n => { UI.more = +n.dataset.id; refresh(); };
ACT.vote = n => { const k = n.dataset.k, d = +n.dataset.d; S.votes[k] = S.votes[k] === d ? 0 : d; save(); refresh(); };
ACT.star = n => { const id = cur().p.id; S.ratings[id] = +n.dataset.i; UI.rate = +n.dataset.i; save(); go("s:rate", { id }); };
const nutSection = (r) => {
  const k = r.kcal / 520, v = (a, d) => num(a * k) + (d || ""), pc = (a, ref) => Math.round(a * k / ref * 100) + "%";
  const rows = [["Energy and macros", [["Calories", r.kcal + " kcal", Math.round(r.kcal / 20) + "%", ""], ["Protein", r.prot + " g", Math.round(r.prot / 0.5) + "%", ""], ["Carbohydrates", r.carbs + " g", Math.round(r.carbs / 2.6) + "%", ""], ["Sugars", v(9, " g"), pc(9, 90), "sub"], ["Fibre", v(6, " g"), pc(6, 25), "sub"], ["Fat", r.fat + " g", Math.round(r.fat / 0.7) + "%", ""], ["Saturated", v(7, " g"), pc(7, 20), "sub"]]],
    ["Minerals", [["Sodium", v(640, " mg"), pc(640, 2400), ""], ["Potassium", v(780, " mg"), pc(780, 2000), ""], ["Calcium", v(180, " mg"), pc(180, 800), ""], ["Iron", v(3.1, " mg"), pc(3.1, 14), ""]]],
    ["Vitamins", [["Vitamin A", v(210, " µg"), pc(210, 800), ""], ["Vitamin C", v(28, " mg"), pc(28, 80), ""], ["Vitamin D", v(0.4, " µg"), pc(0.4, 5), ""], ["Folate", v(64, " µg"), pc(64, 200), ""]]]];
  const head = '<p class="t-small ctr">Per serving</p><div class="kpi">' + [["kcal", r.kcal], ["protein", r.prot + " g"], ["carbs", r.carbs + " g"], ["fat", r.fat + " g"]].map(a => "<span><b>" + a[1] + "</b>" + a[0] + "</span>").join("") + "</div>";
  const full = rows.map(g => '<h4 class="nuth">' + g[0] + '</h4><div class="nut full">' + g[1].map(x => '<div class="r ' + x[3] + '"><span>' + x[0] + "</span><b>" + x[1] + "</b><em>" + x[2] + "</em></div>").join("") + "</div>").join("") + '<p class="t-small">% of an adult\'s daily reference intake. Values are estimates.</p>';
  /* sans Premium : les macros restent lisibles, le détail est flouté sous l'offre nutrition */
  return S.premium ? head + full : head + '<div class="behind">' + full + "</div>" + nutBox(r.id);
};
V.recipe = p => {
  const r = RID[p.id], tab = p.tab || "ing", id = r.id, mine = S.mine[id], ings = ingList(r), sv = serv(id), locked = needPrem(id);
  let content;
  if (tab === "ing") {
    content = '<div class="ictl"><span class="stepper"><i data-a="serv" data-d="-1">−</i><b>' + sv + '</b> servings<i data-a="serv" data-d="1">+</i></span><span class="useg"><span class="' + (S.units === "us" ? "" : "on") + '" data-a="units" data-u="metric">Metric</span><span class="' + (S.units === "us" ? "on" : "") + '" data-a="units" data-u="us">US</span></span></div>' +
      (r.adapted ? '<p class="t-small">' + ico("spark", "sm") + ' Adapted from <a data-a="recipe" data-id="' + r.from + '" style="text-decoration:underline">' + esc(RID[r.from].name) + "</a></p>" : "") +
      (mine ? '<p class="t-small" style="display:flex;justify-content:space-between;align-items:center"><span>' + ico("spark", "sm") + " Your version · " + esc(mine.label) + '</span><a data-a="resetmine" style="text-decoration:underline">Back to original</a></p>' : "") +
      '<div class="ing">' + ings.map((g, i) => "<div><b>" + qty(g, id) + "</b><span>" + esc(g.name) + '</span><i class="sw" data-a="swapi" data-i="' + i + '">' + ico("swap", "sm") + "</i></div>").join("") + '</div><button class="btn btn-soft block" data-a="go" data-v="s:list-add" data-p=\'{"id":' + id + "}'>" + ico("cart", "sm") + "Smart list</button>";
  } else if (tab === "mth") {
    content = '<div class="cookc"><i>' + ico("hat") + "</i><div><b>Cooking mode</b><span>One step per screen, screen stays on.</span></div><button class=\"btn btn-primary s\" data-a=\"cook\" data-id=\"" + id + '">Start</button></div>' + r.steps.map((t, i) => '<div class="stp"><h4>Step ' + (i + 1) + ".</h4><p>" + esc(t) + "</p></div>").join("");
  } else content = nutSection(r);
  if (locked && tab !== "nut") content = lockedContent(r, tab, content);
  const tabs = '<div class="mtabs">' + [["ing", "Ingredients"], ["mth", "Instructions"], ["nut", "Nutrition"]].map(t => '<span class="' + (t[0] === tab ? "on" : "") + '" data-a="rtab" data-t="' + t[0] + '">' + t[1] + "</span>").join("") + "</div>";
  const hero = '<div class="mhr">' + photo(r) + '<span class="circ l" data-a="back">' + ico("chev-l") + "</span>" + (r.free ? '<span class="tag tag-free hbadge">Free</span>' : "") + (locked ? '<span class="circ hbadge" aria-label="Premium">' + ico("lock", "sm") + "</span>" : "") + '<span class="circ r" data-a="go" data-v="s:share" data-p=\'{"id":' + id + "}'>" + ico("share") + '</span>' + (locked ? '<div class="hunl"><b>Unlock this recipe</b><button class="btn l block" data-a="wall">Try Premium for free</button></div>' : '<span class="bplay" data-a="go" data-v="video" aria-label="Play video">' + ico("play") + "</span>") + "</div>";
  const notes = Math.max(3, Math.round(r.votes / 7)) + (S.reviews[id] || []).length;
  const info = '<h1 class="t-h1 ctr">' + esc(r.name) + '</h1><div class="meta2"><span class="by"><i>O</i><b>' + (r.src === "jb" ? "Olto" : "Library") + "</b></span>" + (r.adapted ? "<span>" + ico("spark", "sm") + "<b>Your version</b></span>" : "<span>" + ico("star", "sm") + "<b>" + r.rate + "</b></span><span>" + ico("edit", "sm") + "<b>" + notes + " notes</b></span>") + '</div><p class="desc">' + esc(r.desc) + '</p><div class="facts ctr"><div class="fact"><i style="background:#ffe3ee">' + ico("timer") + "</i><span>Time<b>" + fmtMin(r.mins) + '</b></span></div><div class="fact"><i style="background:#fdf0c4">' + ico("gift") + "</i><span>Budget<b>" + budget(r) + '</b></span></div><div class="fact"><i style="background:#dcf5ea">' + ico("user") + "</i><span>Serves<b>" + sv + "</b></span></div></div>" +
    '<div class="three"><button class="btn ' + (isSaved(id) ? "btn-soft on" : "btn-primary") + '" data-a="savebtn" data-id="' + id + '">' + ico("heart", "sm") + (isSaved(id) ? "Saved" : "Save") + '</button><button class="btn line" data-a="toplan" data-id="' + id + '">' + ico("cal", "sm") + 'Add to plan</button><button class="btn line" data-a="go" data-v="s:ai" data-p=\'{"id":' + id + "}'>" + ico("spark", "sm") + "Adapt with AI</button></div>";
  /* les plus proches d'abord, puis de quoi toujours avoir à faire défiler */
  const near = x => x.cat === r.cat || x.meal === r.meal, similar = RECIPES.filter(x => x.id !== id && x.id !== r.from).sort((a, b) => near(b) - near(a)).slice(0, 6);
  return shell('<div class="mrd">' + hero + '<div class="minfo">' + info + "<hr>" + tabs + content + (r.adapted ? "" : reviewsHtml(r)) + (S.premium ? "" : promoCard()) + '<section class="home"><section class="hs"><div class="sh">You might also like</div><div class="hrow bigrow">' + similar.map(hcard).join("") + "</div></section></section>" + (S.premium ? "" : lovedCards()) + "</div></div>", "Recipes");
};
/* changer d'onglet ne déplace jamais la page */
ACT.rtab = n => { const m = mainEl(), y = m ? m.scrollTop : 0; cur().p.tab = n.dataset.t; refresh(); if (m) m.scrollTop = y; };
ACT.serv = n => { const id = cur().p.id; S.serv[id] = Math.max(1, Math.min(12, serv(id) + +n.dataset.d)); save(); refresh(); };
ACT.units = n => { S.units = n.dataset.u; save(); refresh(); };
ACT.resetmine = () => { delete S.mine[cur().p.id]; save(); toast("Back to the original"); refresh(); };
ACT.savebtn = n => tapSave(+n.dataset.id);

/* ---------- feuilles de la fiche ---------- */
V["s:plan-add"] = p => {
  const tk = dkey(today()), sel = UI.padd = UI.padd && UI.padd.id === p.id ? UI.padd : { id: p.id, d: tk, m: "Dinner", mv: 0 };
  const base = new Date(today().getFullYear(), today().getMonth() + sel.mv, 1);
  const cal = monthCal(base, d => { const k = dkey(d); return k === sel.d ? "pick" : k < tk ? "dis" : k === tk ? "today" : ""; }, "padd", "paddm");
  const meals = slotNames().map(x => '<span class="' + (x === sel.m ? "on" : "") + '" data-a="paddmeal" data-t="' + esc(x) + '">' + esc(x) + "</span>").join("") + '<span data-a="paddown" data-id="' + p.id + '">+ Custom</span>';
  return sheet("Add to Planner", cal + '<div class="fgroup"><h4>Meal</h4><div class="meals">' + meals + "</div></div>", btn("Add · " + lbl(sel.d) + ", " + esc(sel.m.toLowerCase()), "btn-primary", "", "paddgo"), true);
};
ACT.padd = n => { if (n.dataset.d < dkey(today())) return toast("Pick today or a later day"); UI.padd.d = n.dataset.d; refresh(); };
ACT.paddm = n => { UI.padd.mv = Math.max(0, UI.padd.mv + +n.dataset.m); refresh(); };
ACT.paddmeal = n => { UI.padd.m = n.dataset.t; refresh(); };
ACT.paddown = n => { UI.own = { name: "", like: "Snack" }; go("s:pl-own", { from: "padd", id: +n.dataset.id }, { swap: true }); };
ACT.paddgo = () => { const s = UI.padd; planAdd(s.d, s.m, s.id); save(); back(); toast("Added to " + lbl(s.d), { label: "Open Planner", fn: () => { UI.pday = s.d; go("planner", {}, { reset: true }); } }); };
V["s:list-add"] = p => {
  if (UI.lFor !== p.id) { UI.lFor = p.id; UI.lOff = {}; }
  const r = RID[p.id], ings = ingList(r), off = UI.lOff;
  const rows = ings.map((g, i) => '<div class="row" style="min-height:48px" data-a="ltog" data-i="' + i + '"><span class="check' + (off[i] ? "" : " on") + '">' + (off[i] ? "" : ico("check", "sm")) + '</span><div class="body"><b style="font-weight:500">' + esc(g.name) + '</b></div><span class="val">' + qty(g, r.id) + "</span></div>").join("");
  const n = ings.filter((_, i) => !off[i]).length;
  return sheet("Add to Smart list", '<p class="t-small" style="margin-top:-8px">For ' + serv(r.id) + " servings. Quantities merge with what is already on your list.</p><div class=\"list\">" + rows + "</div>", '<button class="btn btn-primary l block" data-a="laddgo" data-id="' + r.id + '">' + ico("cart", "sm") + "Add " + n + " ingredient" + (n === 1 ? "" : "s") + "</button>");
};
ACT.ltog = n => { UI.lOff[+n.dataset.i] = !UI.lOff[+n.dataset.i]; refresh(); };
ACT.laddgo = n => {
  const r = RID[+n.dataset.id], ings = ingList(r).filter((_, i) => !UI.lOff[i]), sc = serv(r.id) / 4; UI.lOff = {};
  ings.forEach(g => { const ex = S.list.find(i => i.name === g.name && i.u === g.u); if (ex) { ex.n += g.n * sc; if (ex.src.indexOf(r.name) < 0) ex.src += ", " + r.name; } else S.list.push({ id: "i" + Math.random().toString(36).slice(2, 8), name: g.name, n: g.n * sc, u: g.u, aisle: g.aisle, src: r.name, done: false }); });
  save(); back(); toast(ings.length + " ingredients added", { label: "Open list", fn: () => go("list", {}, { reset: true }) });
};
const ALT = [[/cream|milk|yogurt|yoghurt/, [["Coconut cream", "Vegan · same texture"], ["Greek yogurt", "More protein · lighter"], ["Oat cream", "Closest taste, plant-based"]]], [/butter/, [["Olive oil", "Lighter"], ["Vegan butter", "Same texture"], ["Ghee", "Richer taste"]]],
  [/chicken/, [["Chicken breast", "Leaner"], ["Turkey thighs", "Similar bite"], ["Firm tofu", "Vegetarian"]]], [/salmon|trout|cod/, [["Trout", "Similar taste"], ["Cod", "Milder · leaner"], ["Chickpeas", "Vegan"]]], [/pasta|macaroni|pappardelle|noodles|soba/, [["Gluten-free pasta", "Same bite"], ["Wholewheat pasta", "More fibre"], ["Rice noodles", "Lighter"]]],
  [/cheese|cheddar|parmesan|mozzarella|burrata|halloumi/, [["Vegan cheese", "Dairy-free"], ["Feta", "Saltier"], ["Nutritional yeast", "Vegan · cheesy"]]], [/egg/, [["Flax eggs", "Vegan"], ["Tofu scramble", "Plant protein"], ["Aquafaba", "Light and fluffy"]]], [/flour/, [["Gluten-free flour", "Gluten-free"], ["Wholewheat flour", "More fibre"], ["Oat flour", "Softer"]]]];
const altsFor = name => { const a = ALT.find(x => x[0].test(name.toLowerCase())); return a ? a[1] : [["Something similar", "Closest match"], ["A lighter option", "Fewer calories"], ["A cheaper option", "Budget friendly"]]; };
ACT.swapi = n => { const id = cur().p.id; S.premium ? go("s:swap", { id, i: +n.dataset.i }) : go("s:prem", { id, why: "swap" }); };
V["s:swap"] = p => {
  const r = RID[p.id], g = ingList(r)[p.i], alts = altsFor(g.name), sel = UI.swapSel != null && UI.swapFor === p.i ? UI.swapSel : 0;
  const rows = alts.map((a, i) => '<div class="row" data-a="swpick" data-i="' + i + '" data-f="' + p.i + '"><span class="radio' + (i === sel ? " on" : "") + '"></span><div class="body"><b>' + a[0] + '</b><span class="val">' + a[1] + "</span></div></div>").join("");
  return sheet("Swap the " + esc(g.name), '<p class="t-small" style="margin-top:-8px">' + qty(g, r.id) + " " + esc(g.name) + ' in ' + esc(r.name) + '.</p><div class="list">' + rows + '</div><div class="field"><label for="sw">Something else?</label><input id="sw" class="input" placeholder="Type any ingredient"></div>', '<button class="btn btn-primary l block" data-a="swapgo" data-id="' + r.id + '" data-i="' + p.i + '">' + ico("swap", "sm") + "Swap ingredient</button>");
};
ACT.swpick = n => { UI.swapSel = +n.dataset.i; UI.swapFor = +n.dataset.f; refresh(); };
ACT.swapgo = n => {
  const r = RID[+n.dataset.id], i = +n.dataset.i, g = ingList(r)[i], typed = ($("#sw") || {}).value, alts = altsFor(g.name), name = typed && typed.trim() ? typed.trim() : alts[UI.swapFor === i && UI.swapSel != null ? UI.swapSel : 0][0];
  const list = ingList(r).map(x => Object.assign({}, x)); list[i].name = name.toLowerCase(); S.mine[r.id] = { ing: list, label: "swapped " + g.name }; UI.swapSel = null; save(); back(); toast(g.name + " swapped for " + name.toLowerCase());
};

/* ---------- adapter avec l'IA (simulé) ---------- */
const AIQ = [["leaf", "Make it vegan"], ["flame", "More protein"], ["drop", "Dairy-free"], ["shield", "Gluten-free"], ["timer", "Faster"], ["user", "For 2 people"]];
V["s:ai"] = p => {
  const sel = UI.aiSel = UI.aiSel && UI.aiSel.id === p.id ? UI.aiSel : { id: p.id, q: [], t: "" };
  return sheet("Adapt with AI", '<p class="t-small" style="margin-top:-8px">Tell us what to change. We keep the dish, adjust the rest.</p><div class="aiq">' + AIQ.map((q, i) => '<span class="' + (sel.q.indexOf(i) >= 0 ? "on" : "") + '" data-a="aiq" data-i="' + i + '">' + ico(q[0]) + q[1] + "</span>").join("") + '</div><div class="field"><label for="aitxt">Or describe it</label><textarea id="aitxt" class="input" rows="3" placeholder="e.g. no cream, I have coconut milk">' + esc(sel.t) + "</textarea></div>", btn("Adapt this recipe", "btn-primary", "spark", "aigo"), true);
};
ACT.aiq = n => { const s = UI.aiSel, i = +n.dataset.i, k = s.q.indexOf(i); s.t = ($("#aitxt") || {}).value || s.t; k < 0 ? s.q.push(i) : s.q.splice(k, 1); refresh(); };
ACT.aigo = () => { const s = UI.aiSel; s.t = ($("#aitxt") || {}).value || ""; if (!s.q.length && !s.t.trim()) return toast("Pick a change or describe it"); go("s:ai-load", { id: s.id }, { swap: true }); };
V["s:ai-load"] = p => sheet("Adapt with AI", '<div class="ai-load">' + DATA.fill + '<h2>Adapting your recipe…</h2><div class="pr"><i></i></div><div class="ai-steps"><div class="done">' + ico("check", "sm") + 'Reading the recipe</div><div class="done">' + ico("check", "sm") + "Choosing the swaps</div><div>" + ico("spark", "sm") + "Recalculating nutrition</div></div></div>", '<button class="btn btn-ghost block" data-a="back">Cancel</button>', true);
HOOK["s:ai-load"] = (el, p) => { timers.push(setTimeout(() => { const res = aiAdapt(RID[p.id], UI.aiSel); stack.pop(); go("ai-result", res); }, 2300)); };
function aiAdapt(r, sel) {
  const want = sel.q.map(i => AIQ[i][1]), txt = sel.t.toLowerCase(), has = k => want.indexOf(k) >= 0, ing = r.ing.map(x => Object.assign({}, x, { was: null })), notes = [];
  const sub = (re, to, label) => ing.forEach(x => { if (re.test(x.name)) { x.was = x.name; x.name = to; } });
  if (has("Make it vegan") || has("Dairy-free") || /dairy|cream|milk|butter|cheese/.test(txt)) {
    sub(/cream/, "coconut cream"); sub(/^milk/, "oat milk"); sub(/butter/, "olive oil"); sub(/cheddar|parmesan|mozzarella|burrata|halloumi|mascarpone/, "vegan cheese"); if (has("Make it vegan")) { sub(/^eggs?$/, "flax eggs"); sub(/honey/, "maple syrup"); sub(/salmon.*|chicken.*|steak|sausage meat|beef mince/, "firm tofu"); }
    notes.push("Coconut cream makes sauces slightly sweeter. Add a pinch of salt at the end.");
  }
  if (has("Gluten-free")) { sub(/pasta|macaroni|pappardelle|soba noodles/, "gluten-free pasta"); sub(/flour/, "gluten-free flour"); sub(/tortillas/, "corn tortillas"); sub(/flatbreads|pizza dough|dough/, "gluten-free base"); notes.push("Check the labels: some stocks and sauces hide gluten."); }
  if (has("More protein")) { ing.push({ n: 100, u: "g", name: "chickpeas, drained", aisle: "Pantry", was: "added", n2: 1 }); ing[ing.length - 1].was = "added"; notes.push("Added 100 g of chickpeas: about +8 g protein per serving."); }
  if (has("Faster")) notes.push("Steps shortened: about 30% quicker. Cut things smaller so they cook faster.");
  if (has("For 2 people")) { S.serv[r.id] = 2; notes.push("Quantities are now for 2 people."); }
  if (!notes.length) notes.push("Done. We kept the dish and tuned it to your request: “" + sel.t.trim() + "”.");
  const label = want.concat(sel.t.trim() ? ["custom"] : []).join(", ").toLowerCase();
  return { id: r.id, ing, notes, label, kcal: r.kcal + (has("More protein") ? 40 : 0) - (has("Make it vegan") ? 30 : 0), prot: r.prot + (has("More protein") ? 8 : 0) - (has("Make it vegan") ? 6 : 0), faster: has("Faster") };
}
V["ai-result"] = p => {
  const r = RID[p.id], orig = UI.aiOrig;
  const rows = (orig ? r.ing.map(x => ({ n: x.n, u: x.u, name: x.name })) : p.ing).map(x => '<div class="r"><span>' + (x.was && !orig ? "<mark>" + esc(x.name) + "</mark>" : esc(x.name)) + "</span><b>" + qty(x, r.id) + "</b></div>").join("");
  return '<div class="app"><main class="main"><div class="dsc" style="overflow:hidden"><div class="topbar"><div style="display:flex;gap:12px;align-items:center"><span class="circ" data-a="back">' + ico("chev-l") + '</span><h1 class="t-h2" style="font-size:24px;line-height:1.1">Your version</h1></div><span class="tag tag-prem">' + ico("spark", "sm", "width:13px;height:13px") + 'AI</span></div>' +
    '<div style="display:grid;grid-template-columns:90px 1fr;gap:14px;align-items:center">' + photo(r) + "<div><b class=\"t-h3\">" + esc(r.name) + '</b><div class="t-small">' + esc(p.label) + " · " + serv(r.id) + ' servings</div></div></div><div class="mtabs two-t"><span class="' + (orig ? "" : "on") + '" data-a="aiorig" data-o="0">Your version</span><span class="' + (orig ? "on" : "") + '" data-a="aiorig" data-o="1">Original</span></div><div class="nut full">' + rows + "</div>" +
    '<p class="t-small ctr"><b style="color:var(--ink)">' + (orig ? r.kcal + " kcal · " + r.prot : p.kcal + " kcal · " + p.prot) + " g protein</b> per serving</p>" + p.notes.map(t => '<div class="msg warn">' + ico("spark", "sm") + esc(t) + "</div>").join("") +
    '<div style="margin-top:auto;display:grid;gap:8px"><button class="btn btn-primary l block" data-a="aisave">Save my version</button><button class="btn btn-ghost block" data-a="aiagain">Try another change</button></div></div></main>' + navHtml("Recipes") + "</div>";
};
ACT.aiorig = n => { UI.aiOrig = n.dataset.o === "1"; refresh(); };
ACT.aisave = () => {
  const p = cur().p, r = RID[p.id], from = r.from != null ? r.from : r.id, id = 1000 + (S.adapted || []).length;
  const tags = { "make it vegan": "vegan", "more protein": "high protein", "faster": "faster", "for 2 people": "for 2", "dairy-free": "dairy-free", "gluten-free": "gluten-free" };
  const what = p.label.split(", ").map(t => tags[t]).filter(Boolean).join(", ") || "my version";
  const a = { id, from, name: RID[from].name + " (" + what + ")", ing: p.ing.map(x => ({ n: x.n, u: x.u, name: x.name, aisle: x.aisle })), kcal: p.kcal, prot: p.prot, mins: p.faster ? Math.round(r.mins * .7) : r.mins };
  S.adapted = (S.adapted || []).concat(a); addAdapted(a);
  if (S.colls.indexOf("Adaptations") < 0) S.colls.push("Adaptations");
  if (S.serv[r.id]) S.serv[id] = S.serv[r.id];
  S.saved[id] = ["Adaptations"]; save(); UI.aiOrig = false; toast("Saved to Adaptations"); go("recipe", { id, tab: "ing" }, { replace: true });
};
ACT.aiagain = () => { const p = cur().p; stack.pop(); go("s:ai", { id: p.id }); };

/* ---------- partager, noter ---------- */
V["s:share"] = p => { const r = RID[p.id]; return '<div class="scrim"><div class="sheet nsheet"><div class="ns"><div class="ns-h"><div class="ns-p">' + photo(r) + "</div><div><b>" + esc(r.name) + "</b><span>olto.app/r/" + esc(r.name.toLowerCase().replace(/[^a-z]+/g, "-")) + '</span></div><span class="ns-x" data-a="back">' + ico("x", "sm") + '</span></div><div class="ns-apps">' +
  [["M", "Messages", "#34c759"], ["W", "WhatsApp", "#25d366"], ["✉", "Mail", "#3b9bff"], ["I", "Instagram", "#ff86b6"]].map(a => '<div data-a="shareapp" data-n="' + a[1] + '"><i style="background:' + a[2] + '">' + a[0] + "</i>" + a[1] + "</div>").join("") + '</div><div class="ns-acts"><div data-a="copylink" data-id="' + r.id + '">Copy link' + ico("share", "sm") + '</div><div data-a="shareapp" data-n="Notes">Add to Notes' + ico("edit", "sm") + "</div></div></div></div></div>"; };
ACT.shareapp = n => { back(); toast("Shared with " + n.dataset.n + " (demo)"); };
ACT.copylink = n => { const url = "https://olto.app/r/" + n.dataset.id; try { navigator.clipboard.writeText(url); } catch (e) {} back(); toast("Link copied"); };
V["s:note"] = p => sheet("My notes", '<p class="t-small" style="margin-top:-8px">Only you can see your notes.</p><div class="field"><label for="nt">Add a note</label><textarea id="nt" class="input" rows="4" placeholder="Next time: double the garlic.">' + esc(S.notes[p.id] || "") + "</textarea></div>", btn("Save note", "btn-primary", "", "notesave").replace("<button", "<button data-id='" + p.id + "'"));
ACT.notesave = n => { S.notes[+n.dataset.id] = ($("#nt") || {}).value || ""; save(); back(); toast("Note saved"); };
V["s:rate"] = p => { const r = RID[p.id], s = UI.rate || S.ratings[p.id] || 5; return sheet("How was it?", '<div style="display:grid;gap:12px;justify-items:center"><div style="width:96px">' + photo(r) + '</div><div class="rate-lbl">' + ["", "Not for me", "It was okay", "Pretty good", "Really good", "Loved it!"][s] + '</div><div class="stars-big">' + stars(s, true).replace(/data-a="star"/g, 'data-a="rstar"') + '</div></div><div class="field"><label for="rv">Tell others what you changed <span class="t-small">(optional)</span></label><textarea id="rv" class="input" rows="3" placeholder="I added chili flakes…"></textarea></div>',
  btn("Post my rating", "btn-primary", "", "ratego").replace("<button", "<button data-id='" + p.id + "'") + '<button class="btn btn-ghost block" data-a="back">Not now</button>'); };
ACT.rstar = n => { UI.rate = +n.dataset.i; refresh(); };
ACT.ratego = n => { const id = +n.dataset.id, s = UI.rate || 5, tx = (($("#rv") || {}).value || "").trim(); S.ratings[id] = s; if (tx) (S.reviews[id] = S.reviews[id] || []).unshift({ s, tx }); save(); UI.rate = 0; back(); toast("Thanks for your rating"); refresh(); };

/* ---------- bascule de démo ---------- */
ACT.premtoggle = () => { if (S.premium) S.hadPremium = true; S.premium = !S.premium; if (S.premium) S.hadPremium = true; save(); toast(S.premium ? "Demo: you are now Premium" : "Demo: you are now on the Free plan"); refresh(); };
HOOK.me = el => { const n = $(".idc .body b", el); if (n) n.textContent = S.profile.name; const m = $(".idc .body span", el); if (m) m.textContent = S.profile.email;
  const mn = $(".main", el); if (mn) mn.insertAdjacentHTML("beforeend", '<div class="demo-box"><b>Demo controls</b><button class="btn btn-soft block" data-a="premtoggle">Plan now: ' + (S.premium ? "Premium" : "Free") + ". Tap to switch</button><button class=\"btn btn-soft block\" data-a=\"replayonb\">Replay the onboarding</button><button class=\"btn btn-soft block\" data-a=\"newfree\">Become a brand-new free user</button></div>"); };
ACT.newfree = () => { S.premium = S.hadPremium = false; save(); toast("Demo: new free account"); refresh(); };
ACT.replayonb = () => { S.onboarded = false; delete S.ob; save(); go("open", {}, { reset: true }); };

/* ---------- Planner ---------- */
const SLOTS = ["Breakfast", "Lunch", "Dinner", "Snack"];
const slotNames = () => SLOTS.concat((S.myMeals || []).map(m => m.n));
const slotRank = s => { const i = slotNames().indexOf(s); return i < 0 ? 99 : i; };
const mealsOf = k => asMeals(S.plan[k]).map((m, i) => ({ s: m.s, r: RID[m.id], i })).sort((a, b) => slotRank(a.s) - slotRank(b.s) || a.i - b.i);
function nutOf(k) { return mealsOf(k).reduce((a, m) => ({ kcal: a.kcal + m.r.kcal, p: a.p + m.r.prot, c: a.c + m.r.carbs, f: a.f + m.r.fat }), { kcal: 0, p: 0, c: 0, f: 0 }); }
function daynut(k, mini) {
  const n = nutOf(k); if (!n.kcal) return ""; const tot = n.p * 4 + n.c * 4 + n.f * 9, bar = [["p", n.p, 4], ["c", n.c, 4], ["f", n.f, 9]].map(a => '<i class="' + a[0] + '" style="width:' + Math.round(100 * a[1] * a[2] / tot) + '%"></i>').join("");
  const kc = n.kcal.toLocaleString("en-US");
  if (mini) return '<div class="daynut mini"><b>' + kc + "<small> kcal</small></b><span class=\"mbar\">" + bar + "</span></div>";
  return '<div class="daynut"><div class="top"><b>' + kc + "<small> kcal</small></b><span class=\"mbar\">" + bar + '</span></div><div class="leg"><span class="p">Protein <b>' + n.p + ' g</b></span><span class="c">Carbs <b>' + n.c + ' g</b></span><span class="f">Fat <b>' + n.f + " g</b></span></div></div>";
}
const pm = (k, m) => '<div class="pm" data-a="recipe" data-id="' + m.r.id + '">' + photo(m.r) + '<div class="body"><small>' + esc(m.s) + "</small><b>" + esc(m.r.name) + "</b><span>" + ico("clock", "sm") + fmtMin(m.r.mins) + " · " + m.r.prot + ' g protein</span></div><span class="mo" data-a="meal" data-d="' + k + '" data-i="' + m.i + '">' + ico("more") + "</span></div>";
const dayMeals = k => mealsOf(k).map(m => pm(k, m)).join("") + '<div class="pm empty" data-a="addmeal" data-d="' + k + '"><span>' + ico("plus", "sm") + "</span><b>Add meal</b></div>";
function weekDates(m) { return Array.from({ length: 7 }, (_, i) => dkey(addDays(m, i))); }
function rebuildList(dates) {
  const manual = S.list.filter(i => i.manual), old = S.list, fresh = buildList(S.plan, dates, manual);
  fresh.forEach(i => { const o = old.find(x => x.name === i.name && x.u === i.u); if (o) i.done = o.done; }); S.list = fresh; save();
}
V.planner = () => {
  const sel = pdate(UI.pday || dkey(today())), m = monday(sel), dates = weekDates(m), tk = dkey(today()), sk = dkey(sel);
  const nMeals = dates.reduce((a, k) => a + mealsOf(k).length, 0);
  const weekbar = '<div class="wkhead"><h2>' + rangeLabel(m) + '</h2><div class="acts"><button class="circ sm" data-a="wk" data-d="-7" aria-label="Previous week">' + ico("chev-l", "sm") + '</button><button class="circ sm" data-a="wk" data-d="7" aria-label="Next week">' + ico("chev-r", "sm") + '</button><button class="circ sm" data-a="go" data-v="s:pl-week" aria-label="Week menu">' + ico("more", "sm") + "</button></div></div>";
  const top = topbar("Planner", { heart: false, pre: '<button class="genpill" data-a="genopen">' + ico("spark", "sm") + "Generate</button>" });
  if (!nMeals) return shell(top + weekbar + '<div class="days wk">' + dates.map((k, i) => '<span class="' + (k === sk ? "on" : "") + '" data-a="plsel" data-d="' + k + '">' + DOW[i] + "<b>" + pdate(k).getDate() + "</b></span>").join("") + '</div><div class="empty mid"><h3 class="t-h3">Your week is empty</h3><p class="t-small" style="max-width:34ch">Pick a day and add a recipe, or let us build the week for you. The shopping list follows.</p><div class="stk">' +
    btn("Generate a plan", "btn-primary", "spark", "genopen") + btn("Add a recipe to " + DOWL[dow(sel)], "btn-secondary", "plus", "addmeal").replace("<button", '<button data-d="' + sk + '"') + "</div></div>", "Planner");
  const strip = dates.map((k, i) => '<span class="' + (k === sk ? "on" : "") + '" data-a="plsel" data-d="' + k + '">' + DOW[i] + "<b>" + pdate(k).getDate() + "</b>" + (mealsOf(k).length ? "<i class=dt></i>" : "") + "</span>").join("");
  const ni = buildList(S.plan, dates).length;
  const send = '<div class="sendbar"><div class="body"><b>' + ni + " ingredients</b><span>from " + nMeals + ' planned meals</span></div><button class="btn btn-primary" data-a="sendlist">' + ico("cart", "sm") + "Send to Smart list</button></div>";
  return shell(top + weekbar + '<div class="pl-strip"><div class="days wk">' + strip + '</div><div class="dayrow"><h3 class="dayh">' + DOWL[dow(sel)] + " " + sel.getDate() + (sk === tk ? " <small>Today</small>" : "") + '</h3><button class="circ" data-a="go" data-v="s:pl-day" data-p=\'{"d":"' + sk + '"}\' aria-label="Day menu">' + ico("more") + "</button></div>" + daynut(sk) + '<div class="pms">' + dayMeals(sk) + "</div></div>" +
    '<div class="pl-grid">' + dates.map((k, i) => '<div class="pcol' + (k === tk ? " today" : "") + '"><h4>' + DOW[i] + "<b>" + pdate(k).getDate() + '</b><span class="dmore" data-a="go" data-v="s:pl-day" data-p=\'{"d":"' + k + '"}\'>' + ico("more", "sm") + "</span></h4>" + daynut(k, true) + dayMeals(k) + "</div>").join("") + "</div>" + send, "Planner");
};
ACT.plsel = n => { UI.pday = n.dataset.d; refresh(); };
ACT.wk = n => { UI.pday = dkey(addDays(pdate(UI.pday || dkey(today())), +n.dataset.d)); refresh(); };
ACT.sendlist = () => { const m = monday(pdate(UI.pday || dkey(today()))); rebuildList(weekDates(m)); toast("Sent to your Smart list"); go("list", {}, { reset: true }); };
ACT.addmeal = n => go("s:pl-type", { d: n.dataset.d || UI.pday || dkey(today()) });
ACT.meal = (n, e) => { e.stopPropagation(); go("s:pl-meal", { d: n.dataset.d, i: +n.dataset.i }); };

/* Un repas perso propose les recettes du genre choisi à sa création. */
function slotOk(r, s) {
  const mine = (S.myMeals || []).find(m => m.n === s); if (mine) s = mine.like;
  if (s === "Breakfast") return r.meal === "Breakfast";
  if (s === "Snack") return r.meal === "Snacks" || r.meal === "Dessert";
  return (r.meal === "Dinner" || r.meal === "Lunch") && (s !== "Light meal" || r.mins <= 30);
}
const planned = n => n + (n === 1 ? " recipe planned" : " recipes planned");
V["s:pl-type"] = p => {
  const k = p.d, count = s => asMeals(S.plan[k]).filter(m => m.s === s).length;
  const rows = slotNames().map(s => '<div class="row" data-a="pltype" data-d="' + k + '" data-s="' + esc(s) + '"><div class="body"><b>' + esc(s) + "</b>" + (count(s) ? '<span class="val">' + planned(count(s)) + "</span>" : "") + "</div>" + ico("chev-r", "sm") + "</div>").join("");
  return sheet("Add a meal", '<div class="list">' + rows + '<div class="row" data-a="plcustom" data-d="' + k + '"><div class="body"><b>Custom</b><span class="val">e.g. 4 pm mini meal</span></div>' + ico("plus", "sm") + "</div></div>");
};
const openPick = (d, s) => { UI.pk = { tab: "Saved", q: "" }; go("s:pl-pick", { d, s }, { swap: true }); };
ACT.pltype = n => openPick(n.dataset.d, n.dataset.s);
const LIKES = ["Snack", "Breakfast", "Light meal", "Full meal"];
ACT.plcustom = n => { UI.own = { name: "", like: "Snack" }; go("s:pl-own", { d: n.dataset.d }, { swap: true }); };
ACT.gown = () => { UI.own = { name: "", like: "Snack" }; go("s:pl-own", {}); };
V["s:pl-own"] = () => sheet("Your own meal", '<div class="field"><label for="mn">Name</label><input id="mn" class="input" maxlength="24" autocomplete="off" placeholder="e.g. 4 pm mini meal" value="' + esc(UI.own.name) + '"></div><div class="fgroup"><h4>Pick recipes like</h4><div class="chips wrap">' +
  LIKES.map(x => '<span class="chip' + (UI.own.like === x ? " on" : "") + '" data-a="ownlike" data-t="' + x + '">' + x + "</span>").join("") + "</div></div>", btn("Add meal", "btn-primary", "", "ownadd"));
IN.mn = el => { UI.own.name = el.value; };
ACT.ownlike = n => { UI.own.like = n.dataset.t; refresh(); };
ACT.ownadd = () => {
  const typed = UI.own.name.trim(); if (!typed) return toast("Give your meal a name");
  const name = slotNames().find(s => s.toLowerCase() === typed.toLowerCase()) || typed;
  if (slotNames().indexOf(name) < 0) { S.myMeals = (S.myMeals || []).concat({ n: name, like: UI.own.like }); save(); }
  const p = cur().p; if (p.from === "padd") { UI.padd.m = name; return go("s:plan-add", { id: p.id }, { swap: true }); }
  const d = p.d; if (d) return openPick(d, name);
  if (UI.gen.meals.indexOf(name) < 0) UI.gen.meals.push(name); back();
};
function pickList() {
  const pk = UI.pk || (UI.pk = { tab: "Saved", q: "" }), s = cur().p.s; let list = pk.tab === "Saved" ? Object.keys(S.saved).map(i => RID[i]) : RECIPES;
  if (pk.q) list = list.filter(r => (r.name + r.tags.join(" ")).toLowerCase().indexOf(pk.q.toLowerCase()) >= 0);
  list = list.slice().sort((a, b) => (slotOk(b, s) ? 1 : 0) - (slotOk(a, s) ? 1 : 0));
  return list.map(r => '<div class="row" data-a="plpick" data-id="' + r.id + '">' + photo(r) + '<div class="body"><b>' + esc(r.name) + '</b><span class="val">' + fmtMin(r.mins) + " · " + r.prot + ' g protein</span></div><span class="circ sm">' + ico("plus", "sm") + "</span></div>").join("") || '<p class="t-small">Nothing here. Try “All recipes”.</p>';
}
V["s:pl-pick"] = p => { const pk = UI.pk || (UI.pk = { tab: "Saved", q: "" }), d = pdate(p.d);
  return sheet("Add to " + DOWL[dow(d)] + " " + esc(p.s.toLowerCase()), '<div class="search" style="margin-top:-4px">' + ico("search") + '<input id="psq" class="sinp" placeholder="Search recipes" value="' + esc(pk.q) + '"></div><div class="seg full"><button class="' + (pk.tab === "Saved" ? "on" : "") + '" data-a="pktab" data-t="Saved">Saved</button><button class="' + (pk.tab === "All" ? "on" : "") + '" data-a="pktab" data-t="All">All recipes</button></div><div class="cpick" id="pkl">' + pickList() + "</div>", "", true); };
IN.psq = el => { UI.pk.q = el.value; $("#pkl").innerHTML = pickList(); };
ACT.pktab = n => { UI.pk.tab = n.dataset.t; refresh(); };
ACT.plpick = n => { const p = cur().p; planAdd(p.d, p.s, +n.dataset.id); save(); UI.pday = p.d; back(); toast("Added to your Planner"); refresh(); };
V["s:pl-meal"] = p => { const m = S.plan[p.d][p.i], r = RID[m.id];
  const opt = (ic, t, a, red) => '<div class="row" data-a="' + a + '" data-d="' + p.d + '" data-i="' + p.i + '"><span class="lead' + (red ? " red" : "") + '">' + ico(ic) + '</span><div class="body"><b style="font-weight:500">' + t + "</b></div>" + (red ? "" : ico("chev-r", "sm")) + "</div>";
  return sheet("Edit this meal", '<div class="mini">' + photo(r) + '<div class="body"><small>' + DOWL[dow(pdate(p.d))] + " · " + esc(m.s) + "</small><b>" + esc(r.name) + '</b></div></div><div class="list">' + opt("cal", "Move to another day", "mvday") + opt("spark", "Swap for a similar recipe", "mvsim") + opt("book", "Open recipe", "mvopen") + opt("trash", "Remove from Planner", "mvrm", true) + "</div>");
};
ACT.mvopen = n => { const id = S.plan[n.dataset.d][+n.dataset.i].id; stack.pop(); go("recipe", { id, tab: "ing" }); };
ACT.mvrm = n => { S.plan[n.dataset.d].splice(+n.dataset.i, 1); save(); back(); toast("Removed from Planner"); refresh(); };
ACT.mvsim = n => { const m = S.plan[n.dataset.d][+n.dataset.i], r = RID[m.id], alts = RECIPES.filter(x => x.id !== m.id && slotOk(x, m.s) && (x.cat === r.cat || x.tags.some(t => r.tags.indexOf(t) >= 0))); const pick = alts[Math.floor(Math.random() * alts.length)] || r; m.id = pick.id; save(); back(); toast("Swapped for " + pick.name); refresh(); };
ACT.mvday = n => { UI.mv = { m: 0 }; go("s:pl-moveday", { d: n.dataset.d, i: +n.dataset.i }, { swap: true }); };
V["s:pl-moveday"] = p => { const src = pdate(p.d), base = new Date(src.getFullYear(), src.getMonth() + UI.mv.m, 1), tk = dkey(today());
  return sheet("Move to", '<p class="t-small" style="margin-top:-8px">Tap a day. It stays your ' + esc(S.plan[p.d][p.i].s.toLowerCase()) + ".</p>" + monthCal(base, d => { const k = dkey(d); return k === p.d ? "src" : k < tk ? "dis" : k === tk ? "today" : ""; }, "mvdaygo", "mvm"), "", true); };
ACT.mvm = n => { UI.mv.m += +n.dataset.m; refresh(); };
ACT.mvdaygo = n => { const p = cur().p, k = n.dataset.d; if (k === p.d) return; if (k < dkey(today())) return toast("Pick today or a later day");
  const [m] = S.plan[p.d].splice(p.i, 1); planAdd(k, m.s, m.id); UI.pday = k; save(); back(); toast("Moved to " + lbl(k)); refresh(); };

/* ---------- menus jour / semaine, copier, partager ---------- */
const actRows = items => '<div class="list">' + items.map(i => '<div class="row" data-a="' + i[0] + '"' + (i[4] || "") + '><span class="lead">' + ico(i[1]) + '</span><div class="body"><b style="font-weight:500">' + i[2] + '</b><span class="val">' + i[3] + "</span></div>" + ico("chev-r", "sm") + "</div>").join("") + "</div>";
V["s:pl-day"] = p => { const d = pdate(p.d), at = ' data-d="' + p.d + '"'; return sheet(DOWL[dow(d)] + " " + d.getDate(), actRows([["gday", "spark", "Generate this day", "Recipes picked for you", at], ["copyday", "share", "Copy this day", "To the dates you choose", at], ["daylist", "cart", "Create Smart List", "Ingredients for this day", at], ["shareplan", "mail", "Share", "Send this day to someone", ' data-l="' + DOWL[dow(d)] + " " + d.getDate() + '"']])); };
V["s:pl-week"] = () => { const m = monday(pdate(UI.pday || dkey(today()))), at = ' data-d="' + dkey(m) + '"'; return sheet(rangeLabel(m), actRows([["gweek", "spark", "Generate this week", "Recipes picked for the 7 days", at], ["copyweek", "share", "Copy this week", "To the weeks you choose", at], ["weeklist", "cart", "Create Smart List", "Ingredients for the week", at], ["shareplan", "mail", "Share", "Send this week to someone", ' data-l="' + rangeLabel(m) + '"']])); };
ACT.daylist = n => { rebuildList([n.dataset.d]); back(); toast("Smart list created", { label: "Open", fn: () => go("list", {}, { reset: true }) }); };
ACT.weeklist = n => { rebuildList(weekDates(pdate(n.dataset.d))); back(); toast("Smart list created", { label: "Open", fn: () => go("list", {}, { reset: true }) }); };
ACT.shareplan = n => go("s:pl-share", { l: n.dataset.l }, { swap: true });
V["s:pl-share"] = p => sheet("Share " + esc(p.l), '<p class="t-small" style="margin-top:-8px">Anyone with the link can see the meals, not edit them.</p><div class="lnk"><span>olto.app/p/m4Qd9</span><button class="btn btn-primary" data-a="copyplan">Copy link</button></div>');
ACT.copyplan = () => { try { navigator.clipboard.writeText("https://olto.app/p/m4Qd9"); } catch (e) {} back(); toast("Link copied"); };
function monthCal(base, cls, act, nav) {
  const first = new Date(base.getFullYear(), base.getMonth(), 1), off = dow(first), n = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  const cells = "MTWTFSS".split("").map(d => "<s>" + d + "</s>").join("") + "<i></i>".repeat(off) + Array.from({ length: n }, (_, i) => { const d = new Date(base.getFullYear(), base.getMonth(), i + 1); return '<i class="' + cls(d) + '" data-a="' + act + '" data-d="' + dkey(d) + '"><em>' + (i + 1) + "</em></i>"; }).join("");
  return '<div class="qcal"><div class="mh"><span data-a="' + nav + '" data-m="-1">' + ico("chev-l", "sm") + "</span><b>" + MON[base.getMonth()] + " " + base.getFullYear() + '</b><span data-a="' + nav + '" data-m="1">' + ico("chev-r", "sm") + '</span></div><div class="grid">' + cells + "</div></div>";
}
ACT.copyday = n => { UI.cp = { src: n.dataset.d, pick: [], m: 0 }; go("s:pl-copy", {}, { swap: true }); };
V["s:pl-copy"] = () => { const c = UI.cp, src = pdate(c.src), base = new Date(src.getFullYear(), src.getMonth() + c.m, 1);
  return sheet("Copy " + DOWL[dow(src)] + " " + src.getDate() + " to", '<p class="t-small" style="margin-top:-8px">Tap the dates. Meals already planned stay.</p>' + monthCal(base, d => dkey(d) === c.src ? "src" : c.pick.indexOf(dkey(d)) >= 0 ? "pick" : "", "cpd", "cpm"), btn("Copy to " + c.pick.length + " day" + (c.pick.length === 1 ? "" : "s"), "btn-primary", "", "cpgo"), true); };
ACT.cpd = n => { const c = UI.cp, k = n.dataset.d; if (k === c.src) return; const i = c.pick.indexOf(k); i < 0 ? c.pick.push(k) : c.pick.splice(i, 1); refresh(); };
ACT.cpm = n => { UI.cp.m += +n.dataset.m; refresh(); };
/* Copie un jour sur un autre sans toucher aux créneaux déjà remplis. */
function copyInto(from, to) { const had = asMeals(S.plan[to]).map(m => m.s); asMeals(S.plan[from]).filter(m => had.indexOf(m.s) < 0).forEach(m => planAdd(to, m.s, m.id)); }
ACT.cpgo = () => { const c = UI.cp; if (!c.pick.length) return toast("Pick at least one date"); c.pick.forEach(k => copyInto(c.src, k)); save(); back(); toast("Copied to " + c.pick.length + " day" + (c.pick.length === 1 ? "" : "s")); refresh(); };
ACT.copyweek = n => { UI.cw = { src: n.dataset.d, pick: [], m: 0 }; go("s:pl-copyw", {}, { swap: true }); };
/* La copie commence le jour touché : les 7 jours à partir de là reçoivent la semaine (lundi -> premier jour). */
const spanOf = (start, k) => { const i = Math.round((pdate(k) - pdate(start)) / 864e5); return i >= 0 && i < 7 ? i : -1; };
const overlap = (a, b) => Math.abs(Math.round((pdate(a) - pdate(b)) / 864e5)) < 7;
V["s:pl-copyw"] = () => { const c = UI.cw, src = pdate(c.src), base = new Date(src.getFullYear(), src.getMonth() + c.m, 1), tk = dkey(today());
  const cls = d => { const k = dkey(d), start = [c.src].concat(c.pick).find(s => spanOf(s, k) >= 0); if (!start) return k < tk ? "dis" : "";
    const i = spanOf(start, k); return "wk " + (start === c.src ? "src" : "pick") + (i === 0 ? " start" : i === 6 ? " end" : ""); };
  const cta = c.pick.length === 1 ? "Copy to " + rangeLabel(pdate(c.pick[0])) : "Copy to " + c.pick.length + " weeks";
  return sheet("Copy " + rangeLabel(src) + " to", '<p class="t-small" style="margin-top:-8px">Tap the first day. The week is copied over the 7 days from there. Meals already planned stay.</p>' + monthCal(base, cls, "cwd", "cwm"), btn(cta, "btn-primary", "", "cwgo"), true); };
ACT.cwd = n => { const c = UI.cw, k = n.dataset.d, hit = c.pick.find(s => spanOf(s, k) >= 0);
  if (hit) c.pick = c.pick.filter(s => s !== hit);
  else { if (k < dkey(today())) return toast("Pick today or a later day"); if (overlap(c.src, k)) return toast("Pick days outside the week you copy"); c.pick = c.pick.filter(s => !overlap(s, k)).concat(k); }
  refresh(); };
ACT.cwm = n => { UI.cw.m += +n.dataset.m; refresh(); };
ACT.cwgo = () => { const c = UI.cw; if (!c.pick.length) return toast("Pick a first day");
  c.pick.forEach(w => weekDates(pdate(c.src)).forEach((k, i) => copyInto(k, dkey(addDays(pdate(w), i))))); save(); back(); toast("Copied to " + c.pick.length + " week" + (c.pick.length === 1 ? "" : "s")); refresh(); };

/* ---------- générer un plan ---------- */
const PREFS = [["High protein", 4], ["Under 30 min", 9], ["Vegetarian", 11], ["Vegan", 10], ["Dairy-free", 3], ["Budget friendly", 2]];
function prefPass(r, p) { return p === "Under 30 min" ? r.mins <= 30 : p === "Vegetarian" ? r.tags.indexOf("Vegetarian") >= 0 || r.tags.indexOf("Vegan") >= 0 : p === "Dairy-free" ? r.tags.indexOf("Dairy-free") >= 0 || r.tags.indexOf("Vegan") >= 0 || !r.ing.some(i => i.aisle === "Dairy") : r.tags.indexOf(p) >= 0; }
function pickFor(slot, g, used) {
  let pool = RECIPES.filter(r => slotOk(r, slot)); const pref = pool.filter(r => g.prefs.every(p => prefPass(r, p))); if (pref.length) pool = pref;
  pool = pool.slice().sort(() => Math.random() - .5).sort((a, b) => ((used[a.id] || 0) - (used[b.id] || 0)) || (g.savedFirst ? (isSaved(b.id) ? 1 : 0) - (isSaved(a.id) ? 1 : 0) : 0));
  const r = pool[0] || RECIPES[0]; used[r.id] = (used[r.id] || 0) + 1; return r;
}
function generate(g) {
  const used = {}; let d = pdate(g.start), end = pdate(g.end), n = 0;
  for (; d <= end; d = addDays(d, 1)) { const k = dkey(d); S.plan[k] = asMeals(S.plan[k]).filter(m => g.meals.indexOf(m.s) < 0); g.meals.forEach(s => { planAdd(k, s, pickFor(s, g, used).id); n++; }); }
  save(); return n;
}
/* Un plan généré va du lundi au dimanche : la semaine affichée, jamais une semaine passée. */
const newGen = () => { const seen = monday(pdate(UI.pday || dkey(today()))), now = monday(today()), m = seen > now ? seen : now; return { meals: ["Lunch", "Dinner"], start: dkey(m), end: dkey(addDays(m, 6)), people: 2, prefs: ["High protein"], savedFirst: true, pick: 0, m: 0 }; };
ACT.genopen = () => { UI.gen = newGen(); go("gen1"); };
const quiz = (n, title, sub, body, cta) => '<div class="quiz"><div class="ob-top"><button class="circ" data-a="back" aria-label="Back">' + ico("chev-l") + '</button><div class="progress"><i style="width:' + n * 25 + '%"></i></div><button class="circ" data-a="genclose" aria-label="Close">' + ico("x") + '</button></div><div class="quiz-body"><div class="ob-head"><h1 class="t-h1">' + title + '</h1><p class="t-body" style="color:var(--soft)">' + sub + "</p></div>" + body + '</div><div class="quiz-foot">' + btn(cta || "Next", "btn-primary", "", "gnext") + "</div></div>";
const tick = on => '<span class="check' + (on ? " on" : "") + '">' + (on ? ico("check", "sm") : "") + "</span>";
ACT.genclose = () => { backTo("planner"); };
ACT.gnext = () => { const s = cur().v; if (s === "gen2" && UI.gen.pick) return toast("Pick the last day");
  if (s === "gen1") { if (!UI.gen.meals.length) return toast("Pick at least one meal"); go("gen2"); } else if (s === "gen2") go("gen3"); else if (s === "gen3") go("gen4"); else {
  const g = UI.gen; UI.genDone = () => { const n = generate(g); UI.pday = g.start; go("planner", {}, { reset: true }); toast("Your plan is ready · " + n + " meals"); }; go("gen-wait"); } };
V.gen1 = () => quiz(1, "Which meals should we plan?", "Pick one or more.", slotNames().map(t => '<div class="qmeal' + (UI.gen.meals.indexOf(t) >= 0 ? " on" : "") + '" data-a="gmeal" data-t="' + esc(t) + '"><b>' + esc(t) + "</b>" + tick(UI.gen.meals.indexOf(t) >= 0) + "</div>").join("") +
  '<div class="qmeal own" data-a="gown">' + ico("plus", "sm") + "<div><b>Add your own meal</b><span>e.g. 4 pm mini meal</span></div></div>");
ACT.gmeal = n => { const a = UI.gen.meals, t = n.dataset.t, i = a.indexOf(t); i < 0 ? a.push(t) : a.splice(i, 1); refresh(); };
const lbl = k => { const d = pdate(k); return DOW[dow(d)] + " " + d.getDate() + " " + MON[d.getMonth()].slice(0, 3); };
V.gen2 = () => { const g = UI.gen, st = pdate(g.start), base = new Date(st.getFullYear(), st.getMonth() + g.m, 1), tk = dkey(today()), t0 = today();
  const presets = [["This week", -dow(t0), 6 - dow(t0)], ["Next week", 7 - dow(t0), 13 - dow(t0)], ["2 weeks", -dow(t0), 13 - dow(t0)]].map(p => '<span class="chip' + (g.start === dkey(addDays(t0, p[1])) && g.end === dkey(addDays(t0, p[2])) ? " on" : "") + '" data-a="gpreset" data-a1="' + p[1] + '" data-a2="' + p[2] + '">' + p[0] + "</span>").join("");
  return quiz(2, "Which dates should we plan?", g.pick ? "Now pick the last day." : "Pick a preset, or tap a first and a last day.", '<div class="chips">' + presets + '</div><div class="qends"><div class="qend' + (!g.pick ? " on" : "") + '"><span>Start date</span><b>' + lbl(g.start) + '</b></div><div class="qend' + (g.pick ? " on" : "") + '"><span>End date</span><b>' + (g.pick ? "Pick a day" : lbl(g.end)) + "</b></div></div>" +
    monthCal(base, d => { const k = dkey(d), c = []; if (k < dkey(monday(t0))) c.push("dis"); if (k === g.start) c.push("start"); if (k === g.end && !g.pick) c.push("end"); if (k > g.start && k < g.end && !g.pick) c.push("in"); if (k === tk) c.push("today"); return c.join(" "); }, "gdate", "gmonth") +
    '<div class="qday people"><b>People at the table</b><span class="stepper"><i data-a="gppl" data-d="-1">−</i>' + g.people + '<i data-a="gppl" data-d="1">+</i></span></div>'); };
ACT.gpreset = n => { const g = UI.gen, t0 = today(); g.start = dkey(addDays(t0, +n.dataset.a1)); g.end = dkey(addDays(t0, +n.dataset.a2)); g.pick = 0; g.m = 0; refresh(); };
ACT.gdate = n => { const g = UI.gen, k = n.dataset.d; if (k < dkey(monday(today()))) return toast("Pick this week or later");
  if (!g.pick) { g.start = k; g.end = k; g.pick = 1; } else { if (k < g.start) { g.end = g.start; g.start = k; } else g.end = k; const max = dkey(addDays(pdate(g.start), 13)); if (g.end > max) { g.end = max; toast("Plans cover up to 14 days"); } g.pick = 0; } refresh(); };
ACT.gmonth = n => { UI.gen.m += +n.dataset.m; refresh(); };
ACT.gppl = n => { UI.gen.people = Math.max(1, Math.min(8, UI.gen.people + +n.dataset.d)); refresh(); };
V.gen3 = () => quiz(3, "Anything special?", "Optional. Your allergies are already filtered out.", '<div class="qprefs">' + PREFS.map(p => { const on = UI.gen.prefs.indexOf(p[0]) >= 0; return '<div class="qpref' + (on ? " on" : "") + '" data-a="gpref" data-t="' + p[0] + '">' + photo(RID[p[1]]) + "<b>" + p[0] + "</b>" + (on ? tick(1) : "") + "</div>"; }).join("") + "</div>");
ACT.gpref = n => { const a = UI.gen.prefs, t = n.dataset.t, i = a.indexOf(t); i < 0 ? a.push(t) : a.splice(i, 1); refresh(); };
V.gen4 = () => { const g = UI.gen, days = Math.round((pdate(g.end) - pdate(g.start)) / 864e5) + 1, rows = [["Meals", g.meals.join(", ") || "None", "gen1"], ["Dates", g.start === g.end ? lbl(g.start) : lbl(g.start) + " – " + lbl(g.end), "gen2"], ["People", g.people + " at the table", "gen2"], ["Preferences", g.prefs.join(", ") || "None", "gen3"]]
  .map(r => '<div class="row"><div class="body"><span class="val">' + r[0] + "</span><b>" + esc(r[1]) + '</b></div><button class="edit" data-a="gedit" data-v="' + r[2] + '">Edit</button></div>').join("");
  return quiz(4, "Ready to build your plan?", days * g.meals.length + " meals, picked for you.", '<div class="list recap big">' + rows + '<div class="row"><div class="body"><b>Use my saved recipes first</b></div><button class="switch' + (g.savedFirst ? " on" : "") + '" data-a="gsaved" aria-label="Saved first"></button></div></div>', "Generate my plan"); };
ACT.gedit = n => backTo(n.dataset.v);
ACT.gsaved = () => { UI.gen.savedFirst = !UI.gen.savedFirst; refresh(); };
ACT.gday = n => { const k = n.dataset.d, has = asMeals(S.plan[k]).map(m => m.s), used = {}, g = { prefs: UI.gen ? UI.gen.prefs : [], savedFirst: true }; ["Breakfast", "Lunch", "Dinner"].forEach(s => { if (has.indexOf(s) < 0) planAdd(k, s, pickFor(s, g, used).id); }); save(); back(); toast("Day generated"); refresh(); };
ACT.gweek = n => { stack.pop(); const g = newGen(); g.start = n.dataset.d; g.end = dkey(addDays(pdate(n.dataset.d), 6)); UI.gen = g; go("gen4"); };

/* ---------- Smart list ---------- */
const srcShort = t => { const a = t.split(", "); return a.length > 2 ? a.slice(0, 2).join(", ") + " +" + (a.length - 2) : t; };
V.list = () => {
  const items = S.list, tot = items.length, done = items.filter(i => i.done).length;
  const tb = '<div class="topbar"><h1 class="t-h1">Smart list</h1><div class="tools"><span class="av" data-a="go" data-v="me">' + esc(S.profile.name.charAt(0).toUpperCase()) + "</span></div></div>";
  if (!tot) return shell(tb + '<div class="empty mid"><span class="big">' + ico("cart", "lg") + '</span><h3 class="t-h3">Nothing to buy yet</h3><p class="t-small" style="max-width:34ch">Create a list from your planned meals, from any recipe, or add items yourself.</p><div class="stk">' + btn("Open Planner", "btn-primary", "cal", "nav").replace('data-a="nav"', 'data-a="nav" data-v="planner"') + btn("Add an item", "btn-secondary", "plus", "go").replace('data-a="go"', 'data-a="go" data-v="s:list-new"') + "</div></div>", "List");
  const row = i => '<div class="row sr' + (i.done ? " done" : "") + '" data-a="lcheck" data-id="' + i.id + '"><span class="check' + (i.done ? " on" : "") + '">' + (i.done ? ico("check", "sm") : "") + '</span><div class="body"><b>' + esc(i.name.charAt(0).toUpperCase() + i.name.slice(1)) + '</b><span class="val">' + esc(srcShort(i.src)) + '</span></div><span class="q">' + esc(i.manual ? i.u : qtyStr(i.n, i.u)) + "</span>" +
    (altsFor(i.name) && !i.done ? '<span class="swp" data-a="lswap" data-id="' + i.id + '">' + ico("spark", "sm") + "</span>" : "") + "</div>";
  const box = (title, rows) => '<div class="aisle"><h4>' + title + '</h4><div class="list">' + rows.map(row).join("") + "</div></div>";
  const aisles = AISLES.map(a => { const rows = items.filter(i => i.aisle === a && !i.done); return rows.length ? box(a + "<small>" + rows.length + "</small>", rows) : ""; }).join("");
  const checked = items.filter(i => i.done);
  const act = (a, ic, t, off) => '<button data-a="' + a + '"' + (off ? " disabled" : "") + ">" + ico(ic) + "<span>" + t + "</span></button>";
  const bar = '<div class="listbar">' + act("lclearall", "trash", "Clear list") + act("lclear", "check", "Remove checked", !done) + act("lshare", "share", "Share list") + "</div>";
  return shell('<div class="slhead">' + tb + '<div class="prog"><div class="quota"><span><b style="color:var(--ink)">' + done + " of " + tot + '</b> in the basket</span><span class="bar"><i style="width:' + Math.round(100 * done / tot) + '%"></i></span></div></div><div class="addbar" data-a="go" data-v="s:list-new">' + ico("plus", "sm") + "<span>Add an item</span></div></div>" +
    '<div class="sl-cols">' + aisles + "</div>" + (checked.length ? box("Done (" + checked.length + ")", checked) : "") + bar, "List");
};
/* La coche s'affiche d'abord, puis la ligne descend dans « Done ». */
ACT.lcheck = n => {
  const it = S.list.find(i => i.id === n.dataset.id); it.done = !it.done; save();
  n.classList.toggle("done", it.done); const c = $(".check", n); c.classList.toggle("on", it.done); c.innerHTML = it.done ? ico("check", "sm") : "";
  setTimeout(() => { if (cur().v !== "list") return; refresh();
    if (S.list.length && S.list.every(i => i.done)) setTimeout(() => { if (cur().v === "list" && S.list.length && S.list.every(i => i.done)) go("list-done"); }, 450); }, 260);
};
/* Retirer se fait tout de suite, avec « Undo » pour revenir en arrière. */
const dropItems = (keep, msg) => { const before = S.list; S.list = before.filter(keep); save(); refresh(); toast(msg, { label: "Undo", fn: () => { S.list = before; save(); refresh(); } }); };
ACT.lclear = () => dropItems(i => !i.done, "Checked items removed");
ACT.lclearall = () => dropItems(() => false, "List cleared");
ACT.lshare = () => go("s:list-share");
ACT.lswap = (n, e) => { e.stopPropagation(); UI.lsw = 0; UI.lswc = ""; go("s:list-swap", { id: n.dataset.id }); };
/* Trois propositions, ou « Custom » : ce qu'on tape l'emporte sur la proposition cochée. */
V["s:list-swap"] = p => { const it = S.list.find(i => i.id === p.id), alts = altsFor(it.name), own = UI.lswc || "", sel = own.trim() ? -1 : UI.lsw || 0;
  const rows = alts.map((a, i) => '<div class="row" data-a="lswpick" data-i="' + i + '"><span class="radio' + (i === sel ? " on" : "") + '"></span><div class="body"><b>' + a[0] + '</b><span class="val">' + a[1] + "</span></div></div>").join("");
  return sheet("Swap " + esc(it.name), '<p class="t-small" style="margin-top:-8px">Pick a substitute. It keeps the same quantity.</p><div class="list">' + rows + '</div><div class="field"><label for="lswc">Custom</label><input id="lswc" class="input" maxlength="40" autocomplete="off" placeholder="Type any ingredient" value="' + esc(own) + '"></div>', '<button class="btn btn-primary l block" data-a="lswapgo" data-id="' + it.id + '">' + ico("swap", "sm") + "Swap ingredient</button>"); };
IN.lswc = el => { UI.lswc = el.value; refresh(); };
ACT.lswpick = n => { UI.lsw = +n.dataset.i; UI.lswc = ""; const f = $("#lswc"); if (f) { f.value = ""; f.blur(); } refresh(); };
ACT.lswapgo = n => { const it = S.list.find(i => i.id === n.dataset.id), own = (UI.lswc || "").trim(); it.name = (own || altsFor(it.name)[UI.lsw || 0][0]).toLowerCase(); save(); back(); toast("Swapped"); refresh(); };
V["s:list-new"] = () => { const a = UI.lnew = UI.lnew || { aisle: "Produce" };
  return sheet("Add an item", '<div class="field"><label for="ln">Item</label><input id="ln" class="input" placeholder="e.g. Oat milk"></div><div class="field"><label for="lq">Quantity <span class="t-small">(optional)</span></label><input id="lq" class="input" placeholder="e.g. 2 packs"></div><div class="fgroup"><h4>Aisle</h4><div class="chips wrap">' + AISLES.map(x => '<span class="chip' + (a.aisle === x ? " on" : "") + '" data-a="lnaisle" data-t="' + x + '">' + x + "</span>").join("") + "</div></div>", btn("Add to list", "btn-primary", "", "lnadd"), true); };
ACT.lnaisle = n => { UI.lnew.aisle = n.dataset.t; const keep = [($("#ln") || {}).value, ($("#lq") || {}).value]; refresh(); $("#ln").value = keep[0] || ""; $("#lq").value = keep[1] || ""; };
ACT.lnadd = () => { const name = ($("#ln").value || "").trim(), q = ($("#lq").value || "").trim(); if (!name) return toast("Type an item"); S.list.push({ id: "i" + Math.random().toString(36).slice(2, 8), name: name.toLowerCase(), n: 1, u: q, aisle: UI.lnew.aisle, src: "Added by you", done: false, manual: true }); save(); back(); toast("Added to your list"); refresh(); };
V["s:list-share"] = () => sheet("Share your list", '<p class="t-small" style="margin-top:-8px">Send the list to someone, or copy it as text.</p><div class="lnk"><span>olto.app/l/k8Vd2</span><button class="btn btn-primary" data-a="copylist">Copy as text</button></div>');
ACT.copylist = () => { const txt = AISLES.map(a => { const r = S.list.filter(i => i.aisle === a); return r.length ? a + "\n" + r.map(i => (i.done ? "[x] " : "[ ] ") + i.name + " " + qtyStr(i.n, i.u)).join("\n") : ""; }).filter(Boolean).join("\n\n"); try { if (navigator.share) navigator.share({ text: txt }).catch(() => 0); else navigator.clipboard.writeText(txt); } catch (e) {} back(); toast("List copied"); };

/* ---------- Mode cuisine ---------- */
function newCook(id) { return { id, step: 0, ready: {}, timers: [], seen: false }; }
const CK = () => UI.ck;
const mmss = s => pad(Math.floor(s / 60)) + ":" + pad(s % 60);
const stepMins = t => { const m = t.match(/(\d+)(?:\s*[–-]\s*\d+)?\s*(min|minute)/i); return m ? +m[1] : 0; };
const ckDots = (n, of) => '<div class="ck-dots">' + Array.from({ length: of }, (_, i) => '<i class="' + (i < n ? "on" : "") + '"></i>').join("") + "</div>";
const ckTop = (n, of) => '<div class="ck-top"><span class="circ" data-a="ckquit">' + ico("x") + "</span>" + ckDots(n, of) + '<span class="ck-sp"></span></div>';
function ckTimers() {
  const c = CK(), now = Date.now(); if (!c.timers.length) return '<div id="cktm"></div>';
  return '<div id="cktm"><div class="ck-timers' + (c.timers.length > 1 ? " many" : "") + '">' + c.timers.map((t, i) => '<div class="tm run">' + ico("timer", "sm") + "<div><small>" + esc(t.label) + '</small><b data-end="' + t.end + '">' + mmss(Math.max(0, Math.ceil((t.end - now) / 1000))) + '</b></div><span class="tbtn" data-a="cktmx" data-i="' + i + '">' + ico("x", "sm") + "</span></div>").join("") + "</div></div>";
}
const ckTools = () => '<div class="ck-tools"><button class="btn btn-soft s" data-a="go" data-v="s:ck-ings">' + ico("cart", "sm") + 'Ingredients</button><button class="btn btn-soft s" data-a="go" data-v="s:ck-steps">' + ico("book", "sm") + "All steps</button></div>";
V.cook = p => {
  if (!UI.ck || UI.ck.id !== p.id) UI.ck = newCook(p.id);
  const c = CK(), r = RID[c.id], total = r.steps.length + 1, n = c.step;
  if (n === 0) {
    const rows = ingList(r).map((g, i) => '<div class="row' + (c.ready[i] ? " on" : "") + '" data-a="ckready" data-i="' + i + '"><span class="check' + (c.ready[i] ? " on" : "") + '">' + (c.ready[i] ? ico("check", "sm") : "") + '</span><div class="body"><b>' + esc(g.name) + '</b></div><span class="val">' + qty(g, r.id) + "</span></div>").join("");
    return '<div class="ck">' + ckTop(1, total) + '<div class="ck-body"><div class="ck-photo">' + photo(r) + '</div><div class="ck-txt"><div class="ck-lbl">Step 1 of ' + total + " · " + fmtMin(r.mins) + " · " + serv(r.id) + ' servings</div><p class="ck-step" style="font-size:24px">Everything ready?</p><div class="ready">' + rows + '</div></div></div><div class="ck-nav"><button class="btn btn-primary l" data-a="cknext">Next step</button></div></div>';
  }
  const text = r.steps[n - 1], mins = stepMins(text), running = c.timers.some(t => t.step === n);
  const used = ingList(r).filter(g => text.toLowerCase().indexOf(g.name.toLowerCase().split(",")[0].replace(/s$/, "")) >= 0).slice(0, 4);
  const tiles = used.length ? '<div class="ck-lbl">For this step</div><div class="itiles">' + used.map(g => '<div class="itile"><i></i><b>' + esc(g.name) + "</b><span>" + qty(g, r.id) + "</span></div>").join("") + "</div>" : "";
  const last = n === total - 1;
  return '<div class="ck">' + ckTop(n + 1, total) + ckTimers() + '<div class="ck-body"><div class="ck-photo">' + photo(r) + '</div><div class="ck-txt"><div class="ck-lbl">Step ' + (n + 1) + " of " + total + '</div><p class="ck-step">' + esc(text) + "</p>" +
    (mins && !running ? '<button class="btn btn-primary block" data-a="cktimer" data-m="' + mins + '">' + ico("play", "sm") + "Start " + mins + " min timer</button>" : "") + tiles + "</div></div>" + ckTools() +
    '<div class="ck-nav"><span class="circ" data-a="ckprev">' + ico("chev-l") + '</span><button class="btn btn-primary l" data-a="cknext">' + (last ? "Finish" : "Next step") + "</button></div></div>";
};
HOOK.cook = el => {
  const c = CK(); if (!c) return; clearInterval(render.tick);
  if (c.alert) return;
  render.tick = setInterval(() => {
    const now = Date.now(); let fired = null;
    c.timers.forEach(t => { if (t.end <= now && !fired) fired = t; });
    if (fired) { clearInterval(render.tick); c.alert = fired; c.timers = c.timers.filter(t => t !== fired); try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) {} return go("ck-alert", {}, { replace: false }); }
    $$("#cktm [data-end]").forEach(b => b.textContent = mmss(Math.max(0, Math.ceil((+b.dataset.end - now) / 1000))));
  }, 500);
};
HOOK["s:ck-ings"] = HOOK["s:ck-steps"] = HOOK["s:ck-quit"] = el => HOOK.cook(el);
ACT.ckready = n => { const c = CK(), i = +n.dataset.i; c.ready[i] = !c.ready[i]; refresh(); };
ACT.cknext = () => { const c = CK(), r = RID[c.id]; if (c.step >= r.steps.length) { UI.rate = 0; return go("ck-done", {}, { replace: true }); } c.step++; refresh(); const m = mainEl(); if (m) m.scrollTop = 0; };
ACT.ckprev = () => { const c = CK(); if (c.step > 0) { c.step--; refresh(); } else back(); };
ACT.cktimer = n => { const c = CK(), m = +n.dataset.m; c.timers.push({ step: c.step, label: "Step " + (c.step + 1), end: Date.now() + m * 60000 }); refresh(); toast("Timer started · " + m + " min"); };
ACT.cktmx = n => { CK().timers.splice(+n.dataset.i, 1); refresh(); };
ACT.ckquit = () => { const c = CK(); if (c.step === 0 || c.step >= RID[c.id].steps.length + 1) { UI.ck = null; return backTo(stack[0].v === "cook" ? "home" : stack.find(x => x.v === "recipe") ? "recipe" : "home"); } go("s:ck-quit"); };
V["s:ck-quit"] = () => sheet("Leave cooking mode?", '<p class="t-body" style="color:var(--ink-2)">' + (CK().timers.length ? "Your timer is still running. " : "") + "You can come back from the recipe any time.</p>", btn("Keep cooking", "btn-primary", "", "back") + '<button class="btn btn-soft l block" data-a="ckleave">Leave</button>');
ACT.ckleave = () => { UI.ck = null; const i = stack.map(x => x.v).lastIndexOf("recipe"); if (i >= 0) { stack.length = i + 1; render.same = true; render(); } else go("home", {}, { reset: true }); };
V["s:ck-ings"] = () => { const c = CK(), r = RID[c.id];
  const rows = ingList(r).map((g, i) => '<div class="row" style="min-height:48px" data-a="ckready" data-i="' + i + '"><span class="check' + (c.ready[i] ? " on" : "") + '">' + (c.ready[i] ? ico("check", "sm") : "") + '</span><div class="body"><b style="font-weight:500">' + esc(g.name) + '</b></div><span class="val">' + qty(g, r.id) + "</span></div>").join("");
  return sheet("Ingredients", '<div class="list">' + rows + '</div><div class="port" style="gap:14px"><i data-a="serv" data-d="-1">−</i><b style="font-size:28px;min-width:40px">' + serv(r.id) + '</b><i data-a="serv" data-d="1">+</i><span class="t-small">servings</span></div>', "", true); };
V["s:ck-steps"] = () => { const c = CK(), r = RID[c.id], all = ["Get everything ready"].concat(r.steps);
  const rows = all.map((t, i) => '<div class="row' + (i < c.step ? " done" : i === c.step ? " cur" : "") + '" data-a="ckjump" data-i="' + i + '"><span class="n">' + (i < c.step ? ico("check", "sm") : i + 1) + '</span><div class="body"><b style="font-weight:' + (i === c.step ? 800 : 500) + '">' + esc(t) + "</b>" + (i > 0 && stepMins(t) ? "<span class=tm>" + ico("timer") + stepMins(t) + " min timer</span>" : "") + "</div></div>").join("");
  return sheet("All steps", '<div class="allst">' + rows + "</div>", "", true); };
ACT.ckjump = n => { CK().step = +n.dataset.i; back(); refresh(); };
V["ck-alert"] = () => { const c = CK(), r = RID[c.id], t = c.alert || { label: "Timer" };
  return '<div class="ck">' + ckTop(c.step + 1, r.steps.length + 1) + '<div class="ck-body"></div></div><div class="ck-alert grainbg"><span class="ring">' + ico("bell") + "</span><h1>Time's up!</h1><p>" + esc(t.label) + " is done. " + esc(r.steps[Math.min(c.step, r.steps.length - 1)] || "") + '</p><div class="acts"><button class="btn w l block" data-a="ckstop">Stop timer</button><span class="addl">Add time</span><div class="adds"><i data-a="ckadd" data-d="-1">−</i><b>' + (UI.addm || 3) + ' min</b><i data-a="ckadd" data-d="1">+</i></div><button class="btn o l block" data-a="ckmore">Add ' + (UI.addm || 3) + " min</button></div></div>"; };
HOOK["ck-alert"] = () => { try { navigator.vibrate && navigator.vibrate([400, 200, 400]); } catch (e) {} };
ACT.ckstop = () => { CK().alert = null; stack.pop(); render.same = true; render(); };
ACT.ckadd = n => { UI.addm = Math.max(1, Math.min(10, (UI.addm || 3) + +n.dataset.d)); refresh(); };
ACT.ckmore = () => { const c = CK(); c.timers.push({ step: c.step, label: c.alert.label, end: Date.now() + (UI.addm || 3) * 60000 }); c.alert = null; stack.pop(); render.same = true; render(); };
const RTAGS = ["Full of flavour", "Easy to follow", "Quick", "Family loved it", "Needed more salt", "I changed something"];
V["ck-done"] = () => { const c = CK() || { id: 0 }, r = RID[c.id], s = UI.rate || 0, tg = UI.rtags = UI.rtags || [];
  return '<div class="ck-done rate"><div class="ck-top" style="width:100%"><span class="circ" data-a="ckfin">' + ico("x") + '</span><div style="flex:1"></div></div><div class="stage-in"><h1>Dinner is served!</h1><p>How was your ' + esc(r.name.toLowerCase()) + '?</p><div class="stars-big">' + stars(s, true).replace(/data-a="star"/g, 'data-a="ckstar"') + '</div><div class="rtags">' + RTAGS.map(t => '<span class="chip' + (tg.indexOf(t) >= 0 ? " on" : "") + '" data-a="ckrtag" data-t="' + t + '">' + t + '</span>').join("") + '</div><textarea id="ckrv" class="input" rows="3" placeholder="What would you tell the next cook?"></textarea></div><div class="acts"><span class="t-small">Your review is public, under this recipe.</span><button class="btn btn-primary l block" data-a="ckpost">Post my review</button><button class="btn btn-ghost block" data-a="ckfin">Not now</button></div></div>'; };
ACT.ckstar = n => { const keep = ($("#ckrv") || {}).value; UI.rate = +n.dataset.i; refresh(); if ($("#ckrv")) $("#ckrv").value = keep || ""; };
ACT.ckrtag = n => { const keep = ($("#ckrv") || {}).value, a = UI.rtags, t = n.dataset.t, i = a.indexOf(t); i < 0 ? a.push(t) : a.splice(i, 1); refresh(); if ($("#ckrv")) $("#ckrv").value = keep || ""; };
ACT.ckpost = () => { const c = CK(), s = UI.rate || 5, tx = (($("#ckrv") || {}).value || "").trim() || UI.rtags.join(", "); S.ratings[c.id] = s; if (tx) (S.reviews[c.id] = S.reviews[c.id] || []).unshift({ s, tx }); save(); UI.rtags = []; UI.rate = 0; toast("Thanks, review posted"); ACT.ckfin(); };
ACT.ckfin = () => { const id = CK() && CK().id; UI.ck = null; UI.rtags = []; go("recipe", { id: id == null ? 0 : id, tab: "ing" }, { reset: true }); };

/* ---------- onboarding : ob0..ob22 sont des écrans vivants (ce fichier), ob23 est le mur d'offre ---------- */
const OB = DATA.onb;
const OBS = () => S.ob || (S.ob = {});
const OBCHECK = '<svg class="o2-ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>';
const OBAUTO = { 0: 2600, 1: 2900, 2: 2600, 3: 2600, 10: 4000, 11: 2800, 16: 3600, 19: 3600 };   // écrans qui passent seuls (ms)
const OBSTEP = { 4: .08, 5: .15, 6: .23, 7: .31, 8: .39, 9: .47, 12: .55, 13: .63, 14: .7, 15: .77, 17: .85, 21: .93, 22: .96 };
const OBTR = { 0: "wave", 1: "wave", 2: "wave", 3: "wave", 4: "wave", 10: "drop", 11: "wave", 16: "wave", 18: "drop", 19: "wave", 20: "drop", 23: "wave" };

const pic = n => "photos/p" + n + ".webp";
const d = s => ' style="--d:' + s + 's"';
const h1 = (t, cls) => '<h1 class="o2-h a-up ' + (cls || "") + '"' + d(.15) + ">" + t + "</h1>";
const sub = t => '<p class="o2-sub a-up"' + d(.3) + ">" + t + "</p>";
const obLogo = cls => { const l = DATA.logo || { box: "0 0 1 1", d: "" }; return '<svg class="' + cls + '" viewBox="' + l.box + '" aria-label="Olto"><path fill="currentColor" fill-rule="evenodd" d="' + l.d + '"/></svg>'; };
/* le mot qui se remplit de bas en haut : exactement celui de l'ouverture (un seul dessin, un seul mouvement) */
const obFilling = () => { const m = /<svg class="o-name"[\s\S]*?<\/svg>/.exec(SCREENS.open || ""); return m ? m[0].replace(/o-fill/g, "ob-filling") : obLogo(""); };
const sqCard = (n, name, delay) => '<div class="o2-card a-pop"' + d(delay) + '><img src="' + pic(n) + '" alt="">' + (name ? "<b>" + name + "</b>" : "") + "</div>";

/* le bas de page : une vague symétrique, le bouton rouge, rien d'autre */
const OBWAVE = "M0 18C28 18 46 30 92 30C140 30 148 4 195 4C242 4 250 30 298 30C344 30 362 18 390 18V36H0Z";
function obDock(label, o) {
  o = o || {};
  return '<div class="o2-dock' + (o.off ? " off" : "") + '">' +
    '<svg class="o2-wave" viewBox="0 0 390 36" preserveAspectRatio="none" aria-hidden="true"><path d="' + OBWAVE + '"/></svg>' +
    '<button class="o2-go" data-a="obnext">' + label + "</button>" +
    (o.second ? '<button class="o2-alt" data-a="obalt">' + o.second + "</button>" : "") + "</div>";
}
/* le haut : retour, trait d'avancement, passer (démo) */
function obTop(i) {
  const k = OBSTEP[i] * 100, prev = Object.keys(OBSTEP).map(Number).filter(n => n < i).pop(), from = prev === undefined ? 0 : OBSTEP[prev] * 100;
  return '<div class="o2-top"><button class="o2-back" data-a="back" aria-label="Back">' + ico("chev-l") + "</button>" +
    '<svg class="o2-line" viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true"><path class="rail" pathLength="100" d="M4 6C76 2 164 10 236 6"/><path class="fill" pathLength="100" d="M4 6C76 2 164 10 236 6" style="--from:' + from + ";stroke-dasharray:" + k + ' 200"/></svg>' +
    '<button class="o2-skip" data-a="obskip">Skip</button></div>';
}
function obScreen(i, bg, body, dock) {
  const auto = OBAUTO[i] !== undefined;
  return '<div class="o2 o2-' + bg + (auto ? ' auto" data-a="obnext' : "") + '">' + (OBSTEP[i] !== undefined ? obTop(i) : "") + '<div class="o2-body">' + body + "</div>" + (dock || "") + "</div>";
}
const obDots = i => '<div class="o2-dots">' + [0, 1, 2, 3].map(k => "<i" + (k <= i ? ' class="on"' : "") + "></i>").join("") + "</div>";

/* choix : data-k = réponse, data-v = valeur ; multi = plusieurs */
const picked = (k, v) => { const x = OBS()[k]; return Array.isArray(x) ? x.indexOf(v) >= 0 : x === v; };
const choice = (k, v, inner, cls, multi, delay) => '<button class="' + cls + (picked(k, v) ? " on" : "") + ' a-up" data-a="obpick" data-k="' + k + '" data-v="' + v + '"' + (multi ? ' data-m="1"' : "") + d(delay) + ' aria-pressed="' + picked(k, v) + '">' + inner + "</button>";

/* 0 à 3 : les quatre pages d'argument */
V.ob0 = () => obScreen(0, "red", obDots(0) + h1("Tired of<br>deciding what’s<br>for dinner?", "xl") +
  '<div class="o2-scatter">' + sqCard("13", "", .2) + sqCard("03", "", .35) + sqCard("08", "", .5) +
  [1, 2, 3].map(n => '<span class="o2-q q' + n + ' a-pop"' + d(.65 + n * .12) + ">?</span>").join("") + "</div>");

V.ob1 = () => {
  let ticks = "";
  for (let n = 0; n < 60; n++) { const a = n / 60 * 2 * Math.PI, r = n % 5 ? 140 : 146; ticks += "M" + (150 + Math.sin(a) * 134).toFixed(1) + " " + (150 - Math.cos(a) * 134).toFixed(1) + "L" + (150 + Math.sin(a) * r).toFixed(1) + " " + (150 - Math.cos(a) * r).toFixed(1); }
  return obScreen(1, "green", obDots(1) + h1("Eat well without<br>living in the<br>kitchen.", "xl") +
    '<div class="o2-timer"><svg viewBox="0 0 300 300" aria-hidden="true"><path class="tk" d="' + ticks + '"/><circle class="rail" cx="150" cy="150" r="112"/><circle class="run" cx="150" cy="150" r="112" pathLength="100"/></svg><b class="o2-count">Ready!</b></div>' +
    '<p class="o2-foot a-up"' + d(1.3) + ">Dinners that fit your evening.</p>");
};

V.ob2 = () => obScreen(2, "pink", obDots(2) + h1("You’re in<br>the right<br>place.", "xxl left") +
  '<svg class="o2-under" viewBox="0 0 180 12" aria-hidden="true"><path pathLength="100" d="M4 7C55 2 120 11 176 6"/></svg>' +
  '<p class="o2-sub left a-up"' + d(.7) + ">Recipes picked around you.</p>" +
  '<div class="o2-strip"><div>' + [["19", "Creamy tomato polenta"], ["06", "Grilled salmon salsa"], ["09", "Sweet potato burrata"], ["13", "Lemon chicken"]].map((c, n) => sqCard(c[0], c[1], .4 + n * .1)).join("") + "</div></div>");

V.ob3 = () => obScreen(3, "cream", obDots(3) + h1("Plan once.<br>Eat well<br>all week.", "xl") +
  '<div class="o2-week">' + ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, n) => '<div class="a-pop"' + d(.5 + n * .08) + '><img class="a-pop" src="' + pic(["19", "13", "04", "08", "06", "02", "11"][n]) + '" alt=""' + d(.8 + n * .1) + "><b>" + day + "</b></div>").join("") + "</div>");

/* 4 : prénom */
V.ob4 = () => {
  const n = OBS().name || "";
  return obScreen(4, "paper", h1("Hello, cook!<br>What’s your name?", "left") +
    '<div class="field a-up"' + d(.35) + '><label for="ob-name">First name</label><input id="ob-name" class="input" autocomplete="given-name" maxlength="30" value="' + esc(n) + '" placeholder="Your first name"></div>' +
    '<p class="o2-hi">' + (n ? "Nice to meet you, " + esc(n) + "." : "") + "</p>", obDock("Continue", { off: !n }));
};

/* 5 : date de naissance, molettes */
const OBM = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const obDob = () => OBS().dob || [14, 5, 1994];
const obRange = (a, b) => Array.from({ length: b - a + 1 }, (_, n) => a + n);
V.ob5 = () => {
  const v = obDob(), cols = [["Day", obRange(1, 31), v[0] - 1], ["Month", OBM, v[1]], ["Year", obRange(1930, 2013), v[2] - 1930]];
  return obScreen(5, "paper", h1("When were<br>you born?", "left") + sub("Just to check the app is right for you.") +
    '<div class="o2-wheels a-up"' + d(.35) + ">" + cols.map((c, k) => "<div><span>" + c[0] + '</span><div class="o2-wheel" data-col="' + k + '" data-i="' + c[2] + '" role="listbox" aria-label="' + c[0] + '" tabindex="0">' + c[1].map((x, n) => "<i" + (n === c[2] ? ' class="on"' : Math.abs(n - c[2]) === 1 ? ' class="near"' : "") + ">" + x + "</i>").join("") + "</div></div>").join("") + "</div>", obDock("Continue"));
};

V.ob6 = () => obScreen(6, "paper", h1("What’s your<br>main goal?", "left") +
  '<div class="o2-rows">' + ["Save time", "Eat healthier", "Build muscle", "Save money", "Cook for fun"].map((l, n) => choice("goal", l, "<span>" + l + "</span>" + OBCHECK, "o2-row", false, .25 + n * .07)).join("") + "</div>", obDock("Continue", { off: !OBS().goal }));

const OBFEED = { "1 to 2": ["Good start!", "We’ll keep it easy."], "3 to 4": ["Great rhythm!", "A weekly plan pays off here."], "5 to 6": ["Impressive!", "Fresh ideas are on the way."], "7/7": ["Every night!", "A plan will save you hours."] };
V.ob7 = () => {
  const f = OBFEED[OBS().nights];
  return obScreen(7, "paper", h1("How many nights<br>do you cook?", "left") +
    '<div class="o2-rounds">' + Object.keys(OBFEED).map((l, n) => choice("nights", l, l, "o2-round", false, .25 + n * .07)).join("") + "</div>" +
    '<div class="o2-slot">' + (f ? '<div class="o2-feed"><b>' + f[0] + "</b><span>" + f[1] + "</span></div>" : "") + "</div>", obDock("Continue", { off: !f }));
};

V.ob8 = () => obScreen(8, "paper", h1("Do you follow<br>a diet?", "left") + sub("Pick all that fit.") +
  '<div class="o2-chips">' + ["High protein", "Low carb", "Keto", "Mediterranean", "Vegetarian", "Vegan", "Pescatarian", "Gluten-free", "Dairy-free", "No specific diet"].map((l, n) => choice("diets", l, (picked("diets", l) ? OBCHECK : "") + "<span>" + l + "</span>", "o2-chip", true, .25 + n * .04)).join("") + "</div>", obDock("Continue"));

V.ob9 = () => obScreen(9, "paper", h1("Anything you<br>avoid?", "left") + sub("We’ll never show it to you.") +
  '<div class="o2-grid3">' + ["Gluten", "Lactose", "Crustaceans", "Eggs", "Fish", "Soy", "Peanuts", "Tree nuts", "Celery", "Mustard", "Mollusks", "Sesame"].map((l, n) => choice("avoid", l, "<span>" + l + "</span>" + (picked("avoid", l) ? '<em aria-hidden="true">×</em>' : ""), "o2-al", true, .2 + n * .03)).join("") + "</div>", obDock("Continue"));

V.ob10 = () => obScreen(10, "green", h1("Swap any<br>ingredient.", "xl") +
  '<div class="o2-swap a-up"' + d(.4) + '><img src="' + pic("19") + '" alt="">' +
  "<p><span>Polenta</span><span>150 g</span></p>" +
  '<div class="o2-sw"><p class="was" aria-hidden="true"><span>Cream</span><em>Swap</em></p><p class="now"><span>Coconut cream<small>Dairy-free</small></span><span>150 ml</span></p></div>' +
  "<p><span>Cherry tomatoes</span><span>300 g</span></p></div>" +
  '<p class="o2-foot a-up"' + d(2.4) + ">Same recipe, your way.</p>");

V.ob11 = () => obScreen(11, "pink", h1("Thousands of<br>recipes. New ones<br>every week.", "l") +
  '<div class="o2-cols">' + [0, 1, 2].map(c => "<div>" + [0, 1, 2, 3, 4, 5].map(r => '<img src="' + pic(("0" + ((c * 6 + r) % 20 + 1)).slice(-2)) + '" alt="">').join("") + "</div>").join("") + "</div>");

V.ob12 = () => obScreen(12, "paper", h1("What sounds<br>good?", "left") +
  '<div class="o2-cui">' + [["Italian", "11"], ["Mexican", "18"], ["Asian", "20"], ["Middle Eastern", "01"], ["American", "14"], ["Greek", "09"]].map((c, n) => choice("cuisines", c[0], '<img src="' + pic(c[1]) + '" alt=""><b>' + c[0] + "</b>" + (picked("cuisines", c[0]) ? "<u>" + OBCHECK + "</u>" : ""), "o2-cu", true, .25 + n * .05)).join("") + "</div>", obDock("Continue"));

const obMins = () => OBS().mins || 30;
V.ob13 = () => obScreen(13, "paper", h1("How much time<br>on a weeknight?", "left") +
  '<div class="o2-time a-up"' + d(.35) + '><b id="ob-min">' + obMins() + "</b><span>minutes</span>" +
  '<input id="ob-mins" type="range" min="15" max="60" step="5" value="' + obMins() + '" aria-label="Minutes on a weeknight" style="--p:' + (obMins() - 15) / 45 * 100 + '%">' +
  '<div class="o2-scale"><i>15</i><i>30</i><i>45</i><i>60</i></div></div>', obDock("Continue"));

/* 14 : les personnes, elles se donnent la main */
// par personne (60 de large) : la main gauche, la tête en boucle, la main droite, puis le corps
const obArms = x => "C" + [x + 12, 78, x + 18, 62, x + 30, 62, x + 48, 62, x + 48, 30, x + 30, 30, x + 12, 30, x + 12, 62, x + 30, 62, x + 42, 62, x + 48, 78, x + 60, 78].join(" ");
const obTorso = x => "M" + (x + 16) + " 112C" + [x + 16, 80, x + 21, 63, x + 30, 63, x + 39, 63, x + 44, 80, x + 44, 112].join(" ");
const obPeople = () => OBS().people || 2;
function obHands(n) {
  const xs = Array.from({ length: n }, (_, k) => k * 60);
  const path = "M0 78" + xs.map(obArms).join("") + xs.map(obTorso).join("");
  return '<svg class="o2-hands" viewBox="-4 22 ' + (n * 60 + 8) + ' 96" role="img" aria-label="' + n + ' people holding hands"><path data-n="' + n + '" pathLength="100" style="stroke-width:' + (3.2 / Math.min(327 / (n * 60 + 8), 170 / 96)).toFixed(2) + '" d="' + path + '"/></svg>';
}
V.ob14 = () => {
  const n = obPeople();
  return obScreen(14, "paper", h1("Cooking for<br>how many?", "left") + sub("Recipes and lists scale with you.") +
    '<div class="o2-people">' + obHands(n) + "</div>" +
    '<p class="o2-count-l">' + (n > 5 ? "6 or more" : n) + (n === 1 ? " person" : " people") + "</p>" +
    '<div class="o2-nums a-up"' + d(.35) + ">" + [1, 2, 3, 4, 5, 6].map(k => '<button data-a="obpeople" data-n="' + k + '"' + (k === n ? ' class="on" aria-pressed="true"' : "") + ">" + (k === 6 ? "6+" : k) + "</button>").join("") + "</div>", obDock("Continue"));
};

V.ob15 = () => obScreen(15, "paper", h1("What do you<br>cook with?", "left") +
  '<div class="o2-chips two">' + ["Hob", "Oven", "Microwave", "Air fryer", "Slow cooker", "Blender", "Pressure cooker", "Grill"].map((l, n) => choice("gear", l, (picked("gear", l) ? OBCHECK : "") + "<span>" + l + "</span>", "o2-chip", true, .25 + n * .05)).join("") + "</div>", obDock("Continue"));

const obRing = (val, big) => '<svg class="o2-ring" viewBox="0 0 108 108" style="--v:' + val * 100 + '"><circle class="rail" cx="54" cy="54" r="46"/><circle class="run" cx="54" cy="54" r="46" pathLength="100"/><text x="54" y="62">' + big + "</text></svg>";
const obTile = (cls, title, inner, delay) => '<div class="o2-tile ' + cls + ' a-up"' + d(delay) + "><b>" + title + "</b>" + inner + "</div>";
V.ob16 = () => obScreen(16, "green", h1("More than<br>recipes.", "xl") + '<div class="o2-bento">' +
  obTile("t-plan", "Planner", '<div class="days">' + ["19", "06", "13", "09", "04", "02", "11"].map((p, n) => "<span>" + "MTWTFSS"[n] + '<img class="a-pop" src="' + pic(p) + '" alt=""' + d(.9 + n * .1) + "></span>").join("") + "</div>", .35) +
  obTile("t-macros", "Macros", obRing(.72, "32g"), .5) + obTile("t-water", "Water", obRing(.8, "2.0L"), .6) +
  obTile("t-list", "Smart list", ["Lemons", "Spinach", "Polenta"].map((l, n) => '<p><i class="a-pop"' + d(1.5 + n * .3) + ">" + OBCHECK + "</i>" + l + "</p>").join(""), .7) +
  obTile("t-fast", "Fasting", obRing(.6, "14h"), .8) + "</div>");

/* 17 : le trait rouge qui monte et dessine un petit « l » */
V.ob17 = () => obScreen(17, "paper", h1("Help us make<br>it better?", "left") + sub("Anonymous usage stats. Never sold.") +
  '<svg class="o2-l" viewBox="0 0 390 250" aria-hidden="true"><path pathLength="100" d="M18 226C62 224 108 216 140 194C166 176 190 140 182 122C175 108 156 116 152 140C147 172 158 196 182 194C218 191 244 160 274 122C304 84 334 46 372 20"/></svg>',
  obDock("Allow usage analytics", { second: "No thanks" }));

const obNote = (title, text, delay) => '<div class="o2-note a-fall"' + d(delay) + "><i>" + obLogo("") + "</i><div><b>" + title + "</b><span>" + text + "</span></div></div>";
V.ob18 = () => obScreen(18, "green", h1("Never forget<br>the groceries.", "xl") + '<div class="o2-notes">' +
  obNote("Your grocery list is ready", "12 items for this week’s dinners.", .7) + obNote("Tonight: lemon chicken", "From your planner · 40 min.", 1.3) +
  '<p class="o2-sub a-up"' + d(1.8) + ">Your list and your plan, right on time.</p></div>", obDock("Turn on reminders", { second: "Not now" }));

V.ob19 = () => obScreen(19, "pink", '<div class="o2-making"><div class="o2-filling">' + obFilling() + "</div>" + h1("Creating your<br>cook profile") +
  ["Matching your diet", "Filtering what you avoid", "Picking your first recipes"].map((l, n) => '<p class="a-up"' + d(.4 + n * .5) + '><i class="a-pop"' + d(1.1 + n * .75) + ">" + OBCHECK + "</i>" + l + "</p>").join("") + "</div>");

V.ob20 = () => obScreen(20, "cream", h1("Everything’s<br>ready, " + esc(OBS().name || S.profile.name) + "!") + sub("Your first picks, chosen for you.") +
  '<div class="o2-picks">' + [["06", "Grilled salmon salsa"], ["13", "Lemon chicken"], ["09", "Sweet potato burrata"], ["04", "Meatball spinach soup"]].map((c, n) => sqCard(c[0], c[1], .5 + n * .12)).join("") + "</div>", obDock("Save my recipes"));

const obMail = () => OBS().email || "";
const obMailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
V.ob21 = () => obScreen(21, "paper", h1("Save your<br>recipes.", "left") + sub("No password. We email you a 6-digit code.") +
  '<button class="btn btn-secondary l block gbtn a-up"' + d(.35) + ' data-a="obgoogle"><span class="gmark"></span>Continue with Google</button><div class="divider">or</div>' +
  '<div class="field a-up"' + d(.45) + '><label for="ob-mail">Email</label><input id="ob-mail" class="input" type="email" autocomplete="email" value="' + esc(obMail()) + '" placeholder="you@example.com"></div>' +
  '<button class="o2-opt' + (OBS().news ? " on" : "") + '" data-a="obnews" aria-pressed="' + !!OBS().news + '"><i>' + OBCHECK + "</i>Send me the weekly recipe by email</button>" +
  '<p class="o2-legal">By continuing you accept the Terms and the Privacy Policy.</p>', obDock("Email me a code", { off: !obMailOk(obMail()) }));

V.ob22 = () => obScreen(22, "paper", h1("Enter your<br>code.", "left") + sub("We sent a 6-digit code to " + esc(obMail() || S.profile.email) + ".") +
  '<div class="otp a-up"' + d(.35) + ">" + "772941".split("").map(x => "<i>" + x + "</i>").join("") + "</div>" +
  '<p class="o2-legal">The code works for 10 minutes. Demo: it is already filled in.</p>', obDock("Continue"));

/* ---------- déroulement ---------- */
function finishOnb() { S.onboarded = true; save(); try { sessionStorage.setItem("olto-seen", "1"); } catch (e) {} go("home", {}, { reset: true }); }
function obGo(i) { go("ob" + i, {}, { kind: "ob-" + (OBTR[i] || "slide") }); }
function obNext() {
  const i = +cur().v.slice(2);
  if (i === 4) { if (!OBS().name) return toast("Type your first name"); S.profile.name = OBS().name.split(" ")[0]; }
  if (i === 6 && !OBS().goal) return toast("Pick your main goal");
  if (i === 7 && !OBS().nights) return toast("Pick one");
  if (i === 8) S.diet = (OBS().diets || []).filter(x => x !== "No specific diet");
  if (i === 21) { if (!obMailOk(obMail())) return toast("Check your email address"); S.profile.email = obMail(); }
  save();
  if (i + 1 >= OB.length) return finishOnb();
  obGo(i + 1);
}
ACT.obnext = () => obNext();
ACT.obalt = () => obGo(+cur().v.slice(2) + 1);
ACT.obskip = () => finishOnb();
ACT.obgoogle = () => { toast("Signed in with Google (demo)"); obGo(23); };
ACT.obnews = () => { OBS().news = !OBS().news; save(); refresh(); };
ACT.obpick = n => {
  const k = n.dataset.k, v = n.dataset.v, a = OBS();
  if (!n.dataset.m) a[k] = v;
  else {
    let list = a[k] || [];
    if (list.indexOf(v) >= 0) list = list.filter(x => x !== v);
    else list = v === "No specific diet" ? [v] : list.filter(x => x !== "No specific diet").concat(v);
    a[k] = list;
  }
  save(); refresh();
};
ACT.obpeople = n => { OBS().people = +n.dataset.n; save(); refresh(); };
IN["ob-name"] = t => { OBS().name = t.value.trim(); save(); refresh(); };
IN["ob-mail"] = t => { OBS().email = t.value.trim(); save(); refresh(); };
IN["ob-mins"] = t => { OBS().mins = +t.value; save(); refresh(); };
/* Passage automatique, minuteur et molettes */
Object.keys(OBAUTO).forEach(i => { HOOK["ob" + i] = () => { timers.push(setTimeout(() => { if (cur().v === "ob" + i) obNext(); }, OBAUTO[i])); }; });
HOOK.ob1 = el => {
  const b = $(".o2-count", el); let left = 30; b.textContent = left; b.classList.add("num");
  const tick = setInterval(() => { if (--left > 0) b.textContent = left; else { b.textContent = "Ready!"; b.classList.remove("num"); clearInterval(tick); } }, 50);
  timers.push(tick, setTimeout(() => { if (cur().v === "ob1") obNext(); }, OBAUTO[1]));
};
HOOK.ob5 = el => $$(".o2-wheel", el).forEach(w => {
  if (w.dataset.ready) return; w.dataset.ready = "1";
  const H = 52; w.scrollTop = +w.dataset.i * H;
  w.addEventListener("scroll", () => {
    const n = Math.round(w.scrollTop / H), k = +w.dataset.col, v = obDob().slice();
    Array.from(w.children).forEach((x, j) => { x.className = j === n ? "on" : Math.abs(j - n) === 1 ? "near" : ""; });
    v[k] = k === 0 ? n + 1 : k === 1 ? n : 1930 + n; OBS().dob = v; save();
  }, { passive: true });
});

/* ---------- Premium : les gabarits des maquettes (fiche verrouillée, popup par fonction, mur d'offre) ---------- */
const checks = list => "<ul>" + list.map(t => "<li>" + ico("check", "sm") + t + "</li>").join("") + "</ul>";
const unlockBox = () => '<div class="unl grainbg"><span class="big-l">' + ico("lock") + "</span><h3>Unlock this recipe</h3>" + checks(["All quantities and steps", "Step-by-step cooking mode", "5,000 recipes, planner and list"]) + '<button class="btn l block" data-a="wall">Try Premium for free</button></div>';
function lockedContent(r, tab, open) {
  if (tab === "ing") {
    const ctl = open.slice(0, open.indexOf('<div class="ing">'));
    return ctl + '<div class="lockl">' + ingList(r).map(g => '<div><i class="lk0">' + ico("lock", "sm") + "</i><span>" + esc(g.name) + "</span><u></u></div>").join("") + "</div>" + unlockBox();
  }
  if (tab === "mth") return '<div class="cookc"><i>' + ico("hat") + '</i><div><b>Cooking mode</b><span>One step per screen, screen stays on.</span></div><button class="btn btn-primary s" data-a="cook" data-id="' + r.id + '">Start</button></div><div class="stp faded"><h4>Step 1.</h4><p>' + esc(r.steps[0]) + "</p></div>" + unlockBox();
}
const nutBox = id => '<div class="unl grainbg"><span class="big-l">' + ico(PREM.nut[0]) + "</span><h3>" + PREM.nut[1] + "</h3>" + checks(PREM.nut[2]) + '<button class="btn l block" data-a="wall" data-why="nut" data-id="' + id + '">Try Premium for free</button></div>';
const promoCard = () => '<div class="promo grainbg"><h3>Cook with everything</h3>' + checks(["5,000 recipes", "Planner and Smart list", "Save and organise your favourites"]) + '<div class="ph3">' + [8, 6, 9].map(i => photo(RECIPES[i])).join("") + '</div><button class="btn block" data-a="wall">Try Premium for free</button></div>';
const lovedCards = () => '<div class="sh">Loved by home cooks</div><div class="hscroll quotes">' + [["Dinner is decided before I get home. The list does the rest.", "Camille"], ["The swaps saved me so many trips to the shop.", "Noah"]].map(q => '<div><span class="rt">' + stars(5) + "</span><p>" + q[0] + "</p><b>" + q[1] + "</b></div>").join("") + "</div>";

const PREM = {
  cook: ["timer", "Cook hands-free", ["Cooking mode with timers", "Ingredients at a glance", "Screen stays awake"]],
  ai: ["spark", "Adapt any recipe with AI", ["Unlimited AI adaptations", "Save your own version", "Works on all 5,000 recipes"]],
  plan: ["cal", "Plan your week", ["Drag recipes into the week", "Auto shopping list", "Send the week to your Smart list"]],
  nut: ["hat", "Get the full nutrition", ["Macros, vitamins and minerals", "Values update with every swap", "Unlimited recipe access"]],
  save: ["heart", "Save your favourites", ["Keep every recipe you love", "Organise them in collections", "Find them again in seconds"]],
  swap: ["swap", "Swap any ingredient", ["Substitutes that fit the dish", "The quantities stay right", "Save your own version"]]
};
V["s:prem"] = p => {
  const x = PREM[p.why], r = RID[p.id];
  return '<div class="scrim"><div class="mqm grainbg"><button class="x" data-a="back" aria-label="Close">' + ico("x", "sm") + '</button><span class="big-i">' + ico(x[0]) + "</span><h3>" + x[1] + (r ? "<em>" + esc(r.name) + "</em>" : "") + "</h3>" + checks(x[2]) + '<button class="btn black l block" data-a="wall" data-why="' + p.why + '" data-id="' + p.id + '">' + ico("lock", "sm") + "Try Premium</button></div></div>";
};
ACT.wall = n => {
  const p = { why: n.dataset.why || "", id: n.dataset.id };
  if (cur().v === "s:prem") stack.pop();
  go("wall", p, { fade: true });
};
ACT.toplan = n => { const id = +n.dataset.id; if (S.premium) { UI.padd = null; return go("s:plan-add", { id }); } lapsedPlan() ? go("wall-back", {}, { fade: true }) : go("s:prem", { id, why: "plan" }); };
function buyDemo() {
  const p = cur().p || {}; S.premium = S.hadPremium = true; save();
  if (p.why === "cook") go("cook", { id: +p.id, step: 0 }, { replace: true }); else back();
  toast("Premium trial on (demo)");
}
function pickPlan(n) {
  const all = $$(".pl", n.parentElement); all.forEach(x => { x.classList.toggle("on", x === n); const r = $(".radio", x); if (r) r.classList.toggle("on", x === n); });
  const year = all.indexOf(n) === 1, cta = $(".mqw .btn.black"), fine = $(".mqw .fine");
  if (cur().v === "wall-back") return;
  if (cta) cta.lastChild.textContent = year ? "Start my 7-day free trial" : "Unlock everything";
  if (fine) fine.textContent = year ? "Then €49.99 a year. Cancel anytime before day 7 and you pay nothing." : "Charged today. Cancel anytime in the app.";
}
RULES.wall = [[".pl", null, pickPlan], [".btn", null, buyDemo], [".skip", null, "<"], [".circ", null, "<"]];
/* mur de fin d'onboarding : mêmes formules, mais on finit toujours sur la Home */
RULES.ob23 = [[".pl", null, pickPlan], [".btn", null, () => { S.premium = S.hadPremium = true; toast("Premium trial on (demo)"); finishOnb(); }], [".skip", null, () => { S.premium = false; finishOnb(); }], [".circ", null, () => { S.premium = false; finishOnb(); }]];

/* ---------- Planner : réservé à Premium ---------- */
const upcoming = () => Object.keys(S.plan).filter(k => k >= dkey(today())).sort().reduce((a, k) => a.concat(asMeals(S.plan[k]).map(m => ({ d: k, s: m.s, r: RID[m.id] }))), []);
/* Abonnement terminé alors qu'un plan existe : on invite à reprendre pour le réutiliser. */
const lapsedPlan = () => !!S.hadPremium && upcoming().length > 0;
ACT.planprem = () => go(lapsedPlan() ? "wall-back" : "wall", { why: "plan" }, { fade: true });
const paidPlanner = V.planner;
V.planner = p => {
  if (S.premium) return paidPlanner(p);
  const back = lapsedPlan();
  const kept = back ? '<p class="t-small">' + upcoming().length + ' meals are still saved.</p><div class="kept">' + upcoming().slice(0, 4).map(m => '<div class="row" data-a="planprem">' + photo(m.r) + '<div class="body"><b>' + esc(m.r.name) + '</b><span class="val">' + DOWL[dow(pdate(m.d))] + " · " + m.s + "</span></div>" + ico("lock", "sm") + "</div>").join("") + "</div>" : "";
  const box = '<div class="unl grainbg"><span class="big-l">' + ico(back ? "lock" : "cal") + "</span><h3>" + (back ? "Your plan is waiting" : "Plan your week with Premium") + "</h3>" + checks(back ? ["Restart your subscription to use your plan again", "Nothing was deleted"] : ["Recipes on the days you cook", "The shopping list builds itself", "Send the week to your Smart list"]) + '<button class="btn l block" data-a="' + (back ? "wallback" : "wall") + '">' + (back ? "Get Premium again" : "Try Premium for free") + "</button></div>";
  return shell(topbar("Planner") + box + kept, "Planner");
};
ACT.wallback = () => go("wall-back", {}, { fade: true });
RULES["wall-back"] = RULES.wall;

/* ---------- démarrage ---------- */
window.__go = (v, p) => go(v, p || {});
["01","02","03","04","05","06","07","08","09","10","11","12","13","14","15","16","17","18","19","20"].forEach(n => { const i = new Image(); i.src = "photos/p" + n + ".webp"; });
addEventListener("load", () => { if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {}); });
(function () {
  let seen = false; try { seen = sessionStorage.getItem("olto-seen") === "1"; } catch (e) {}
  const first = S.onboarded && seen ? "home" : "open"; stack = [{ v: first, p: {} }]; history.replaceState({}, ""); history.pushState({}, ""); render();
})();
