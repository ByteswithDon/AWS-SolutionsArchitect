// Fails the build if the study data is broken, so a typo never reaches the live site.
import { readFileSync } from "node:fs";
const load = n => JSON.parse(readFileSync(new URL(`../site/data/${n}.json`, import.meta.url), "utf8"));
const errors = [];
const DOMAINS = ["S", "R", "P", "C"];
const services = load("services"), versus = load("versus"), routes = load("routes"), papers = load("papers"), diags = load("diagnostics");
const questions = load("questions"), plan = load("plan");
const ids = new Set();
for (const s of services) {
  if (ids.has(s.id)) errors.push(`duplicate service id: ${s.id}`);
  ids.add(s.id);
  for (const f of ["name", "what", "pickWhen", "confusedWith", "lab", "youtubeSearch"]) if (!s[f]) errors.push(`${s.id}: missing ${f}`);
  if (!DOMAINS.includes(s.domain)) errors.push(`${s.id}: bad domain ${s.domain}`);
  if (!s.scenario?.prompt || !s.scenario?.answer) errors.push(`${s.id}: scenario needs prompt and answer`);
  for (const v of s.videos || []) if (!/^[\w-]{11}$/.test(v.id)) errors.push(`${s.id}: "${v.id}" is not a YouTube video ID (11 characters after watch?v=)`);
}
for (const v of versus) for (const side of [v.a, v.b]) if (!ids.has(side.id)) errors.push(`versus "${side.name}": unknown id ${side.id}`);
for (const r of routes) for (const st of r.stops) if (!ids.has(st.id)) errors.push(`route "${r.name}": unknown stop ${st.id}`);
for (const p of papers) { if (!DOMAINS.includes(p.domain)) errors.push(`paper "${p.title}": bad domain`); if (!/^https:\/\//.test(p.url)) errors.push(`paper "${p.title}": url must be https`); }
for (const d of diags) if (!(d.total > 0 && d.correct <= d.total)) errors.push(`diagnostic ${d.date}: check correct/total`);
// Practice questions: a wrong answer key is worse than no question at all.
const qids = new Set();
for (const q of questions) {
  const at = `question ${q.id}`;
  if (qids.has(q.id)) errors.push(`duplicate question id: ${q.id}`);
  qids.add(q.id);
  if (!DOMAINS.includes(q.domain)) errors.push(`${at}: bad domain ${q.domain}`);
  if (!["one", "multi"].includes(q.type)) errors.push(`${at}: type must be "one" or "multi"`);
  for (const f of ["stem", "takeaway", "task"]) if (!q[f]) errors.push(`${at}: missing ${f}`);
  const opts = q.options || [];
  const right = opts.filter(o => o.correct).length;
  if (q.type === "one" && opts.length !== 4) errors.push(`${at}: multiple choice needs exactly 4 options, has ${opts.length}`);
  if (q.type === "multi" && opts.length < 5) errors.push(`${at}: multiple response needs at least 5 options, has ${opts.length}`);
  if (q.type === "one" && right !== 1) errors.push(`${at}: multiple choice needs exactly 1 correct option, has ${right}`);
  if (q.type === "multi" && right < 2) errors.push(`${at}: multiple response needs at least 2 correct options, has ${right}`);
  for (const o of opts) { if (!o.text) errors.push(`${at}: an option has no text`); if (!o.why) errors.push(`${at}: option "${(o.text || "").slice(0, 40)}" has no explanation`); }
  for (const id of q.services || []) if (!ids.has(id)) errors.push(`${at}: unknown service id ${id}`);
}
// Keep the bank roughly on the real exam's weighting, so practice scores mean something.
const WEIGHT = { S: 30, R: 26, P: 24, C: 20 };
for (const k of DOMAINS) {
  const share = questions.filter(q => q.domain === k).length / questions.length * 100;
  if (Math.abs(share - WEIGHT[k]) > 6) errors.push(`question bank: domain ${k} is ${share.toFixed(0)}% of questions but ${WEIGHT[k]}% of the exam`);
}

if (!/^\d{4}-\d{2}-\d{2}$/.test(plan.examDate || "")) errors.push("plan: examDate must be YYYY-MM-DD");
if (!(plan.weeks || []).length) errors.push("plan: needs at least one week");

if (errors.length) { console.error("Validation failed:\n- " + errors.join("\n- ")); process.exit(1); }
const share = k => Math.round(questions.filter(q => q.domain === k).length / questions.length * 100);
console.log(`OK: ${services.length} lessons, ${questions.length} practice questions (S${share("S")}/R${share("R")}/P${share("P")}/C${share("C")}), ${versus.length} versus pairs, ${routes.length} routes, ${papers.length} papers, ${diags.length} diagnostics`);
