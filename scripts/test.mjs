import parser from "@apidevtools/swagger-parser";
import { readFileSync, existsSync, globSync } from "node:fs";
import { load } from "cheerio";
import assert from "node:assert/strict";
const api = await parser.validate("specs/api.yaml");
const ops = Object.values(api.paths).flatMap(Object.values);
assert.equal(new Set(ops.map((op) => op.operationId)).size, 26);
for (const op of ops)
  assert.ok(op.responses[200].content["application/json"].example);
assert.equal(
  readFileSync("dist/api.yaml", "utf8"),
  readFileSync("specs/api.yaml", "utf8"),
);
const rows = JSON.parse(readFileSync("data/roadmap.json"));
const seen = new Set();
for (const row of rows) {
  assert(row.dependencies.every((d) => seen.has(d)));
  assert(row.tasks.every((t) => t.accept && t.title && t.version));
  seen.add(row.id);
}
assert.equal(seen.size, 18);
for (const file of globSync("dist/**/*.html")) {
  const $ = load(readFileSync(file, "utf8"));
  for (const link of $("a[href],iframe[src]").toArray()) {
    const href = link.attribs.href || link.attribs.src;
    if (href?.startsWith("/")) {
      const path = new URL(href, "https://local").pathname;
      assert(
        existsSync("dist" + path + (path.endsWith("/") ? "index.html" : "")),
        href,
      );
    }
  }
}
console.log("26 operations, 18 milestones, local links OK");
