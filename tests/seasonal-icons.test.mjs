import assert from "node:assert/strict";
import { test } from "node:test";
import { stat } from "node:fs/promises";
import { iconPaths, nextIconRefresh, seasonFor } from "../background/seasonal-icons.js";

test("elige la temporada por fecha local y vuelve al icono normal", () => {
  for (const [month, day, season] of [
    [0, 1, "ano-nuevo"], [0, 6, "ano-nuevo"], [0, 7, null],
    [1, 13, null], [1, 14, "carnaval"], [1, 17, "carnaval"], [1, 18, null],
    [9, 23, null], [9, 24, "halloween"], [9, 31, "halloween"], [10, 1, null],
    [11, 1, "navidad"], [11, 16, "navidad"], [11, 30, "navidad"], [11, 31, "ano-nuevo"],
  ]) {
    assert.equal(seasonFor(new Date(2026, month, day, 12)), season, `${month + 1}/${day}`);
  }
  assert.equal(seasonFor(new Date(2027, 1, 9, 12)), "carnaval");
  assert.equal(seasonFor(new Date(2027, 1, 10, 12)), null);
});

test("ambos estilos tienen archivos en los cuatro tamaños y el modo normal prevalece", async () => {
  for (const [month, day] of [[0, 1], [1, 17], [9, 31], [11, 16]]) {
    for (const style of ["casco-guerrero", "gorro-hacker"]) {
      const paths = iconPaths(new Date(2026, month, day), style);
      assert.deepEqual(Object.keys(paths), ["16", "32", "48", "128"]);
      for (const path of Object.values(paths)) {
        assert.ok(path.includes("/" + style + "/"));
        assert.ok((await stat(new URL("../" + path, import.meta.url))).isFile());
      }
    }
  }
  const christmas = new Date(2026, 11, 16);
  assert.equal(iconPaths(christmas)[16], "icons/seasonal/casco-guerrero/navidad/icon16.png");
  assert.equal(iconPaths(christmas, "normal")[16], "icons/icon16.png");
  assert.equal(iconPaths(new Date(2026, 6, 1), "gorro-hacker")[16], "icons/icon16.png");
  assert.equal(nextIconRefresh(new Date(2026, 11, 31, 23, 59)), new Date(2027, 0, 1).getTime());
});
