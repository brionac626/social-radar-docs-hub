import { test, mock } from "node:test";
import assert from "node:assert/strict";
import child from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

test("Seed twice, accept one milestone and preserve snapshot on GitHub failure", async (t) => {
  const cwd = process.cwd(),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), "radar-"));
  const repos = {},
    snap = "data/progress.json";
  fs.cpSync("data", path.join(tmp, "data"), { recursive: true });
  process.chdir(tmp);
  t.after(() => {
    process.chdir(cwd);
    mock.restoreAll();
    syncBuiltinESMExports();
    fs.rmSync(tmp, { recursive: true });
  });
  let fail = false;
  mock.method(child, "execFileSync", (program, a) => {
    assert.equal(program, "gh");
    if (fail) throw Error("403");
    const value = (k) => a[a.indexOf(k) + 1];
    const [, , name, route] = a[1].split("?")[0].split("/");
    const repo = a[0] === "issue" ? value("-R").split("/")[1] : name;
    const store = (repos[repo] ??= { issues: [], milestones: [], labels: [] });
    if (a[0] === "issue") {
      const milestone = store.milestones.find(
        (m) => m.title === value("--milestone"),
      );
      assert(milestone);
      store.issues.push({ title: value("--title"), milestone, labels: [] });
      return "url";
    }
    if (a.includes("--jq")) return "public";
    if (a[1].includes("per_page=")) return JSON.stringify(store[route]);
    const entry = { number: store[route].length + 1, state: "open" };
    a.forEach((v, i) => {
      if (v === "-f") {
        const [k, x] = a[i + 1].split("=");
        entry[k] = x;
      }
    });
    store[route].push(entry);
    return JSON.stringify(entry);
  });
  syncBuiltinESMExports();
  process.argv.push("--seed");
  try {
    await import("./github.mjs?seed1");
    await import("./github.mjs?seed2");
  } finally {
    process.argv.pop();
  }
  const all = Object.values(repos);
  assert.equal(all.length, 3);
  assert.equal(all.flatMap((s) => s.issues).length, 36);
  assert.equal(all.flatMap((s) => s.milestones).length, 18);
  all[0].milestones[0].state = "closed";
  for (const issue of all[0].issues.slice(0, 2))
    Object.assign(issue, {
      state: "closed",
      state_reason: "completed",
      labels: [{ name: "accepted" }],
    });
  await import("./github.mjs?sync");
  const previous = fs.readFileSync(snap, "utf8");
  assert(JSON.parse(previous).items["HUB-01"].tasks.every((t) => t.done));
  fail = true;
  await assert.rejects(import("./github.mjs?fail"), /403/);
  assert.equal(previous, fs.readFileSync(snap, "utf8"));
});
