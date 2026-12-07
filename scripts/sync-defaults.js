// Rebuilds src/data/defaultPortfolio.json (what visitors see before the API answers) from
// server/db/seedContent.json, the single source of this site's content.
//
//   npm run sync-defaults
//
// Run it after editing seedContent.json. Content edited later in the admin panel lives in the
// database only; the built-in copy is just the first paint.
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const SRC = path.join(root, "server", "db", "seedContent.json");
const OUT = path.join(root, "src", "data", "defaultPortfolio.json");

const content = JSON.parse(fs.readFileSync(SRC, "utf8"));

// The API groups projects by category ({ Research: [...], ... }); mirror that shape
const projects = {};
for (const project of [...content.projects].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))) {
  const { category, ...rest } = project;
  (projects[category] = projects[category] || []).push({ category, ...rest });
}

const defaults = { ...content, projects };
fs.writeFileSync(OUT, JSON.stringify(defaults, null, 2) + "\n");
console.log(
  "Updated",
  path.relative(root, OUT),
  Object.fromEntries(Object.entries(projects).map(([k, v]) => [k, v.length]))
);
