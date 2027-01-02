// Runs on Vercel for each production project:  node build.mjs website | crm
// Puts the two public values of the production database into the pages and writes the site with its security headers.
//   AMANAR_SUPABASE_URL              https://<project>.supabase.co
//   AMANAR_SUPABASE_PUBLISHABLE_KEY  sb_publishable_...   (made to be seen in a browser; a secret key is refused)
// Without them a preview is built that says it is not connected and sends nothing. A production release is refused.
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const here = path.dirname(fileURLToPath(import.meta.url)), part = process.argv[2], env = process.env, out = path.join(here, ".vercel/output"), at = f => path.join(out, "static", f);
const stop = m => { console.error("STOPPED: " + m); process.exit(1); };
const url = (env.AMANAR_SUPABASE_URL || "").trim().replace(/\/$/, ""), key = (env.AMANAR_SUPABASE_PUBLISHABLE_KEY || "").trim(), rehearsal = env.AMANAR_REHEARSAL === "1" && !env.VERCEL, on = !!(url && key);
if (!["website", "crm"].includes(part)) stop("say which part: website or crm");
if (!url !== !key) stop("only one of the two values of the production database is filled in");
if (!on && env.VERCEL_ENV === "production") stop("the production database is not connected yet; only a preview can be built");
if (on) {
  if (!(rehearsal ? /^http:\/\/127\.0\.0\.1:\d+$/ : /^https:\/\/[a-z]{20}\.supabase\.co$/).test(url)) stop("AMANAR_SUPABASE_URL is not a Supabase project address");
  if (/dvspyilfdradsbbkomrr|hrjjducnpjzsjdnzunsc/.test(url)) stop("this is the development or the old database");
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key) || key === "sb_publishable_blRyZBVTErNmQraJwmsLGA_YBFjyR3S") stop("AMANAR_SUPABASE_PUBLISHABLE_KEY must be the publishable key of the production project");
}
const edit = (f, a, b) => { const t = fs.readFileSync(at(f), "utf8"); if (t.split(a).length !== 2) stop(`${f}: place for the setting not found`); fs.writeFileSync(at(f), t.replace(a, () => b)); };
const { hosts, headers } = JSON.parse(fs.readFileSync(path.join(here, "settings.json"), "utf8"));
fs.rmSync(out, { recursive: true, force: true }); fs.cpSync(path.join(here, "src"), path.join(out, "static"), { recursive: true });
if (part === "crm") edit("assets/js/config.js", '{ url: "", key: "" }', JSON.stringify({ url, key }));
else if (on) {
  edit("assets/js/main.js", "/*SERVICES*/", hosts.map(h => `${JSON.stringify(h)}: ${JSON.stringify({ url: url + "/functions/v1/website-order", key })}`).join(",\n    "));
  // On a preview address the form is a demonstration (orders leave only from the official addresses), so its notice stays.
  if (env.VERCEL_ENV !== "preview") for (const f of ["index.html", "fr.html"]) { const t = fs.readFileSync(at(f), "utf8"), n = t.replace(/<p class="proto">[^<]*<\/p>/, '<p class="proto" hidden></p>'); if (n === t) stop(f + ": trial notice not found"); fs.writeFileSync(at(f), n); }
}
headers["Content-Security-Policy"] = headers["Content-Security-Policy"].replace("__SUPABASE__", on ? url : "").replace("connect-src ;", "connect-src 'none';").replace(/ ;/g, ";");
const routes = [{ src: "/(.*)", headers, continue: true }]; const noindex = { "X-Robots-Tag": "noindex" };
if (part === "website") routes.push(on ? { src: "/(.*)", missing: [{ type: "host", value: hosts[0] }], headers: noindex, continue: true } : { src: "/(.*)", headers: noindex, continue: true });
routes.push({ handle: "filesystem" }); if (part === "website") routes.push({ src: "/(.*)", dest: "/404.html", status: 404 });
fs.writeFileSync(path.join(out, "config.json"), JSON.stringify({ version: 3, routes }, null, 2));
console.log(`${part}: ${on ? "connected to " + url : "PREVIEW, not connected to a database"}`);
