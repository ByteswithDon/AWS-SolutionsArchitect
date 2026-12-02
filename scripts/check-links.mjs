// Checks every outbound URL in the study data still resolves. Needs network, so it is
// deliberately NOT part of the build: run it by hand with `node scripts/check-links.mjs`.
import { readFileSync } from "node:fs";
const load = n => JSON.parse(readFileSync(new URL(`../site/data/${n}.json`, import.meta.url), "utf8"));
const urls = new Map();
const add = (url, where) => { if (url) (urls.get(url) ?? urls.set(url, []).get(url)).push(where); };
for (const s of load("services")) {
  add(s.links?.service, `${s.id} (service)`);
  add(s.links?.faq, `${s.id} (faq)`);
  for (const e of s.links?.extra ?? []) add(e.url, `${s.id} → ${e.title}`);
}
for (const p of load("papers")) add(p.url, `paper "${p.title}"`);
for (const o of load("plan").official ?? []) add(o.url, `plan → ${o.title}`);

const check = async url => {
  for (const method of ["HEAD", "GET"]) {
    try {
      const r = await fetch(url, { method, redirect: "follow", signal: AbortSignal.timeout(25000) });
      if (r.ok) return 200;
      if (method === "GET") return r.status;
    } catch (e) { if (method === "GET") return `error: ${e.message}`; }
  }
};
const entries = [...urls];
const bad = [];
for (let i = 0; i < entries.length; i += 8) {
  const batch = entries.slice(i, i + 8);
  const got = await Promise.all(batch.map(([u]) => check(u)));
  got.forEach((status, n) => { if (status !== 200) bad.push([status, batch[n][0], batch[n][1]]); });
  process.stdout.write(`\rchecked ${Math.min(i + 8, entries.length)} / ${entries.length}`);
}
process.stdout.write("\n");
if (bad.length) {
  console.error(`${bad.length} broken link(s):`);
  for (const [status, url, where] of bad) console.error(`- ${status}  ${url}\n    used by: ${where.join(", ")}`);
  process.exit(1);
}
console.log(`OK: all ${entries.length} links resolve.`);
