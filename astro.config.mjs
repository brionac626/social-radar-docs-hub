import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import react from "@astrojs/react";
export default defineConfig({
  integrations: [
    react(),
    starlight({
      title: "Social Radar",
      locales: { root: { label: "繁體中文", lang: "zh-TW" } },
      sidebar: [
        { label: "開發進度", slug: "" },
        { label: "產品需求", slug: "product" },
        { label: "系統架構", slug: "architecture" },
        { label: "分析規格", slug: "metrics" },
        { label: "PTT 收集與維運", slug: "ptt" },
        { label: "API 契約", slug: "api" },
        { label: "開發與維運", slug: "guide" },
      ],
    }),
  ],
});
