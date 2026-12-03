// SAA-C03 Study Map: a static, data-driven study site.
// All content lives in /data/*.json, so you can add lessons, videos or routes without touching this file.
{
const D = { S: "Secure", R: "Resilient", P: "High-performing", C: "Cost-optimized" };
const DC = Object.fromEntries(["S", "R", "P", "C"].map(k => [k, `--c:var(--${k});--cm:var(--${k}m)`]));
const TABS = [["start", "Start here"], ["practice", "Practice"], ["stations", "Stations"], ["routes", "Industry routes"], ["versus", "Versus"], ["papers", "Whitepapers"]];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const app = document.getElementById("app");
const tabs = document.getElementById("tabs");
let S = [], V = [], R = [], P = [], G = [], Q = [], PLAN = null, by = {};
let got = {};
try { got = JSON.parse(localStorage.getItem("saa-got") || "{}"); } catch (e) {}
const save = () => { try { localStorage.setItem("saa-got", JSON.stringify(got)); } catch (e) {} };
let filter = "all", query = "";
let qFilter = "all", qLen = 10, qset = [], qans = {};
let hist = [], seen = [];
try { hist = JSON.parse(localStorage.getItem("saa-practice") || "[]"); } catch (e) {}
try { seen = JSON.parse(localStorage.getItem("saa-seen") || "[]"); } catch (e) {}
const saveHist = () => { try { localStorage.setItem("saa-practice", JSON.stringify(hist.slice(-40))); } catch (e) {} };
const saveSeen = () => { try { localStorage.setItem("saa-seen", JSON.stringify(seen)); } catch (e) {} };

/* Service briefings: on by default. A question that names STS and IAM is
   useless to someone who does not yet know what they are, so each question
   says what its services do before you answer, and links to the lesson and to
   AWS for the detail. Only the neutral "what it is" line shows up front; the
   "pick it when" decision rule stays in the lesson, because for a lot of these
   questions that rule IS the answer. */
let brief = true;
try { brief = localStorage.getItem("saa-brief") !== "0"; } catch (e) {}
const saveBrief = () => { try { localStorage.setItem("saa-brief", brief ? "1" : "0"); } catch (e) {} };

/* ---- colour theme ----
   Light, dark or follow-the-OS, chosen here rather than inherited from the
   system. Default is light. index.html applies the stored choice before first
   paint; this only keeps the buttons and storage in step with it. */
const THEMES = ["light", "dark", "auto"];
let theme = "light";
try { theme = localStorage.getItem("saa-theme") || "light"; } catch (e) {}
if (!THEMES.includes(theme)) theme = "light";
function applyTheme(t) {
  theme = THEMES.includes(t) ? t : "light";
  if (theme === "auto") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", theme);
  try { localStorage.setItem("saa-theme", theme); } catch (e) {}
  document.querySelectorAll("#themepick button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.t === theme)));
}
const themepick = document.getElementById("themepick");
if (themepick) themepick.addEventListener("click", e => {
  const b = e.target.closest("button[data-t]");
  if (b) applyTheme(b.dataset.t);
});
applyTheme(theme);

const bar = (label, pct, c, right) => `<div class="bar" style="${c}"><div class="lab"><span>${esc(label)}</span><span>${esc(right)}</span></div><div class="tr"><div class="fl" style="width:${Math.max(0, Math.min(100, pct))}%"></div></div></div>`;
const gotBox = id => `<label class="got"><input type="checkbox" data-got="${esc(id)}" ${got[id] ? "checked" : ""}> Got it: I can draw it and explain why</label>`;
const ext = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(text)}</a>`;

function viewStart() {
  const d = G[G.length - 1];
  const pct = d ? Math.round(d.correct / d.total * 100) : 0;
  const prog = Object.keys(D).map(k => { const all = S.filter(s => s.domain === k), n = all.filter(s => got[s.id]).length; return bar(D[k] + " stations", n / all.length * 100, DC[k], `${n} / ${all.length}`); }).join("");
  const hist = G.map(g => `<tr><td>${esc(g.date)}</td><td>${esc(g.source)}</td><td>${esc(Math.round(g.correct / g.total * 100))}%</td><td>${esc(g.note)}</td></tr>`).join("");
  return `<section class="band">
  <h2>Where you stand</h2>
  <p class="lead">Latest diagnostic: ${esc(d?.source)}, ${esc(d?.date)}. ${esc(d?.note)}</p>
  <div class="score"><div><div class="big">${pct}%</div><div class="prog">${esc(d?.correct)} of ${esc(d?.total)} correct · target 72%+ on TD, 80%+ before exam day</div></div>
  <div class="bars">${Object.keys(D).map(k => bar(D[k], d?.domains[k] || 0, DC[k], Math.round(d?.domains[k] || 0) + "%")).join("")}</div></div>
  ${planBlock()}
  <h2 style="margin-top:34px">Your progress</h2><div class="bars">${prog}</div>
  <h2 style="margin-top:34px">Score history</h2>
  <p class="lead">Add each practice test to <code>data/diagnostics.json</code> and redeploy. This table becomes your record.</p>
  <div class="scroll"><table class="stack"><thead><tr><th>Date</th><th>Source</th><th>Score</th><th>Note</th></tr></thead><tbody>${hist}</tbody></table></div>
  </section>`;
}

function planBlock() {
  if (!PLAN) return "";
  const days = Math.round((new Date(PLAN.examDate + "T00:00:00Z") - new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z")) / 86400000);
  const when = days > 1 ? `${days} days to go` : days === 1 ? "Tomorrow" : days === 0 ? "Today" : "Exam date has passed";
  const weeks = PLAN.weeks.map(w => `<div class="week"><h3>${esc(w.label)}</h3><p class="wfocus">${esc(w.focus)}</p>
    <p class="clue">${esc(w.why)}</p><ul>${w.do.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("");
  return `<div class="countdown"><div><span class="cdays">${esc(when)}</span>
      <span class="prog">Exam ${esc(PLAN.examDate)} · ${esc(PLAN.passMark)}</span></div>
    <a class="btn" href="#practice">Go to practice</a></div>
    <div class="weeks">${weeks}</div>
    <p class="links" style="margin-top:14px">${PLAN.official.map(o => ext(o.url, o.title)).join("")}</p>`;
}

function card(s) {
  return `<article class="card" id="c-${esc(s.id)}" style="${DC[s.domain]}" data-d="${esc(s.domain)}">
  <div class="top"><h3><a href="#lesson-${esc(s.id)}">${esc(s.name)}</a></h3><span class="tag ${esc(s.domain)}">${esc(D[s.domain])}</span></div>
  <p>${esc(s.what)}</p><p><span class="k">Pick it when:</span> ${esc(s.pickWhen)}</p>
  <div class="links"><a href="#lesson-${esc(s.id)}">Open lesson →</a>${s.links.faq ? ext(s.links.faq, "Official FAQ") : ""}</div>
  ${gotBox(s.id)}</article>`;
}

function viewStations() {
  const chips = [["all", "All"], ...Object.entries(D)].map(([k, v]) => `<button class="chip ${k}" data-f="${k}" aria-pressed="${filter === k}" style="${k === "all" ? "" : DC[k]}">${k === "all" ? "" : '<i class="dot"></i>'}${v}</button>`).join("");
  return `<section class="band"><h2>Station index</h2>
  <p class="lead">${S.length} services the exam leans on. Tap one to open its lesson.</p>
  <div class="filters">${chips}<input type="search" id="q" value="${esc(query)}" placeholder="Search a service or keyword" aria-label="Search services"></div>
  <div class="grid" id="cards">${S.map(card).join("")}</div></section>`;
}
function applyFilter() {
  const t = query.trim().toLowerCase();
  for (const c of document.querySelectorAll("#cards .card")) {
    const s = by[c.id.slice(2)];
    const hay = [s.name, s.what, s.pickWhen, s.confusedWith, s.scenario.prompt].join(" ").toLowerCase();
    c.hidden = !((filter === "all" || s.domain === filter) && (!t || hay.includes(t)));
  }
}

function line(r) {
  return `<div class="route"><h3>${esc(r.name)}</h3><p class="need"><b>Constraints:</b> ${esc(r.constraints)}</p>
  <div class="track"><div class="line">${r.stops.map(st => { const s = by[st.id]; return `<a class="st" href="#lesson-${esc(st.id)}" style="${DC[s.domain]}"><span class="o"></span><span class="n">${esc(s.name)}</span><span class="r">${esc(st.role)}</span></a>`; }).join("")}</div></div>
  <p class="more-hint">Scroll sideways for the rest of the route \u2192</p>
  <p class="angle"><b>Exam angle:</b> ${esc(r.examAngle)}</p></div>`;
}
const viewRoutes = () => `<section class="band"><h2>Industry routes</h2><p class="lead">This is the crosswalk. Each industry's constraints decide which stations the route stops at. Tap a station to open its lesson.</p>${R.map(line).join("")}</section>`;

const vsCard = v => `<div class="card" style="${DC[by[v.a.id].domain]}"><div class="vs">
  <div class="side" style="${DC[by[v.a.id].domain]}"><h3><a href="#lesson-${esc(v.a.id)}">${esc(v.a.name)}</a></h3><p>${esc(v.a.text)}</p></div><div class="mid">vs</div>
  <div class="side" style="${DC[by[v.b.id].domain]}"><h3><a href="#lesson-${esc(v.b.id)}">${esc(v.b.name)}</a></h3><p>${esc(v.b.text)}</p></div></div>
  <p class="clue"><b>Trigger words:</b> ${esc(v.triggers)}</p></div>`;
const viewVersus = () => `<section class="band"><h2>Versus: where the exam tries to trip you</h2><p class="lead">Most wrong answers on SAA are a real service that's almost right. Learn these pairs by the trigger words in the question.</p><div class="grid wide">${V.map(vsCard).join("")}</div></section>`;

const viewPapers = () => `<section class="band"><h2>Whitepapers and deep dives</h2><p class="lead">Read the section for whichever domain you're working on that week, not the whole thing.</p>
  <div class="papers">${P.map(p => `<div class="paper"><span class="tag ${esc(p.domain)}" style="${DC[p.domain]}">${esc(D[p.domain])}</span>${ext(p.url, p.title)}<span class="clue">${esc(p.why)}</span></div>`).join("")}</div></section>`;

const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function newSet() {
  const pool = Q.filter(q => qFilter === "all" || q.domain === qFilter);
  const n = qLen === "all" ? pool.length : Math.min(qLen, pool.length);
  // Unseen questions first, then the rest, so repeated sets work through the bank
  // instead of serving the same handful back. Option order is shuffled too, so you
  // learn the answer rather than its position.
  const fresh = shuffle(pool.filter(q => !seen.includes(q.id)));
  const old = shuffle(pool.filter(q => seen.includes(q.id)));
  qset = [...fresh, ...old].slice(0, n).map(q => ({ q, order: shuffle(q.options.map((_, i) => i)) }));
  qans = {};
}

const isRight = q => {
  const a = qans[q.id];
  if (!a) return false;
  const want = new Set(q.options.map((o, i) => o.correct ? i : -1).filter(i => i >= 0));
  return a.picked.length === want.size && a.picked.every(i => want.has(i));
};

function recordSet() {
  const done = qset.filter(x => qans[x.q.id]?.checked);
  if (done.length !== qset.length || !qset.length) return;
  const correct = done.filter(x => isRight(x.q)).length;
  const last = hist[hist.length - 1];
  const stamp = qset.map(x => x.q.id).join(",");
  if (last && last.stamp === stamp && last.correct === correct) return;
  hist.push({ date: new Date().toISOString().slice(0, 10), scope: qFilter, total: qset.length, correct, stamp });
  saveHist();
}

function svcBrief(q) {
  const list = q.services.map(id => by[id]).filter(Boolean);
  if (!list.length) return "";
  const names = list.map(s => s.name).join(" · ");
  const body = list.map(s => {
    const l = s.links || {};
    const links = [`<a href="#lesson-${esc(s.id)}">Full lesson &rarr;</a>`];
    if (l.service) links.push(ext(l.service, "AWS product page"));
    if (l.faq) links.push(ext(l.faq, "FAQ"));
    return `<div class="svc">
      <div class="svctop"><b>${esc(s.name)}</b></div>
      <p>${esc(s.what)}</p>
      <p class="links">${links.join("")}</p>
    </div>`;
  }).join("");
  return `<details class="brief"${brief ? " open" : ""}>
    <summary>What these services are: <span class="k">${esc(names)}</span></summary>
    ${body}
  </details>`;
}

function qCard(item, n) {
  const { q, order } = item;
  const a = qans[q.id], checked = !!a?.checked;
  const need = q.options.filter(o => o.correct).length;
  const kind = q.type === "multi" ? "checkbox" : "radio";
  const opts = order.map(i => {
    const o = q.options[i], picked = a?.picked.includes(i);
    const state = checked ? (o.correct ? " right" : (picked ? " wrong" : "")) : "";
    const mine = checked && picked ? `<span class="mine">your answer</span>` : "";
    return `<label class="opt${state}">
      <input type="${kind}" name="q-${esc(q.id)}" data-pick="${esc(q.id)}" value="${i}" ${picked ? "checked" : ""} ${checked ? "disabled" : ""}>
      <span class="otext">${esc(o.text)}${mine}</span>
      ${checked ? `<span class="why">${o.correct ? "✓ " : "✗ "}${esc(o.why)}</span>` : ""}
    </label>`;
  }).join("");
  const verdict = checked ? `<p class="verdict ${isRight(q) ? "ok" : "no"}">${isRight(q) ? "Correct" : "Not quite"}</p>` : "";
  return `<article class="qcard ${esc(q.domain)}" style="${DC[q.domain]}" id="q-${esc(q.id)}">
    <div class="qhead"><span class="qnum">${n}</span><span class="tag ${esc(q.domain)}">${esc(D[q.domain])}</span>
      <span class="clue">Task ${esc(q.task)}${q.type === "multi" ? ` · choose ${need}` : ""}</span>${verdict}</div>
    <p class="stem">${esc(q.stem)}</p>
    ${svcBrief(q)}
    <div class="opts">${opts}</div>
    ${checked
      ? `<p class="takeaway"><span class="k">Remember:</span> ${esc(q.takeaway)}</p>
         <p class="links">${q.services.filter(id => by[id]).map(id => `<a href="#lesson-${esc(id)}">${esc(by[id].name)} lesson →</a>`).join("")}</p>`
      : `<div class="row"><button class="btn" data-check="${esc(q.id)}">Check answer</button></div>`}
  </article>`;
}

const seenInScope = () => Q.filter(q => (qFilter === "all" || q.domain === qFilter) && seen.includes(q.id)).length;

function viewPractice() {
  if (!qset.length) newSet();
  const done = qset.filter(x => qans[x.q.id]?.checked);
  const correct = done.filter(x => isRight(x.q)).length;
  const pct = done.length ? Math.round(correct / done.length * 100) : 0;
  const chips = [["all", "All domains"], ...Object.entries(D)].map(([k, v]) =>
    `<button class="chip ${k === "all" ? "" : k}" data-qf="${k}" aria-pressed="${qFilter === k}" style="${k === "all" ? "" : DC[k]}">${k === "all" ? "" : '<i class="dot"></i>'}${v}</button>`).join("");
  const lens = [10, 20, 65, "all"].map(n =>
    `<button class="chip" data-qlen="${n}" aria-pressed="${qLen === n}">${n === "all" ? `Every question (${Q.length})` : n === 65 ? "65 · full exam length" : n + " questions"}</button>`).join("");
  const recent = hist.slice(-6).reverse().map(h =>
    `<tr><td>${esc(h.date)}</td><td>${esc(h.scope === "all" ? "All domains" : D[h.scope])}</td><td>${esc(h.correct)} / ${esc(h.total)}</td><td>${Math.round(h.correct / h.total * 100)}%</td></tr>`).join("");
  return `<section class="band">
  <h2>Practice</h2>
  <p class="lead">${Q.length} scenario questions, weighted like the real exam. Every option is explained, right or wrong, because knowing why the other three fail is what the exam actually tests. The real thing is 65 questions in 130 minutes, and 720 of 1000 passes.</p>
  <div class="filters">${chips}</div>
  <div class="filters">${lens}<button class="btn ghost" data-newset>New set</button></div>
  <div class="filters"><button class="chip" data-brief aria-pressed="${brief}">Explain the services in each question</button></div>
  <div class="tallyrow">
    <div class="tally"><b>${done.length} of ${qset.length} answered</b>${done.length ? ` · ${correct} correct · <b>${pct}%</b>` : ""}</div>
    <span class="prog">${seenInScope()} of ${Q.filter(q => qFilter === "all" || q.domain === qFilter).length} seen in this scope${seenInScope() ? ` · <a href="#practice" data-reseen>start them over</a>` : ""}</span>
  </div>
  <div class="qlist">${qset.map((x, i) => qCard(x, i + 1)).join("")}</div>
  ${recent ? `<h2 style="margin-top:34px">Your practice history</h2><div class="scroll"><table><thead><tr><th>Date</th><th>Scope</th><th>Score</th><th>%</th></tr></thead><tbody>${recent}</tbody></table></div>` : ""}
  </section>`;
}

function viewLesson(id) {
  const s = by[id];
  if (!s) return `<section class="band"><h2>Lesson not found</h2><p><a href="#stations">Back to stations</a></p></section>`;
  const i = S.indexOf(s), prev = S[i - 1], next = S[i + 1];
  const yt = "https://www.youtube.com/results?search_query=" + encodeURIComponent(s.youtubeSearch);
  const vids = s.videos.length
    ? `<div class="vids">${s.videos.map(v => `<iframe class="vid" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}" title="${esc(v.title)}" loading="lazy" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>`).join("")}</div>`
    : `<p class="empty">No video picked yet. Search below, and when one clicks for you, add its YouTube ID to <code>data/services.json</code>.</p>`;
  const pairs = V.filter(v => v.a.id === id || v.b.id === id);
  const onRoutes = R.filter(r => r.stops.some(st => st.id === id));
  const c = DC[s.domain];
  return `<section class="band">
  <a class="crumb" href="#stations">← All stations</a>
  <div class="lhead"><h2>${esc(s.name)}</h2><span class="tag ${esc(s.domain)}" style="${c}">${esc(D[s.domain])}</span></div>
  <p class="lead">${esc(s.what)}</p>

  <div class="phase"><div class="ph">1</div><div><h3>Hear it</h3>${vids}
    <div class="row"><a class="btn ghost" href="${esc(yt)}" target="_blank" rel="noopener">Find videos on YouTube</a>${s.links.faq ? `<a class="btn ghost" href="${esc(s.links.faq)}" target="_blank" rel="noopener">Official FAQ</a>` : ""}<a class="btn ghost" href="${esc(s.links.service)}" target="_blank" rel="noopener">Service page</a></div>
    ${s.links.extra.length ? `<p class="links" style="margin-top:12px">${s.links.extra.map(x => ext(x.url, x.title)).join("")}</p>` : ""}</div></div>

  <div class="phase"><div class="ph">2</div><div><h3>See it</h3>
    <p><span class="k">Pick it when:</span> ${esc(s.pickWhen)}</p><p><span class="k">Don't confuse with:</span> ${esc(s.confusedWith)}</p>
    <div class="scen" style="${c};margin-top:12px"><span class="k">Scenario:</span> ${esc(s.scenario.prompt)}<br><span class="clue">Sketch your design as boxes and arrows first, then reveal the answer.</span></div>
    <div class="row"><button class="btn" data-reveal>Reveal the answer</button></div>
    <p class="answer scen" style="${c}" hidden><span class="k">Answer:</span> ${esc(s.scenario.answer)}</p></div></div>

  <div class="phase"><div class="ph">3</div><div><h3>Do it</h3><p>${esc(s.lab)}</p>
    <p class="clue">Tear down anything that costs money when you're done, and have a budget alert set (see the Budgets lesson).</p></div></div>

  <div class="phase"><div class="ph">4</div><div><h3>Lock it in</h3>
    ${pairs.length ? `<div class="grid wide">${pairs.map(vsCard).join("")}</div>` : `<p class="empty">No versus pair for this one. Explain in one sentence why you'd pick it over its closest alternative.</p>`}
    ${onRoutes.length ? `<p style="margin-top:14px"><span class="k">Rides on:</span> ${onRoutes.map(r => `<a href="#routes">${esc(r.name)}</a> (${esc(r.stops.find(st => st.id === id).role)})`).join(", ")}</p>` : ""}
    ${gotBox(s.id)}</div></div>

  <div class="pager">${prev ? `<a class="btn ghost" href="#lesson-${esc(prev.id)}">← ${esc(prev.name)}</a>` : "<span></span>"}${next ? `<a class="btn ghost" href="#lesson-${esc(next.id)}">${esc(next.name)} →</a>` : ""}</div>
  </section>`;
}

const fade = t => t.classList.toggle("more", t.scrollWidth - t.clientWidth - t.scrollLeft > 8);
addEventListener("resize", () => document.querySelectorAll(".track").forEach(fade), { passive: true });

function render() {
  const h = location.hash.slice(1) || "start";
  const isLesson = h.startsWith("lesson-");
  const tab = isLesson ? "stations" : (TABS.some(t => t[0] === h) ? h : "start");
  tabs.innerHTML = TABS.map(([k, v]) => `<button role="tab" data-v="${k}" aria-selected="${k === tab}">${v}</button>`).join("");
  app.innerHTML = isLesson ? viewLesson(h.slice(7)) : { start: viewStart, practice: viewPractice, stations: viewStations, routes: viewRoutes, versus: viewVersus, papers: viewPapers }[tab]();
  if (tab === "stations" && !isLesson) applyFilter();
  for (const t of document.querySelectorAll(".track")) { t.addEventListener("scroll", () => fade(t), { passive: true }); fade(t); }
  document.title = isLesson && by[h.slice(7)] ? by[h.slice(7)].name + " · SAA-C03 Study Map" : "SAA-C03 Study Map";
  if (!isLesson && location.hash.slice(1) === "practice") return;
  scrollTo(0, 0);
}

tabs.addEventListener("click", e => { const b = e.target.closest("button"); if (b) location.hash = b.dataset.v; });
app.addEventListener("click", e => {
  const f = e.target.closest("[data-f]");
  if (f) { filter = f.dataset.f; document.querySelectorAll("[data-f]").forEach(x => x.setAttribute("aria-pressed", x === f)); applyFilter(); }
  const qf = e.target.closest("[data-qf]");
  if (qf) { qFilter = qf.dataset.qf; newSet(); render(); return; }
  const ql = e.target.closest("[data-qlen]");
  if (ql) { qLen = ql.dataset.qlen === "all" ? "all" : +ql.dataset.qlen; newSet(); render(); return; }
  if (e.target.closest("[data-newset]")) { newSet(); render(); return; }
  if (e.target.closest("[data-brief]")) { brief = !brief; saveBrief(); render(); return; }
  const rs = e.target.closest("[data-reseen]");
  if (rs) {
    e.preventDefault();
    seen = seen.filter(id => { const q = Q.find(x => x.id === id); return q && qFilter !== "all" && q.domain !== qFilter; });
    saveSeen(); newSet(); render(); return;
  }
  const ck = e.target.closest("[data-check]");
  if (ck) {
    const id = ck.dataset.check;
    if (!qans[id]?.picked.length) { ck.textContent = "Pick an answer first"; return; }
    qans[id].checked = true;
    if (!seen.includes(id)) { seen.push(id); saveSeen(); }
    recordSet();
    const y = scrollY; render(); scrollTo(0, y);
    document.getElementById("q-" + id)?.scrollIntoView({ block: "nearest" });
    return;
  }
  const r = e.target.closest("[data-reveal]");
  if (r) { const a = r.closest("div").parentElement.querySelector(".answer"); a.hidden = !a.hidden; r.textContent = a.hidden ? "Reveal the answer" : "Hide the answer"; }
});
app.addEventListener("input", e => { if (e.target.id === "q") { query = e.target.value; applyFilter(); } });
app.addEventListener("change", e => {
  const id = e.target.dataset.got;
  if (id) { got[id] = e.target.checked; save(); }
  const qid = e.target.dataset.pick;
  if (qid) {
    const q = Q.find(x => x.id === qid), v = +e.target.value;
    qans[qid] = qans[qid] || { picked: [], checked: false };
    if (q.type === "multi") {
      const p = new Set(qans[qid].picked);
      e.target.checked ? p.add(v) : p.delete(v);
      qans[qid].picked = [...p];
    } else qans[qid].picked = [v];
  }
});
window.addEventListener("hashchange", render);

Promise.all(["services", "versus", "routes", "papers", "diagnostics", "questions", "plan"].map(n => fetch(`data/${n}.json`).then(r => { if (!r.ok) throw new Error(n + ".json: HTTP " + r.status); return r.json(); })))
  .then(([s, v, r, p, g, q, pl]) => { S = s; V = v; R = r; P = p; G = g; Q = q; PLAN = pl; by = Object.fromEntries(S.map(x => [x.id, x])); render(); })
  .catch(err => { app.innerHTML = `<section class="band"><h2>Couldn't load the study data</h2><p class="lead">${esc(err.message)}. If you opened index.html straight from disk, run <code>npx serve site</code> instead.</p></section>`; });
}
