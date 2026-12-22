// Builds the site as plain static files in out/ for GitHub Pages.
//   node scripts/export-static.mjs [/base-path]
// The base path defaults to the GitHub repository name, which is where Pages
// serves a project site. Pass "" for a custom domain.
// The server-only parts (middleware, API routes) are set aside during the
// build; orders and forms on the static site are previews only.
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const repoPath = () => {
  try {
    const url = execSync("git remote get-url origin", { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    return `/${url.replace(/\.git$/, "").split(/[/:]/).pop()}`;
  } catch {
    return "";
  }
};
// The public address, for link previews: the owner's GitHub Pages site unless
// NEXT_PUBLIC_SITE_URL says otherwise.
const pagesUrl = () => {
  try {
    const url = execSync("git remote get-url origin", { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    return `https://${url.split(/[/:]/).at(-2).toLowerCase()}.github.io`;
  } catch {
    return "";
  }
};
const basePath = process.argv[2] ?? repoPath();
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (pagesUrl() && pagesUrl() + basePath);
const brand = fs.readFileSync(path.join(root, "lib/config.ts"), "utf8").match(/name: "([^"]*)"/)?.[1] ?? "";
const stash = path.join(root, ".export-stash");
// .next is set aside too: the export would otherwise overwrite the normal build.
const aside = ["middleware.ts", "app/api", ".next"];

fs.rmSync(stash, { recursive: true, force: true });
fs.mkdirSync(stash);
const moved = [];
try {
  for (const p of aside) {
    const from = path.join(root, p);
    if (!fs.existsSync(from)) continue;
    const to = path.join(stash, p.replaceAll("/", "__"));
    fs.renameSync(from, to);
    moved.push([from, to]);
  }
  execSync("npx next build", {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, STATIC_EXPORT: "1", NEXT_PUBLIC_STATIC_EXPORT: "1", NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_SITE_URL: siteUrl, NEXT_DIST_DIR: "out" },
  });
} finally {
  fs.rmSync(path.join(root, ".next"), { recursive: true, force: true });
  for (const [from, to] of moved) fs.renameSync(to, from);
  fs.rmSync(stash, { recursive: true, force: true });
}

const out = path.join(root, "out");
// GitHub Pages must not run Jekyll, or it drops the _next folder.
fs.writeFileSync(path.join(out, ".nojekyll"), "");
// The bare address picks a language the way the middleware does on a server.
const redirect = `<!doctype html><html><head><meta charset="utf-8"><title>${brand}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>
  var saved = (document.cookie.match(/(?:^|; )lang=(sq|en)/) || [])[1];
  var nav = (navigator.language || "").toLowerCase();
  var lang = saved || (nav.indexOf("sq") === 0 ? "sq" : "en");
  location.replace("${basePath}/" + lang + "/" + location.hash);
</script>
<noscript><meta http-equiv="refresh" content="0; url=${basePath}/en/"></noscript>
</head><body style="background:#050505"></body></html>`;
fs.writeFileSync(path.join(out, "index.html"), redirect);
fs.writeFileSync(path.join(out, "404.html"), redirect);
console.log(`Static site written to ${out} (base path ${basePath || "/"})`);
