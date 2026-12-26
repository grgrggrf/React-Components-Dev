import test from "node:test";
import assert from "node:assert/strict";
import { openColorFamilies } from "../src/uiComponents/ColorPalette/openColor.ts";
import {
  formatPaletteColor, locateColor, normalizeColor, paletteGroupCss, parsePaletteHex, swatchInk,
} from "../src/uiComponents/ColorPalette/colors.ts";

test("Open Color 的 13 个色系各有 10 个能独立定位的色阶", () => {
  assert.equal(openColorFamilies.length, 13);
  for (const family of openColorFamilies) {
    assert.equal(family.colors.length, 10);
    family.colors.forEach((hex, tone) => {
      assert.equal(parsePaletteHex(hex), hex);
      assert.deepEqual(locateColor(hex.toLowerCase()), { family, tone });
    });
  }
  assert.equal(locateColor("#228BE6").family.name, "Blue");
  assert.equal(locateColor("#228BE6").tone, 6);
});

test("HEX 接受三位缩写和六位输入，错误输入不能当作有效色值", () => {
  assert.equal(parsePaletteHex("  #3af "), "#33AAFF");
  assert.equal(parsePaletteHex("A1b2c3"), "#A1B2C3");
  for (const input of ["", "#", "##000", "#1234", "#GG0000", "#12345678", "red", "rgb(0,0,0)"]) {
    assert.equal(parsePaletteHex(input), undefined);
  }
  assert.deepEqual(normalizeColor("bad-input", "#FFFFFF"), { hex: "#FFFFFF", opacity: 100 });
  assert.equal(locateColor("#ABCDEF"), undefined);
});

test("不透明度保留 0，对越界和非数值输入回退或限幅", () => {
  const color = { hex: "#3af", opacity: 0 };
  assert.equal(formatPaletteColor(color), "#33AAFF00");
  assert.equal(formatPaletteColor(color, "RGB"), "rgba(51, 170, 255, 0)");
  assert.equal(formatPaletteColor({ ...color, opacity: 50 }), "#33AAFF80");
  assert.equal(formatPaletteColor({ ...color, opacity: 105 }), "#33AAFF");
  assert.equal(normalizeColor({ ...color, opacity: -1 }).opacity, 0);
  assert.equal(normalizeColor({ ...color, opacity: NaN }).opacity, 100);
  assert.equal(normalizeColor({ ...color, opacity: 36.7 }).opacity, 37);
});

test("RGB、HSL 处理灰度、三原色与跨零度的色相", () => {
  assert.equal(formatPaletteColor("#7950F2", "RGB"), "rgb(121, 80, 242)");
  assert.equal(formatPaletteColor("#000", "HSL"), "hsl(0, 0%, 0%)");
  assert.equal(formatPaletteColor("#FFF", "HSL"), "hsl(0, 0%, 100%)");
  assert.equal(formatPaletteColor("#0F0", "HSL"), "hsl(120, 100%, 50%)");
  assert.equal(formatPaletteColor("#00F", "HSL"), "hsl(240, 100%, 50%)");
  assert.equal(formatPaletteColor("#F0F", "HSL"), "hsl(300, 100%, 50%)");
  assert.equal(formatPaletteColor({ hex: "#F00", opacity: 50 }, "HSL"), "hsla(0, 100%, 50%, 0.5)");
  assert.equal(swatchInk("#000000"), "#FFFFFF");
  assert.notEqual(swatchInk("#FFFFFF"), "#FFFFFF");
});

test("CSS 区分自定义颜色与官方色阶，整组输出始终只含原始色阶", () => {
  assert.equal(formatPaletteColor("#228BE6", "CSS"), "--oc-blue-6: #228BE6;");
  assert.equal(formatPaletteColor({ hex: "#ABCDEF", opacity: 50 }, "CSS"), "--oc-custom: #ABCDEF80;");
  const lines = paletteGroupCss("Blue").split("\n");
  assert.equal(lines.length, 12);
  assert.equal(lines[0], ":root {");
  assert.equal(lines[1], "  --oc-blue-0: #E7F5FF;");
  assert.equal(lines[10], "  --oc-blue-9: #1864AB;");
  assert.equal(lines[11], "}");
  assert.throws(() => paletteGroupCss("Unknown"), RangeError);
});
