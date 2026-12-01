"use strict";
const assert = require("node:assert/strict"),
  { chromium } = require("playwright-core"),
  fs = require("node:fs");
const root = new URL(
    "../../",
    process.env.GUARDIAO_TEST_URL || "http://127.0.0.1:4192/jogo/viva/",
  ),
  url = new URL("jogo/jornada/index.html?fase=3", root).href,
  out = "test-results/conclusao-fauna";
fs.mkdirSync(out, { recursive: true });
async function ready(f) {
  await f.waitForFunction(() => document.body.dataset.gameReady === "true");
}
async function prepared(f, completed) {
  await f.evaluate((completed) => {
    const s = GuardiaoJornada.estado();
    localStorage.setItem(
      "guardiao.jornada.fase.3.v1",
      JSON.stringify({
        version: 1,
        phase: 3,
        itemsGiven: true,
        completed,
        protective: false,
        water: 100,
        tasks: s.tasks.map((t) => ({
          id: t.id,
          status: ["cage", "kitten", "bird", "care", "fish", "turtle"].includes(
            t.type,
          )
            ? "safe"
            : "done",
          progress: 1,
          quizPassed: true,
        })),
      }),
    );
  }, completed);
}
async function frame(p) {
  await p.waitForSelector("#guardiao-game");
  return p.frame({ name: "guardiao-game" });
}
async function fit(p, f, label) {
  await f.evaluate(() => ConquistaViva.ready());
  await p.clock.runFor(300);
  await f.waitForFunction(
    () => document.querySelector("#vitoria").dataset.faunaReady === "true",
  );
  await f.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [
        ...new Set(
          [...document.querySelectorAll("#vitoria image")].map((e) =>
            e.getAttribute("href"),
          ),
        ),
      ].map(async (src) => {
        const i = new Image();
        i.src = src;
        await i.decode();
      }),
    );
  });
  const result = await f.locator("#vitoria").evaluate((d) => {
    const b = (e) => e.getBoundingClientRect(),
      r = b(d),
      within = (a, p) =>
        a.x >= p.x - 1 &&
        a.y >= p.y - 1 &&
        a.right <= p.right + 1 &&
        a.bottom <= p.bottom + 1;
    const main = [
        d.querySelector(".resumo-cabecalho"),
        d.querySelector(".fauna-scroll"),
        d.querySelector(".resumo-acoes"),
      ],
      cards = [...d.querySelector("#victory-stats").children],
      c = cards.map(b),
      link = d.querySelector("#next-phase");
    return {
      screen: within(r, { x: 0, y: 0, right: innerWidth, bottom: innerHeight }),
      main: main.every((e) => within(b(e), r)),
      outerScroll:
        d.scrollHeight > d.clientHeight + 1 ||
        d.scrollWidth > d.clientWidth + 1,
      columns:
        c.length === 2 &&
        Math.abs(c[0].width - c[1].width) < 1 &&
        Math.abs(c[0].height - c[1].height) < 1 &&
        Math.abs(c[0].y - c[1].y) < 1,
      cards: cards.every((e) =>
        [
          ...e.querySelectorAll(
            "strong,.conquista-stat-icon,.conquista-stat-label",
          ),
        ].every((n) => within(b(n), b(e))),
      ),
      button: b(link).height >= 44,
      caption: !!d.querySelector(".fauna-colar-label"),
      headline: d.querySelector(".resumo-cabecalho p").textContent,
      actors: d.querySelectorAll("canvas").length,
      saved: d.querySelector("#save-state").textContent,
      stats: cards.map((e) => e.querySelector("strong").textContent),
    };
  });
  assert.ok(
    result.screen &&
      result.main &&
      !result.outerScroll &&
      result.columns &&
      result.cards &&
      result.button &&
      result.caption,
    label + JSON.stringify(result),
  );
  assert.equal(result.actors, 1);
  assert.match(result.headline, /FASE 03.*MISSÃO CONCLUÍDA/);
  assert.deepEqual(result.stats, ["1", "9"]);
  assert.equal(await f.locator("#next-phase").count(), 1);
  assert.equal(await f.locator("[data-close=vitoria]").count(), 0);
  // A nota e o colar continuam acessíveis quando só o corpo do painel rola.
  for (const selector of [".resumo-colar", "#save-state", "#victory-stats"]) {
    await f.locator(selector).scrollIntoViewIfNeeded();
    assert.ok(
      await f.locator(selector).evaluate((e) => {
        const r = e.getBoundingClientRect(),
          s = e.closest(".fauna-scroll").getBoundingClientRect();
        return r.bottom >= s.y && r.y <= s.bottom;
      }),
    );
  }
  await f.locator(".fauna-scroll").evaluate((e) => (e.scrollTop = 0));
  const hashes = await f.evaluate(() => {
    const paint = (t, reduced) => {
      const c = document.createElement("canvas");
      c.width = 560;
      c.height = 220;
      RioClaroResumo.paint(c.getContext("2d"), 560, 220, t, reduced);
      return c.toDataURL();
    };
    return {
      still: paint(0, true) === paint(1.3, true),
      moves: paint(0, false) !== paint(1.3, false),
    };
  });
  assert.ok(
    hashes.still && hashes.moves,
    "mesma pose, movimento suave e preferência de menos movimento",
  );
  await p.screenshot({ path: `${out}/${label}.png` });
}
(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    for (const config of [
      { w: 1280, h: 720, gems: [1, 2], actual: true },
      { w: 844, h: 390, gems: [1, 2], actual: true },
      { w: 1280, h: 720, gems: [1, 2, 3, 4, 5] },
      { w: 740, h: 320, gems: [1, 2, 3, 4, 5] },
      { w: 640, h: 280, gems: [1, 2, 3, 4, 5], large: true },
      { w: 568, h: 320, gems: [1, 2, 3], large: true },
      { w: 844, h: 390, gems: [1, 2], actual: true, failSave: true },
    ]) {
      const { w, h, gems, actual, large, failSave } = config,
        c = await browser.newContext({
          viewport: { width: w, height: h },
          isMobile: w < 1000,
          hasTouch: w < 1000,
        }),
        p = await c.newPage(),
        errors = [],
        requests = [];
      p.setDefaultTimeout(25000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.status() + " " + r.url());
      });
      p.on("request", (r) => requests.push(r.url()));
      await c.addInitScript(
        ({ gems, large }) => {
          if (sessionStorage.getItem("fauna-seeded")) return;
          sessionStorage.setItem("fauna-seeded", "1");
          localStorage.setItem(
            "guardiao.mapa.progresso.v1",
            JSON.stringify({
              completed: gems.includes(3) ? gems : [1, 2],
              current: gems.includes(5) ? 5 : 3,
            }),
          );
          localStorage.setItem(
            "guardiao.colar.fragmentos.v1",
            JSON.stringify(gems),
          );
          localStorage.setItem("guardiao.viva.final.v1", "visto");
          localStorage.setItem(
            "guardiao.horizonte.preferences.v1",
            JSON.stringify({
              largeText: !!large,
              reduceMotion: !!large,
              music: false,
            }),
          );
          localStorage.setItem(
            "guardiao.jornada.fase.3.v1",
            JSON.stringify({
              version: 1,
              phase: 3,
              itemsGiven: true,
              completed: false,
              tasks: [],
            }),
          );
        },
        { gems, large },
      );
      await p.clock.install();
      await p.goto(url);
      let f = await frame(p);
      await ready(f);
      await p.clock.runFor(1000);
      assert.equal(
        requests.some((s) => s.includes("/assets/jogo/conclusao-fauna/")),
        false,
        "kit não bloqueia a entrada da fase",
      );
      await prepared(f, !actual);
      if (failSave)
        await c.addInitScript(() => {
          const set = Storage.prototype.setItem;
          Storage.prototype.setItem = function (key, value) {
            if (key === "guardiao.jornada.fase.3.v1")
              throw new DOMException("Teste de cota", "QuotaExceededError");
            return set.call(this, key, value);
          };
        });
      await p.reload();
      f = await frame(p);
      await ready(f);
      await p.clock.runFor(1300);
      if (actual) {
        // Ao chegar a Marina, o jogo inicia a entrega automaticamente.
        for (let i = 0; i < 40; i++) {
          const stage = await f.evaluate(() => GuardiaoJornada.estado().stage);
          if (stage === "reward" || stage === "completed") break;
          await p.clock.runFor(300);
        }
        assert.ok(
          await f.evaluate(() =>
            ["reward", "completed"].includes(GuardiaoJornada.estado().stage),
          ),
        );
        await f.evaluate(() => ConquistaViva.ready());
        await p.clock.runFor(7200);
      }
      await f.locator("#vitoria").waitFor({ state: "visible" });
      const expected = actual ? 3 : gems.length,
        label = `fauna-${w}x${h}-${expected}${large ? "-maior" : ""}${failSave ? "-sem-salvar" : ""}`;
      await fit(p, f, label);
      const state = await f.evaluate(() => ({
        count: document.querySelector(".resumo-colar figcaption strong")
          .textContent,
        earned: [
          ...document.querySelectorAll(".resumo-colar [data-relicario-pedra]"),
        ]
          .filter((e) => e.style.opacity === "1")
          .map((e) => +e.dataset.relicarioPedra),
        save: document.querySelector("#save-state").textContent,
        stored: JSON.parse(localStorage.getItem("guardiao.jornada.fase.3.v1"))
          .completed,
        crystals: JSON.parse(
          localStorage.getItem("guardiao.colar.fragmentos.v1"),
        ),
      }));
      assert.equal(state.count, expected + " de 5");
      assert.equal(state.earned.length, expected);
      assert.match(state.save, failSave ? /não permitiu salvar/ : /guardada/);
      assert.equal(state.stored, !failSave);
      assert.deepEqual(state.crystals, actual ? [1, 2, 3] : gems);
      await f.locator("#next-phase").focus();
      await p.keyboard.press("Tab");
      await p.keyboard.press("Shift+Tab");
      assert.equal(
        await f
          .locator("#next-phase")
          .evaluate((e) => e.matches(":focus-visible")),
        true,
      );
      if (!failSave) {
        await f.locator("#next-phase").click();
        await p.clock.runFor(2400);
        f = await frame(p);
        await f.waitForFunction(() => document.body.dataset.view === "mapa");
        assert.equal(await f.locator("#vitoria").count(), 0);
        // Com cinco cristais, o fluxo existente pode iniciar o encerramento.
        // A passagem para a fase 4 é exercitada nas primeiras conquistas.
        if (expected < 5) {
          await f.locator('[data-phase="4"]').click();
          await f.locator("#start-phase").click();
          await p.clock.runFor(2400);
          await f.waitForFunction(
            () => document.body.dataset.gameReady === "true",
          );
          assert.equal(await f.evaluate(() => GuardiaoJornada.estado().id), 4);
          assert.equal(await f.locator("#vitoria").isVisible(), false);
        }
      }
      assert.deepEqual(errors, [], label);
      console.log(
        "PASS",
        label,
        actual
          ? "conclusão real e entrega"
          : "revisita com progresso preservado",
      );
      await c.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
