import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

// @suara/sdk は **このプロジェクト内に vendoring した** SDK を指す (= src/sdk/、
// self-contained、 外部 repo を参照しない)。import 名を @suara/sdk に揃えるのは、
// 同じ userland コードが web / VST / 実プロダクト（npm の @suara/sdk）でそのまま
// 動くようにするため。alias の向き先はこのプロジェクトの中だけ。
const sdkDir = fileURLToPath(new URL("./src/sdk", import.meta.url));

// dev port は suara.json の devUrl 1 か所が source of truth (= broker も同じ
// suara.json を読む)。port を変える時は suara.json の devUrl だけ直せば vite も
// DAW も同じ値に追従する (= ここに直書きしない)。
const manifest = JSON.parse(
  readFileSync(new URL("./suara.json", import.meta.url), "utf8"),
);
const devPort = Number(new URL(manifest.devUrl).port);

// Suara plugin frontend。SAB (= useMidi / useTransport / useParam) は
// crossOriginIsolated === true 必須なので dev server 全 response に COOP/COEP。
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: [
      { find: /^@suara\/sdk$/, replacement: `${sdkDir}/index.ts` },
      { find: /^@suara\/sdk\//, replacement: `${sdkDir}/` },
    ],
  },
  server: {
    port: devPort,
    headers: {
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "require-corp",
    },
  },
});
