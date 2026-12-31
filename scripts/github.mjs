import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, renameSync } from "node:fs";
const read = (file) => JSON.parse(readFileSync("data/" + file + ".json"));
const roadmap = read("roadmap"),
  owner = "brionac626";
const gh = (...args) =>
  execFileSync("gh", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  }).trim();
const api = (path, body) =>
  JSON.parse(
    gh(
      "api",
      path,
      ...(body
        ? [
            "-X",
            "POST",
            ...Object.entries(body).flatMap(([k, v]) => [
              typeof v === "number" ? "-F" : "-f",
              k + "=" + v,
            ]),
          ]
        : []),
    ),
  );
function list(path) {
  const rows = [];
  for (let page = 1; ; page++) {
    const batch = api(path + "&page=" + page);
    rows.push(...batch);
    if (batch.length < 100) return rows;
  }
}
const labels =
  "feature bug docs refactor test chore P0 P1 P2 blocked in-progress review accepted v0.1 v0.2 v0.3 collector api ai database ui analytics cross-repo external-dependency".split(
    " ",
  );
const seed = process.argv.includes("--seed");
const state = { at: null, items: {} };
for (const repo of new Set(roadmap.map((r) => r.repo))) {
  if (seed && process.env.RADAR_SEED_REPO && repo !== process.env.RADAR_SEED_REPO) continue;
  const slug = owner + "/" + repo,
    base = "repos/" + slug;
  if (seed) {
    if (gh("api", base, "--jq", ".visibility") !== "public")
      throw Error("Public repository required");
    const existing = list(base + "/labels?per_page=100");
    for (const name of labels)
      if (!existing.some((l) => l.name === name))
        api(base + "/labels", {
          name,
          color: name === "blocked" ? "ce4141" : "197b7e",
        });
  }
  const milestones = list(base + "/milestones?state=all&per_page=100");
  const issues = list(base + "/issues?state=all&per_page=100").filter(
    (i) => !i.pull_request,
  );
  for (const m of roadmap.filter((r) => r.repo === repo)) {
    const title = m.id + " " + m.title;
    const dep = "前置工作 " + (m.dependencies.join(", ") || "無");
    let ms = milestones.find((x) => x.title === title);
    if (!ms && seed)
      ms = api(base + "/milestones", { title, description: dep });
    if (!ms) throw Error("Missing " + title);
    const tasks = [];
    for (const [index, t] of m.tasks.entries()) {
      const prefix = "[" + m.id + "." + (index + 1) + "]";
      let issue = issues.find((i) => i.title.startsWith(prefix));
      if (!issue && seed) {
        gh(
          "issue",
          "create",
          "-R",
          slug,
          "--title",
          prefix + " " + t.title,
          "--body",
          dep + "\n\n- [ ] " + t.accept + "\n- [ ] 附測試證據並標記 accepted",
          "--milestone",
          title,
          "--label",
          [
            t.version,
            m.id.startsWith("HUB") ? "docs" : "feature",
            t.version === "v0.3" ? "P1" : "P0",
          ].join(","),
        );
        continue;
      }
      if (!issue || issue.milestone?.number !== ms.number) throw Error(prefix);
      const tags = issue.labels.map((l) => l.name);
      tasks.push({
        url: issue.html_url,
        done:
          issue.state === "closed" &&
          issue.state_reason === "completed" &&
          tags.includes("accepted"),
        tags,
      });
    }
    state.items[m.id] = {
      url: ms.html_url,
      closed: ms.state === "closed",
      tasks,
    };
  }
}
if (!seed) {
  state.at = new Date().toISOString();
  writeFileSync("data/progress.tmp", JSON.stringify(state, null, 2));
  renameSync("data/progress.tmp", "data/progress.json");
}
