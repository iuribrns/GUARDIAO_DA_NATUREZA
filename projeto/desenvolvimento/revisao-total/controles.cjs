"use strict";
const assert = require("node:assert/strict"),
  { chromium } = require("playwright-core"),
  fs = require("node:fs");
const root = new URL(
  "../../",
  process.env.GUARDIAO_TEST_URL || "http://127.0.0.1:5190/jogo/viva/",
);
const out = "test-results/revisao-total";
fs.mkdirSync(out, { recursive: true });
async function inspect(f, label) {
  const result = await f.evaluate(() => {
    const bounds = (e) => {
        const r = e.getBoundingClientRect();
        return {
          x: r.x,
          y: r.y,
          right: r.right,
          bottom: r.bottom,
          width: r.width,
          height: r.height,
        };
      },
      within = (a, b) =>
        a.x >= b.x - 1 &&
        a.y >= b.y - 1 &&
        a.right <= b.right + 1 &&
        a.bottom <= b.bottom + 1;
    const panels = [
      ...document.querySelectorAll(
        "#joystick,.top-actions,.actions,#jogo .mission,#jogo .missions",
      ),
    ]
      .filter((e) => e.getClientRects().length)
      .map((e) => ({ name: e.id || e.className, ...bounds(e) }));
    const overlaps = panels.flatMap((a, i) =>
      panels
        .slice(i + 1)
        .filter(
          (b) =>
            a.x < b.right && a.right > b.x && a.y < b.bottom && a.bottom > b.y,
        )
        .map((b) => a.name + " / " + b.name),
    );
    const outside = panels.filter(
      (a) => !within(a, { x: 0, y: 0, right: innerWidth, bottom: innerHeight }),
    );
    const goals = [
      ...document.querySelectorAll(
        ".hud-kit:not(.expanded) .goal:not([hidden])",
      ),
    ];
    const textOutside = goals.flatMap((g) =>
      [...g.querySelectorAll("strong,.goal-label")]
        .filter(
          (s) =>
            s.getClientRects().length &&
            getComputedStyle(s).clipPath === "none" &&
            !within(bounds(s), bounds(g)),
        )
        .map((s) => s.textContent),
    );
    return {
      overlaps,
      outside,
      textOutside,
      pageFits: document.scrollingElement.scrollWidth <= innerWidth + 1,
    };
  });
  assert.deepEqual(
    result.overlaps,
    [],
    label + ": painéis e controles separados",
  );
  assert.deepEqual(result.outside, [], label + ": controles dentro da tela");
  assert.deepEqual(
    result.textOutside,
    [],
    label + ": contadores dentro dos botões",
  );
  assert.ok(result.pageFits, label + ": sem rolagem horizontal");
}
async function scrollObjectives(p, f) {
  const panel = f.locator(".hud-scroll-content"),
    box = await panel.boundingBox();
  const frame = await f.locator(".hud-window").boundingBox();
  assert.ok(
    await panel.evaluate((e) => e.scrollHeight > e.clientHeight),
    "detalhes longos têm rolagem interna",
  );
  const cdp = await p.context().newCDPSession(p),
    x = box.x + box.width / 2,
    start = box.y + box.height - 12,
    end = box.y + 35;
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y: start, id: 1 }],
  });
  for (let i = 1; i <= 6; i++) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y: start + ((end - start) * i) / 6, id: 1 }],
    });
    await p.waitForTimeout(20);
  }
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await f.waitForFunction(
    () => document.querySelector(".hud-scroll-content").scrollTop > 0,
  );
  const after = await f.locator(".hud-window").boundingBox();
  assert.ok(
    Math.abs(after.y - frame.y) <= 1 &&
      Math.abs(after.height - frame.height) <= 1,
    "a moldura não desliza nem corta as informações durante a rolagem",
  );
  await cdp.detach();
}
(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    for (const [width, height, accessible] of [
      [568, 320, false],
      [640, 280, false],
      [844, 390, false],
      [640, 280, true],
    ]) {
      const c = await browser.newContext({
        viewport: { width, height },
        isMobile: true,
        hasTouch: true,
      });
      await c.addInitScript((accessible) => {
        localStorage.setItem(
          "guardiao.mapa.progresso.v1",
          JSON.stringify({ completed: [1, 2, 3, 4, 5], current: 5 }),
        );
        localStorage.setItem("guardiao.viva.final.v1", "visto");
        localStorage.setItem(
          "guardiao.horizonte.preferences.v1",
          JSON.stringify({
            largeText: accessible,
            leftHanded: accessible,
            controlSize: accessible ? 100 : 0,
            reduceMotion: true,
          }),
        );
      }, accessible);
      const p = await c.newPage(),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.clock.install();
      for (let id = 1; id <= 5; id++) {
        console.log(
          `Conferindo fase ${id}, ${width}x${height}, acessibilidade ${accessible}`,
        );
        await p.goto(
          new URL(
            id === 1
              ? "jogo/floresta-viva/index.html"
              : "jogo/jornada/index.html?fase=" + id,
            root,
          ).href,
          { waitUntil: "domcontentloaded" },
        );
        await p.waitForSelector("#guardiao-game");
        const f = p.frame({ name: "guardiao-game" });
        await f.waitForFunction(
          () => document.body.dataset.gameReady === "true",
        );
        await p.clock.runFor(1200);
        const next = f.locator(id === 1 ? "#conversa-avancar" : "#intro-next");
        await next.click();
        await next.click();
        await p.clock.runFor(8000);
        await f.evaluate(() => document.fonts.ready);
        const label = `fase ${id}, ${width}x${height}, acessibilidade ${accessible}`;
        await inspect(f, label);
        if (id === 1 && width === 568) {
          await p.setViewportSize({ width, height: 280 });
          await p.clock.runFor(300);
          await inspect(f, label + " barra do navegador aberta");
          await p.setViewportSize({ width, height });
          await p.clock.runFor(300);
        }
        if (id === 4 && width === 640) {
          assert.equal(
            await f.evaluate(() =>
              document.body.classList.contains("near-hud"),
            ),
            false,
            label + ": objetivos legíveis quando Kai está ao lado do painel",
          );
        }
        if (accessible) {
          await f.evaluate(() =>
            GuardiaoControles.refresh({ leftHanded: false }),
          );
          await inspect(f, label + " joystick à esquerda");
          await f.evaluate(() =>
            GuardiaoControles.refresh({ leftHanded: true }),
          );
        }
        await p.screenshot({
          path: `${out}/fase-${id}-${width}x${height}${accessible ? "-acessivel" : ""}.png`,
        });
        if (id > 1) {
          await f.locator("#toggle-missions").click();
          await inspect(f, label + " expandida");
          if (id === 5 && width === 640) await scrollObjectives(p, f);
          await p.screenshot({
            path: `${out}/fase-${id}-${width}x${height}${accessible ? "-acessivel" : ""}-objetivos.png`,
          });
        }
      }
      assert.deepEqual(errors, []);
      await c.close();
      console.log(
        `PASS cinco fases: ${width}x${height}, controles e objetivos resumidos/expandidos${accessible ? ", texto maior, controles maiores e joystick à direita" : ""}.`,
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
