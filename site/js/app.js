// SAA-C03 Study Map: a static, data-driven study site.
// All content lives in /data/*.json, so you can add lessons, videos or routes without touching this file.
{
const D = { S: "Secure", R: "Resilient", P: "High-performing", C: "Cost-optimized" };
const DC = Object.fromEntries(["S", "R", "P", "C"].map(k => [k, `--c:var(--${k});--cm:var(--${k}m)`]));
const TABS = [["start", "Start here"], ["stations", "Stations"], ["routes", "Industry routes"], ["versus", "Versus"], ["papers", "Whitepapers"]];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const app = document.getElementById("app");
const tabs = document.getElementById("tabs");
let S = [], V = [], R = [], P = [], G = [], by = {};
let got = {};
try { got = JSON.parse(localStorage.getItem("saa-got") || "{}"); } catch (e) {}
const save = () => { try { localStorage.setItem("saa-got", JSON.stringify(got)); } catch (e) {} };
let filter = "all", query = "";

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
  <div class="callout"><h3>Your next move</h3><p>Start with the Secure and Resilient stations. They make up 56% of the exam and they're your lowest scores. Open each station's lesson and work through all four phases before ticking "Got it".</p></div>
  <h2 style="margin-top:34px">Your progress</h2><div class="bars">${prog}</div>
  <h2 style="margin-top:34px">Score history</h2>
  <p class="lead">Add each practice test to <code>data/diagnostics.json</code> and redeploy. This table becomes your record.</p>
  <div class="scroll"><table class="stack"><thead><tr><th>Date</th><th>Source</th><th>Score</th><th>Note</th></tr></thead><tbody>${hist}</tbody></table></div>
  </section>`;
}

function card(s) {
  return `<article class="card" id="c-${esc(s.id)}" style="${DC[s.domain]}" data-d="${esc(s.domain)}">
  <div class="top"><h3><a href="#lesson-${esc(s.id)}">${esc(s.name)}</a></h3><span class="tag ${esc(s.domain)}">${esc(D[s.domain])}</span></div>
  <p>${esc(s.what)}</p><p><span class="k">Pick it when:</span> ${esc(s.pickWhen)}</p>
  <div class="links"><a href="#lesson-${esc(s.id)}">Open lesson →</a>${s.links.faq ? ext(s.links.faq, "Official FAQ") : ""}</div>
  ${gotBox(s.id)}</article>`;
}

function viewStations() {
  const chips = [["all", "All"], ...Object.entries(D)].map(([k, v]) => `<button class="chip ${k}" data-f="${k}" aria-pressed="${filter === k}" style="${k === "all" ? "" : DC[k]}">${v}</button>`).join("");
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
  app.innerHTML = isLesson ? viewLesson(h.slice(7)) : { start: viewStart, stations: viewStations, routes: viewRoutes, versus: viewVersus, papers: viewPapers }[tab]();
  if (tab === "stations" && !isLesson) applyFilter();
  for (const t of document.querySelectorAll(".track")) { t.addEventListener("scroll", () => fade(t), { passive: true }); fade(t); }
  document.title = isLesson && by[h.slice(7)] ? by[h.slice(7)].name + " · SAA-C03 Study Map" : "SAA-C03 Study Map";
  scrollTo(0, 0);
}

tabs.addEventListener("click", e => { const b = e.target.closest("button"); if (b) location.hash = b.dataset.v; });
app.addEventListener("click", e => {
  const f = e.target.closest("[data-f]");
  if (f) { filter = f.dataset.f; document.querySelectorAll("[data-f]").forEach(x => x.setAttribute("aria-pressed", x === f)); applyFilter(); }
  const r = e.target.closest("[data-reveal]");
  if (r) { const a = r.closest("div").parentElement.querySelector(".answer"); a.hidden = !a.hidden; r.textContent = a.hidden ? "Reveal the answer" : "Hide the answer"; }
});
app.addEventListener("input", e => { if (e.target.id === "q") { query = e.target.value; applyFilter(); } });
app.addEventListener("change", e => { const id = e.target.dataset.got; if (id) { got[id] = e.target.checked; save(); } });
window.addEventListener("hashchange", render);

Promise.all(["services", "versus", "routes", "papers", "diagnostics"].map(n => fetch(`data/${n}.json`).then(r => { if (!r.ok) throw new Error(n + ".json: HTTP " + r.status); return r.json(); })))
  .then(([s, v, r, p, g]) => { S = s; V = v; R = r; P = p; G = g; by = Object.fromEntries(S.map(x => [x.id, x])); render(); })
  .catch(err => { app.innerHTML = `<section class="band"><h2>Couldn't load the study data</h2><p class="lead">${esc(err.message)}. If you opened index.html straight from disk, run <code>npx serve site</code> instead.</p></section>`; });
}
