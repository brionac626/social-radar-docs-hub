import { readFileSync } from "node:fs";
if (process.argv.includes("--github")) await import("./github.mjs");
else
  console.log(
    "離線快照",
    JSON.parse(readFileSync("data/progress.json")).at ?? "尚未同步",
  );
