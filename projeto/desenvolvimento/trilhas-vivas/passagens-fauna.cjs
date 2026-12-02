"use strict";
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  { chromium } = require("playwright-core");
const base = new URL(
    "../../",
    process.env.GUARDIAO_TEST_URL || "http://127.0.0.1:4193/jogo/viva/",
  ),
  out = "test-results/passagens-fauna",
  passages = [
    ["mico-lateral-norte", { x: 760, y: 94 }, { x: 820, y: 94 }],
    ["mico-lateral-sul", { x: 760, y: 110 }, { x: 820, y: 110 }],
    ["mico-frontal", { x: 945, y: 185 }, { x: 945, y: 138 }],
    ["oeste", { x: 325, y: 490 }, { x: 325, y: 430 }],
    ["sul-norte", { x: 450, y: 533 }, { x: 510, y: 533 }],
    ["sul-sul", { x: 450, y: 553 }, { x: 510, y: 553 }],
    ["leste", { x: 990, y: 475 }, { x: 990, y: 530 }],
    ["leste-interior", { x: 1010, y: 455 }, { x: 1170, y: 455 }],
  ];
fs.mkdirSync(out, { recursive: true });
const state = (f) => f.evaluate(() => GuardiaoJornada.estado());
async function travel(p, f, to, mobile, cdp) {
  const start = (await state(f)).player,
    dx = Math.sign(to.x - start.x),
    dy = Math.sign(to.y - start.y),
    key =
      dx > 0
        ? "ArrowRight"
        : dx < 0
          ? "ArrowLeft"
          : dy > 0
            ? "ArrowDown"
            : "ArrowUp";
  if (mobile) {
    const r = await f.locator("#joystick").boundingBox(),
      x = r.x + r.width / 2,
      y = r.y + r.height / 2;
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x + dx * r.width * 0.32, y: y + dy * r.width * 0.32 }],
    });
  } else {
    await f.locator("#cenario").focus();
    await p.keyboard.down(key);
  }
  let last = start;
  try {
    for (let i = 0; i < 150; i++) {
      const remaining = (to.x - last.x) * dx + (to.y - last.y) * dy;
      if (remaining <= 1) break;
      await p.clock.runFor(remaining > 25 ? 100 : 16);
      last = (await state(f)).player;
    }
  } finally {
    if (mobile)
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    else await p.keyboard.up(key);
  }
  const end = (await state(f)).player;
  assert.ok(
    Math.hypot(end.x - to.x, end.y - to.y) < 4,
    JSON.stringify({ start, to, end, mobile }),
  );
  assert.ok(
    Math.abs(dx ? end.y - start.y : end.x - start.x) < 1,
    "passagem reta sem contorno para fora da abertura",
  );
}
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    for (const mobile of [false, true]) {
      const c = await b.newContext({
        viewport: mobile
          ? { width: 844, height: 390 }
          : { width: 1280, height: 720 },
        isMobile: mobile,
        hasTouch: mobile,
      });
      await c.addInitScript(() => {
        localStorage.setItem(
          "guardiao.mapa.progresso.v1",
          JSON.stringify({ completed: [1, 2], current: 3 }),
        );
        if (!localStorage.getItem("guardiao.jornada.fase.3.v1"))
          localStorage.setItem(
            "guardiao.jornada.fase.3.v1",
            JSON.stringify({
              version: 1,
              phase: 3,
              itemsGiven: true,
              completed: false,
              tasks: [],
              player: { x: 760, y: 94 },
            }),
          );
      });
      const p = await c.newPage(),
        errors = [],
        cdp = await c.newCDPSession(p);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.status() + " " + r.url());
      });
      await p.clock.install();
      await p.goto(new URL("jogo/jornada/index.html?fase=3", base).href);
      await p.waitForSelector("#guardiao-game");
      let f = p.frame({ name: "guardiao-game" });
      for (const [name, a, to] of passages) {
        await f.waitForFunction(
          () => document.body.dataset.gameReady === "true",
        );
        await f.evaluate((a) => {
          const key = "guardiao.jornada.fase.3.v1",
            s = JSON.parse(localStorage.getItem(key));
          s.player = a;
          localStorage.setItem(key, JSON.stringify(s));
        }, a);
        await p.reload();
        await p.waitForSelector("#guardiao-game");
        f = p.frame({ name: "guardiao-game" });
        await f.waitForFunction(
          () => document.body.dataset.gameReady === "true",
        );
        await p.clock.runFor(300);
        assert.equal((await state(f)).stage, "exploring");
        assert.ok(
          Math.hypot(
            (await state(f)).player.x - a.x,
            (await state(f)).player.y - a.y,
          ) < 0.1,
        );
        await travel(p, f, to, mobile, cdp);
        await p.screenshot({
          path: `${out}/${mobile ? "celular" : "pc"}-${name}.png`,
        });
        await travel(p, f, a, mobile, cdp);
        // A rota de clique também deve chegar ao ponto escolhido, sem parar na borda antiga.
        const route = await f.evaluate(
          ({ a, to }) => GuardiaoJornada.caminho(a, to),
          { a, to },
        );
        assert.ok(
          route.length &&
            Math.hypot(route.at(-1).x - to.x, route.at(-1).y - to.y) < 0.1,
        );
        console.log(
          "PASS entrada e saída",
          mobile ? "joystick" : "teclado",
          name,
        );
      }
      const fence = await f.evaluate(() => ({
        solid: GuardiaoJornada.podeAndar({ x: 866, y: 136 }),
        visible: new GuardiaoNavegacao.Navigation(
          GuardiaoFasesJogaveis[3],
        ).interactionVisible({ x: 866, y: 110 }, { x: 866, y: 170 }),
        goals: GuardiaoJornada.estado().tasks.filter((t) => t.speciesKey)
          .length,
      }));
      assert.equal(fence.solid, false);
      assert.equal(fence.visible, false);
      assert.equal(fence.goals, 9);
      assert.deepEqual(errors, []);
      await c.close();
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
