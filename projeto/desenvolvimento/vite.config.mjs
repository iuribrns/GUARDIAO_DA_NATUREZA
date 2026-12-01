import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const legacy = new Map(
  JSON.parse(
    readFileSync(
      new URL("./organizacao/estrutura.json", import.meta.url),
      "utf8",
    ),
  )
    .movidos.filter(
      (e) =>
        e.original.startsWith("tela-inicial/") && e.original.endsWith(".html"),
    )
    .map((e) => ["/" + e.original, "/" + e.arquivo]),
);

export default defineConfig({
  root,
  base: "./",
  publicDir: false,
  server: {
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,
    fs: {
      deny: [
        ".env",
        ".env.*",
        "**/.git/**",
        "**/.cache/**",
        "**/projeto/arquivo/**",
        "**/assets/historico/**",
      ],
    },
  },
  preview: { host: "0.0.0.0", port: 4173, strictPort: true },
  plugins: [
    {
      name: "entrada-do-jogo",
      configureServer(server) {
        server.middlewares.use((request, response, next) => {
          const url = new URL(request.url, "http://guardiao.local");
          const path = url.pathname.endsWith("/")
            ? url.pathname + "index.html"
            : url.pathname;
          if (legacy.has(path)) {
            response.writeHead(302, {
              Location: legacy.get(path) + url.search,
            });
            response.end();
            return;
          }
          if (request.url?.split("?")[0] !== "/") return next();
          response.writeHead(302, { Location: "/jogo/viva/index.html" });
          response.end();
        });
      },
    },
  ],
});
