/* Olto : maquette cliquable. Aucune donnée réelle, aucun compte, aucun appel réseau. */
(function () {
  var NAV = ["home", "recipes", "planner", "list"];
  var view = document.getElementById("view"), toastEl = document.getElementById("toast");
  var stack = [], cur = null, timers = [];

  function toast(t) { toastEl.textContent = t; toastEl.className = "on"; clearTimeout(toast.t); toast.t = setTimeout(function () { toastEl.className = ""; }, 1900); }
  function render(key) {
    timers.forEach(clearTimeout); timers = [];
    var el = document.createElement("div"); el.className = "frame gf scr";
    el.innerHTML = '<div class="sb"></div>' + SCREENS[key];
    view.replaceChildren(el); cur = key;
    if (key === "ai-load") timers.push(setTimeout(function () { stack[stack.length - 1] = "ai-done"; render("ai-done"); }, 2400));
    if (key === "gen-wait") timers.push(setTimeout(function () { go("planner", { reset: true }); toast("Your week is ready"); }, 2600));
    if (key === "recipe") el.querySelectorAll(".ing b").forEach(function (b) { b.dataset.base = b.textContent; });
  }
  function go(key, o) {
    o = o || {};
    if (!SCREENS[key]) return toast("Pas encore dans la maquette");
    if (o.reset) stack = [key]; else stack.push(key);
    render(key);
  }
  function back() { if (stack.length > 1) { stack.pop(); render(stack[stack.length - 1]); } }
  /* Retour du téléphone : revient en arrière dans la maquette, sans jamais quitter l'app par accident. */
  addEventListener("popstate", function () { history.pushState({}, ""); back(); });
  function run(a, n) {
    if (typeof a === "function") return a(n);
    var c = a.charAt(0), k = a.slice(1);
    if (a === "<") return back();
    if (c === "~") { stack.pop(); return go(k); }
    if (c === "!") return go(k, { reset: true });
    if (c === "^") { var i = stack.lastIndexOf(k); if (i < 0) return go(k, { reset: true }); stack.length = i + 1; return render(k); }
    go(a);
  }
  var T = function (msg, a) { return function (n) { toast(msg); run(a, n); }; };
  var seg = function (n) { Array.prototype.forEach.call(n.parentElement.children, function (x) { x.classList.remove("on"); }); n.classList.add("on"); };
  var tog = function (n) { n.classList.toggle("on"); };
  var soon = function () { toast("Pas encore dans la maquette"); };

  function drink(n) {
    var card = n.closest(".drk-card"), p = n.dataset.add.split(":"), t = (+card.dataset.ml || 0) + +p[1];
    card.dataset.ml = t;
    var i = document.createElement("i"); i.style.cssText = "height:" + (p[1] / 20) + "%;background:" + p[0]; card.querySelector(".dg-liq").appendChild(i);
    card.querySelector(".dg-total").textContent = (t / 1000).toFixed(2).replace(/0$/, "").replace(/\.$/, "") + " L";
    card.querySelector(".dg-left").textContent = t >= 2000 ? "Goal reached" : (2000 - t) + " ml to go";
  }
  function step(n) {
    var s = n.parentElement, b = s.querySelector("b"), v = Math.max(1, Math.min(12, (+b.textContent) + (n.textContent.trim() === "+" ? 1 : -1)));
    b.textContent = v;
    document.querySelectorAll(".ing b").forEach(function (q) {
      var base = q.dataset.base || q.textContent, m = base.match(/^([\d.]+)(.*)$/); if (!m) return;
      var x = Math.round(+m[1] * v / 4 * 10) / 10; q.textContent = String(x).replace(/\.0$/, "") + m[2];
    });
  }
  function check(n) {
    var row = n.closest(".row.sr"), on = row.classList.toggle("done"); row.querySelector(".check").classList.toggle("on", on);
    var all = view.querySelectorAll(".row.sr"), d = view.querySelectorAll(".row.sr.done").length;
    var q = view.querySelector(".quota b"); if (q) q.textContent = d + " of " + all.length;
    var bar = view.querySelector(".quota .bar i"); if (bar) bar.style.width = Math.round(d / all.length * 100) + "%";
    view.querySelectorAll(".aisle").forEach(function (a) { var r = a.querySelectorAll(".row.sr"), x = a.querySelectorAll(".row.sr.done"); var s = a.querySelector("h4 small"); if (s) s.textContent = x.length + "/" + r.length; });
    if (d === all.length) timers.push(setTimeout(function () { go("list-done"); }, 500));
  }
  function tabs(n) { var i = Array.prototype.indexOf.call(n.parentElement.children, n); var k = ["recipe", "r-instr", "r-nutri"][i]; if (k && k !== cur) { stack[stack.length - 1] = k; render(k); } }
  function collRow(n) { if (n.closest(".cpick") && n.querySelector(".check")) n.querySelector(".check").classList.toggle("on"); else toast("Pas encore dans la maquette"); }
  function meRow(n) {
    var t = n.textContent.trim(), m = { "Plan and billing": "plan", "Edit profile": "profile", "Food preferences": "diet", "Units and language": "units", "Notifications": "notifs", "Export my data": "export", "Help and contact": "help", "Sign out": "signout", "Delete my account": "del1" };
    for (var k in m) if (t.indexOf(k) === 0) return go(m[k]);
    soon();
  }
  var recipeRules = [
    [".mtabs span", null, tabs], [".mhr .circ.l", null, "<"], [".mhr .circ.r", null, "share"], [".bplay", null, "video"],
    [".btn", "Save", "collections"], [".btn", "Add to plan", "plan-add"], [".btn", "Adapt with AI", "ai"], [".btn", "Smart list", "r-list"],
    [".btn", "Start", "cook-intro"], [".btn", "See all", "reviews"], [".sw", null, "swap"], [".stars-big", null, "rate"], [".ta", null, "note"],
    [".stepper i", null, step], [".useg span", null, seg]
  ];
  var RULES = {
    open: [[".btn", null, function () { try { sessionStorage.setItem("olto-seen", "1"); } catch (e) {} go("home", { reset: true }); }]],
    home: [[".btn", "Start cooking", "cook-intro"], ["a", "Open Planner", "planner"], ["a", "See plan", "planner"], ["a", "Details", "drinks"], ["a", "See all", "category"],
      [".dg-add.more", null, "drink-add"], [".dg-add", null, drink], [".tn", null, "recipe"]],
    drinks: [[".btn", "Add a drink", "drink-add"]],
    search: [[".rl.live .row", null, "recipe"], [".rl .row", null, "results"], ["a", "See all", "results"], ["a", "Clear", T("Recent searches cleared", function () {})]],
    filters: [[".btn", "Show", "~results"], [".btn", "Reset", function () { view.querySelectorAll(".mfr.on").forEach(function (x) { x.classList.remove("on"); }); }], [".mfr", null, tog], [".popl span", null, seg]],
    "saved-empty": [[".btn", "Explore", "!recipes"]],
    collections: [[".row", null, collRow], [".btn", "Done", T("Saved", "<")]],
    recipe: recipeRules, "r-instr": recipeRules, "r-nutri": recipeRules,
    "plan-add": [[".days span", null, seg], [".meals span", null, seg]],
    ai: [[".btn", "Adapt this", "~ai-load"]],
    "ai-load": [[".btn", "Cancel", "<"]],
    "ai-done": [[".btn", "Save my version", T("Saved as your version", "<")], [".btn", "Try another", "~ai"]],
    rate: [[".btn", "Not now", "<"]],
    video: [[".btn", "See instructions", "~r-instr"], [".circ", null, "<"]],
    reviews: [[".circ", null, "<"]],
    "cook-intro": [[".btn", "Next step", "cook"], [".circ", null, "<"]],
    cook: [[".btn", "Next step", "cook-timers"], [".btn", "Start 10", "cook-timers"], [".btn", "Ingredients", "cook-ing"], [".btn", "All steps", "cook-steps"], [".circ", null, "cook-quit"]],
    "cook-timers": [[".btn", "Next step", "cook-done"], [".btn", "Ingredients", "cook-ing"], [".btn", "All steps", "cook-steps"], [".circ", null, "cook-quit"]],
    "cook-quit": [[".btn", "Keep cooking", "<"], [".btn", "Leave", "!home"]],
    "cook-done": [[".btn", "Add a photo", soon], [".btn", "Post my review", T("Review posted", "!home")], [".btn", "Not now", "!home"]],
    planner: [[".genpill", null, "gen1"], ['.circ[aria-label="Day menu"],.dmore', null, "pl-day"], ['.circ[aria-label="Week menu"]', null, "pl-week"],
      [".btn", "Send to Smart list", T("Sent to your Smart list", "list")], [".mo", null, "pl-move"], [".pm.empty", null, "pl-pick"], [".pm", null, "recipe"],
      [".days.wk span", null, seg], ['.circ[aria-label$=" week"]', null, function () { toast("Only this week in the mockup"); }]],
    "pl-day": [[".row", "Generate", "~gen-wait"], [".row", "Create", "~list"]],
    "pl-week": [[".row", "Generate", "~gen-wait"], [".row", "Create", "~list"]],
    gen1: [[".btn", "Next", "gen2"], ["[aria-label=Close]", null, "!planner"], [".meals span,.days span,.chip", null, tog]],
    gen2: [[".btn", "Next", "gen3"], ["[aria-label=Close]", null, "!planner"], [".meals span,.days span,.chip", null, tog]],
    gen3: [[".btn", "Next", "gen4"], ["[aria-label=Close]", null, "!planner"], [".meals span,.days span,.chip", null, tog]],
    gen4: [[".btn", "Generate my plan", "gen-wait"], [".btn", "Edit", "gen1"], ["[aria-label=Close]", null, "!planner"]],
    list: [[".addbar", null, "list-add"], ['.circ[aria-label=Share]', null, "list-share"], [".swp", null, "list-swap"], [".row.sr", null, check]],
    "list-done": [[".btn", "Clear", T("List cleared", "!list")], [".btn", "Keep", "<"]],
    me: [[".row", null, meRow]],
    profile: [[".btn", "Save", T("Profile saved", "<")]], diet: [[".btn", "Save", T("Preferences saved", "<")]],
    units: [["button", "Metric", seg], ["button", "US", seg]], notifs: [["button[aria-label]", null, tog]],
    help: [[".btn", "Send", "help-sent"]], "help-sent": [[".btn", "Back to Me", "!me"]],
    del1: [[".btn", "Continue", "del2"], [".btn", "Keep my", "!me"]], del2: [[".btn", "Email me", "del3"], [".btn", "Cancel", "!me"]],
    del3: [[".btn", "Delete", T("Demo: nothing was deleted", "!me")], [".btn", "Keep my", "!me"]],
    export: [[".btn", "Request", "export-done"]], "export-done": [[".btn", "Back to Me", "!me"]],
    plan: [[".row", "Change plan", "change-plan"], [".row", "Receipts", "receipts"], [".lnk-btn", null, "cancel1"]],
    "change-plan": [[".btn", "Switch", T("Plan changed (demo)", "<")]],
    cancel1: [[".btn", "Continue", "cancel2"], [".btn", "Keep my plan", "^plan"]],
    cancel2: [[".btn", "Pause", T("Paused for a month (demo)", "^plan")], [".btn", "No thanks", "cancel3"]],
    cancel3: [[".btn", "Cancel my plan", "cancelled"], [".btn", "Keep my plan", "^plan"]],
    cancelled: [[".btn", "Back to the app", "!home"], [".btn", "I changed", "reactivate"]],
    reactivate: [[".btn", "Reactivate", T("Plan reactivated (demo)", "^plan")]]
  };
  var GLOBAL = [
    ["[aria-label=Close]", null, "<"], ["[aria-label=Back]", null, "<"], [".topbar .circ:not([aria-label])", null, "<"],
    ["[aria-label=Saved]", null, "saved"], ["[aria-label=Filters]", null, "filters"],
    [".circ.ghost.tr", null, function (n) { toast(n.classList.toggle("on") ? "Saved" : "Removed from saved"); }],
    [".nav-i", null, function (n) { var i = Array.prototype.indexOf.call(n.parentElement.querySelectorAll(".nav-i"), n); go(NAV[i], { reset: true }); }],
    ["article.rc", null, "recipe"], [".cat", null, "category"], [".search", null, function () { if (cur !== "search") go("search"); }],
    [".chip", null, seg], [".tools .av", null, "me"]
  ];
  var SHEET_TOAST = { "plan-add": "Added to Wednesday dinner", "r-list": "Added to your Smart list", swap: "Ingredient swapped", "drink-add": "Drink added", note: "Note saved", rate: "Thanks for your rating",
    share: "Link copied", "list-add": "Added to your list", "list-swap": "Ingredient swapped", "list-share": "Link copied", "pl-pick": "Added to your Planner", "pl-share": "Link copied", "pl-move": "Done", signout: "Demo: you stay signed in" };

  function match(n, r) { return n.matches(r[0]) && (!r[1] || n.textContent.trim().indexOf(r[1]) === 0); }
  view.addEventListener("click", function (e) {
    var t = e.target, sheet = view.querySelector(".scrim");
    if (sheet && !t.closest(".sheet") && cur !== "ai-load") { return back(); }
    for (var n = t; n && n !== view; n = n.parentElement) {
      var lists = [RULES[cur] || [], GLOBAL];
      for (var j = 0; j < 2; j++) for (var i = 0; i < lists[j].length; i++) if (match(n, lists[j][i])) { e.preventDefault(); return run(lists[j][i][2], n); }
    }
    var b = t.closest(".btn,.row");
    if (sheet && b) { if (SHEET_TOAST[cur] && b.classList.contains("btn-primary")) toast(SHEET_TOAST[cur]); return back(); }
    if (t.closest("button,.btn,.row,a,.circ")) soon();
  });

  window.__go = function (k) { stack.push(k); render(k); };
  addEventListener("load", function () { if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(function () {}); });
  var seen = false; try { seen = sessionStorage.getItem("olto-seen") === "1"; } catch (e) {}
  var first = seen ? "home" : "open"; stack = [first]; history.replaceState({}, ""); history.pushState({}, ""); render(first);
})();
