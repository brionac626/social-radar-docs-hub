import { cpSync, copyFileSync } from "node:fs";
cpSync("node_modules/@scalar/api-reference/dist/browser", "public/scalar", {
  recursive: true,
  filter: (p) => !p.endsWith(".map"),
});
copyFileSync("specs/api.yaml", "public/api.yaml");
