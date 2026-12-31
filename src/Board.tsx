import releases from "../data/releases.json";
import { useState, useEffect } from "react";
import rows from "../data/roadmap.json";
import progress from "../data/progress.json";
import "./board.css";

type Remote = {
  url: string;
  closed: boolean;
  tasks: { url: string; done: boolean; tags: string[] }[];
};
const remote = progress.items as Record<string, Remote>;
const repos = [...new Set(rows.map((r) => r.repo))];
const done = (id: string) =>
  remote[id]?.closed && remote[id].tasks.every((t) => t.done);
const items = rows.map((r) => {
  const tasks = r.tasks.map((t, i) => ({ ...t, ...remote[r.id]?.tasks[i] }));
  const tags = tasks.flatMap((t) => t.tags ?? []);
  const status = done(r.id)
    ? "已驗收"
    : tags.includes("blocked")
      ? "受阻"
      : tags.includes("review") || tasks.every((t) => t.done)
        ? "待驗收"
        : tags.includes("in-progress") || tasks.some((t) => t.done)
          ? "進行中"
          : r.dependencies.every(done)
            ? "可開始"
            : "排程中";
  return { ...r, tasks, status };
});
const tasks = items.flatMap((r) => r.tasks);
const total = items.filter((r) => done(r.id)).length;
export default function Board() {
  const [repo, setRepo] = useState("");
  const [stale, setStale] = useState(false);
  useEffect(() => {
    if (progress.at) setStale(Date.now() - Date.parse(progress.at) > 7200000);
  }, []);
  return (
    <div className="radar">
      <header>
        <small>PROJECT / 01 · SOCIAL RADAR</small>
        <h1>開發進度</h1>
        <p>
          {progress.at
            ? "GitHub 快照 · " + progress.at
            : "離線規劃 · 尚未取得 GitHub 驗收紀錄"}
          {stale ? " · 快照已過期" : ""}
        </p>
        <b>{((total / rows.length) * 100).toFixed(1)}%</b>　{total} / 18
        里程碑　 ·　{tasks.filter((t) => t.done).length} / {tasks.length} 任務
        <progress max={18} value={total} />
      </header>
      <div className="cards">
        {repos.map((name) => {
          const all = items.filter((r) => r.repo === name);
          const n = all.filter((r) => done(r.id)).length;
          return (
            <button
              key={name}
              aria-pressed={name === repo}
              onClick={() => setRepo(name === repo ? "" : name)}
            >
              {name.slice(13).toUpperCase()}{" "}
              <strong>
                {n} / {all.length}
              </strong>
              <progress value={n} max={all.length} />
            </button>
          );
        })}
      </div>
      <p>
        <strong>下一步　</strong>
        {items.find((r) => ["進行中", "可開始", "待驗收"].includes(r.status))
          ?.id ?? "檢查發布條件"}
        　·　點選上方倉庫篩選，再點一次顯示全部。
      </p>
      <p>
        <strong>待排除　</strong>
        {!progress.at && "GitHub 尚未同步　"}
        {!done("BE-03") && "Threads 權限與配額待驗證　"}
        {items
          .filter((r) => r.status === "受阻")
          .map((r) => r.id)
          .join("、")}
      </p>
      <h2>發布驗收</h2>
      {releases.map(({ version: v, title, checks, evidence }) => {
        const group = tasks.filter((t) => t.version === v);
        return (
          <section key={v}>
            <strong>
              {v}　{title}　{group.filter((t) => t.done).length}/{group.length}{" "}
              任務
            </strong>
            {evidence && group.every((t) => t.done) ? (
              <a href={evidence}>已驗收</a>
            ) : (
              " · 待整合驗收"
            )}
            <ul>
              {checks.map((check) => (
                <li key={check}>{check}</li>
              ))}
            </ul>
          </section>
        );
      })}
      <h2>工作清單</h2>
      {items
        .filter((r) => !repo || r.repo === repo)
        .map((r) => (
          <details key={r.id}>
            <summary>
              <span>{r.status}</span>
              {r.id}　{r.title}
            </summary>
            前置　{r.dependencies.join("、") || "無"}　
            {remote[r.id] && <a href={remote[r.id].url}>GitHub</a>}
            {r.tasks.map((t) => (
              <p key={t.title}>
                {t.done ? "✓" : "○"} {t.version}　
                {t.url ? <a href={t.url}>{t.title}</a> : t.title}
                <br />
                {t.accept}
              </p>
            ))}
          </details>
        ))}
    </div>
  );
}
