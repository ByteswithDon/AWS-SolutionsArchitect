// Fails the build if the study data is broken, so a typo never reaches the live site.
import { readFileSync } from "node:fs";
const load = n => JSON.parse(readFileSync(new URL(`../site/data/${n}.json`, import.meta.url), "utf8"));
const errors = [];
const DOMAINS = ["S", "R", "P", "C"];
const services = load("services"), versus = load("versus"), routes = load("routes"), papers = load("papers"), diags = load("diagnostics");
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
if (errors.length) { console.error("Validation failed:\n- " + errors.join("\n- ")); process.exit(1); }
console.log(`OK: ${services.length} lessons, ${versus.length} versus pairs, ${routes.length} routes, ${papers.length} papers, ${diags.length} diagnostics`);
