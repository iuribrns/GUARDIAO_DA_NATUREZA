"use strict";
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  { execFileSync } = require("node:child_process"),
  { chromium } = require("playwright-core");
const root = new URL(
    "../../",
    process.env.GUARDIAO_TEST_URL || "http://127.0.0.1:4193/jogo/viva/",
  ),
  out = "test-results/barra-agua";
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    for (const [w, h] of [
      [1280, 720],
      [844, 390],
      [740, 320],
    ])
      for (const id of [1, 4]) {
        const p = await b.newPage({
            viewport: { width: w, height: h },
            isMobile: w < 1000,
            hasTouch: w < 1000,
          }),
          errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        await p.addInitScript((id) => {
          localStorage.setItem(
            "guardiao.mapa.progresso.v1",
            JSON.stringify({ completed: [1, 2, 3], current: 4 }),
          );
          localStorage.setItem(
            "guardiao.floresta-viva.v2",
            JSON.stringify({
              version: 2,
              itemsGiven: true,
              released: true,
              water: 22,
              completed: false,
              fires: Array(8).fill(1),
              animals: [],
            }),
          );
          localStorage.setItem(
            "guardiao.jornada.fase.4.v1",
            JSON.stringify({
              version: 1,
              phase: 4,
              itemsGiven: true,
              water: 22,
              completed: false,
              tasks: [],
            }),
          );
        }, id);
        await p.clock.install();
        await p.goto(
          new URL(
            id === 1
              ? "jogo/floresta-viva/index.html"
              : "jogo/jornada/index.html?fase=4",
            root,
          ).href,
        );
        await p.waitForFunction(
          () => document.body.dataset.gameReady === "true",
        );
        await p.clock.pauseAt(
          new Date(await p.evaluate(() => Date.now() + 1000)),
        );
        assert.equal(
          await p.locator("#reserva").evaluate((e) => e.value),
          22,
          "nível real guardado aparece no HUD",
        );
        await p.locator(".hud-meter").evaluate(async (el) =>
          Promise.all(
            [...el.querySelectorAll("image")].map(async (e) => {
              const i = new Image();
              i.src = e.getAttribute("href");
              await i.decode();
            }),
          ),
        );
        const paths = [];
        for (const value of [0, 5, 22, 50, 100]) {
          await p.locator("#reserva").evaluate((e, v) => (e.value = v), value);
          const file = `${out}/fase-${id}-${w}-${value}.png`;
          paths.push(file);
          await p.locator(".hud-meter").screenshot({ path: file });
        }
        const result = JSON.parse(
          execFileSync(
            "python3",
            [
              "-c",
              `import json,sys
from PIL import Image
counts=[]
for f in sys.argv[2:]:
 im=Image.open(f).convert('RGB')
 raw=im.tobytes()
 pixels=zip(raw[0::3],raw[1::3],raw[2::3])
 if sys.argv[1]=='1':n=sum(g-r>25 and b-r>25 and b>140 for r,g,b in pixels)
 else:n=sum(g>90 and g>r*1.35 and g>b*1.3 for r,g,b in pixels)
 counts.append(n)
print(json.dumps(counts))`,
              String(id),
              ...paths,
            ],
            { encoding: "utf8" },
          ),
        );
        assert.equal(result[0], 0, "barra vazia sem preenchimento");
        assert.ok(
          result[1] > 0 && result.every((n, i) => !i || n > result[i - 1]),
          JSON.stringify({ id, w, result }),
        );
        assert.ok(
          result[2] / result[4] > 0.13 && result[2] / result[4] < 0.32,
          "22% visível e proporcional",
        );
        assert.ok(
          result[3] / result[4] > 0.4 && result[3] / result[4] < 0.6,
          "metade visível e proporcional",
        );
        assert.deepEqual(errors, []);
        await p.close();
        console.log("PASS nível de água visível e proporcional", id, w, result);
      }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
