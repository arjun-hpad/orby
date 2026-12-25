// Colour, in OKLCH, so a step in lightness looks the same in every hue.
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export const HEX = /#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi;
export function hex6(h) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(h).trim());
  if (!m) throw new Error(`not a colour: ${h}`);
  const s = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  return `#${s.toLowerCase()}`;
}
export const luminance = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => toLinear(parseInt(hex6(h).slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

export function oklch(h) {
  const [r, g, b] = [1, 3, 5].map((i) => toLinear(parseInt(hex6(h).slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180) / Math.PI];
}
function rgb(L, C, H) {
  const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
/** OKLCH to hex; a colour the screen cannot show loses chroma, never lightness or hue. */
export function hexOf(L, C, H) {
  let c = C;
  while (c > 0 && rgb(L, c, H).some((x) => x < -0.0005 || x > 1.0005)) c -= 0.004;
  return `#${rgb(L, Math.max(0, c), H).map((x) => Math.round(Math.min(1, Math.max(0, toGamma(Math.max(0, x)))) * 255).toString(16).padStart(2, "0")).join("")}`;
}

/** When no colour is named: slate, which sits on anything. */
export const SLATE = { deep: "#20252f", body: "#66718a", light: "#f2f5fa", spark: "#b4c6e6" };

/** Four roles from one brand colour. The colour itself is always one of them, untouched. */
export function fromBrand(brand) {
  const b = hex6(brand), [L, C, H] = oklch(b);
  const c = Math.max(C, 0.02);
  const role = L < 0.4 ? "deep" : L > 0.86 ? "light" : L > 0.68 ? "spark" : "body";
  const out = {
    deep: hexOf(0.27, Math.min(c * 0.75, 0.11), H - 14),
    body: hexOf(0.55, Math.min(c, 0.17), H),
    light: hexOf(0.955, Math.min(c * 0.3, 0.05), H + 18),
    spark: hexOf(0.82, C < 0.03 ? C : Math.min(c * 1.05, 0.15), H + 26),
  };
  out[role] = b;
  return out;
}

/** Three or more given colours, set into their roles. Nothing is added. */
export function arrange(list) {
  const by = [...new Set(list.map(hex6))].map((h) => ({ h, k: oklch(h) })).sort((a, b) => a.k[0] - b.k[0]);
  if (by.length === 1) return fromBrand(by[0].h);
  const deep = by[0].h, light = by.at(-1).h;
  const mid = by.slice(1, -1).sort((a, b) => b.k[1] - a.k[1]);
  return { deep, light, spark: mid[0]?.h ?? light, body: (mid[1] ?? mid[0])?.h ?? deep };
}
