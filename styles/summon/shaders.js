/* ==========================================================
   SUMMON: uniforms that everybody shares and the common pieces of the shaders.
   Colours are written as they should look on the screen (no colour management).
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";

const v = (value) => ({ value });
export const U = {
  uTime: v(0), uEcl: v(0), uSun: v(new T.Vector3(0.30, 0.60, -1).normalize()), uMoon: v(1), uGold: v(0),
  uShade: v(0), tShade: v(null), uCard: v(new T.Vector4(0, 0, 0, 0)), uCardS: v(new T.Vector3(1, 1, 0)), uPillarSh: v(0), uFar: v(1),
};
export const share = (...names) => Object.fromEntries(names.map((n) => [n, U[n]]));

export const SKY = /* glsl */ `
uniform float uTime, uEcl; uniform vec3 uSun;
vec3 skyCol(vec3 d) {
  float y = max(d.y, 0.), s = max(dot(d, uSun), 0.), s2 = s * s, s6 = s2 * s2 * s2, s12 = s6 * s6, s24 = s12 * s12; vec3 c = vec3(0.);
  if (uEcl < .999) { c = mix(vec3(.83, .965, .93), vec3(.36, .80, .92), smoothstep(0., .16, y)); c = mix(c, vec3(.075, .40, .86), smoothstep(.12, .52, y)); c = mix(c, vec3(.03, .20, .66), smoothstep(.45, 1., y)); c += vec3(1., .93, .70) * (s6 * .16 + s24 * s24 * .30); }
  if (uEcl < .001) return c;
  vec3 n = mix(vec3(.030, .075, .24), vec3(.006, .014, .075), smoothstep(0., .55, y)); n += vec3(1., .46, .10) * exp(-y * 15.) * .62; n += vec3(.10, .20, .55) * (s2 * s2 * s) * .5;
  return mix(c, n, uEcl);
}`;

/* what the glaze and the gold reflect: the same sky, but cheap */
export const MIRROR = /* glsl */ `
vec3 skyLite(float y, float s) { vec3 c = vec3(0.); if (uEcl < .999) { c = mix(mix(vec3(.72, .945, .93), vec3(.36, .80, .92), clamp(y * 6.2, 0., 1.)), vec3(.055, .31, .77), smoothstep(.10, .72, y)); float s2 = s * s, s6 = s2 * s2 * s2; c += vec3(1., .93, .70) * s6 * .16; } if (uEcl > .001) c = mix(c, mix(vec3(.42, .24, .16), vec3(.012, .028, .13), smoothstep(0., .30, y)), uEcl); return c; }
float p5(float x) { float a = x * x; return a * a * x; } float p16(float x) { x *= x; x *= x; x *= x; return x * x; }`;

export const FOG = /* glsl */ `
vec3 haze(vec3 c, vec3 p) { vec3 d = p - cameraPosition; float q = dot(d, d) / 5200., l = inversesqrt(dot(d, d)), k = (1. - 1. / (1. + q + .5 * q * q)) * (1. - .9 * smoothstep(.22, .70, -d.y * l)); vec3 h = mix(vec3(.72, .93, .92), vec3(.34, .17, .10), uEcl); return mix(c, h, k); }`;

/* the crisp shadows: the card or the pillar in the middle and the arcade of a building that stands outside the picture */
export const SHADE = /* glsl */ `
uniform float uShade, uPillarSh; uniform sampler2D tShade; uniform vec4 uCard; uniform vec3 uCardS;
float lit(vec3 p) {
  float s = 1.; vec2 back = uSun.xz / uSun.y;
  if (uCardS.z > .001) { // walk towards the sun until the plane of the card
    vec2 n = vec2(sin(uCard.w), cos(uCard.w)); vec3 L = uSun; float den = dot(L.xz, n); float t = dot(uCard.xz - p.xz, n) / (abs(den) < 1e-3 ? 1e-3 : den);
    if (t > 0.) { vec3 h = p + L * t; vec2 q = vec2(dot(h.xz - uCard.xz, vec2(n.y, -n.x)), h.y - uCard.y); float a = step(abs(q.x), uCardS.x) * step(abs(q.y), uCardS.y); s *= 1. - a * uCardS.z; } }
  if (uPillarSh > .001) { vec2 d = p.xz + back * 0., l = normalize(-uSun.xz); float al = dot(p.xz, l), ac = abs(dot(p.xz, vec2(l.y, -l.x))); s *= 1. - step(ac, 2.5) * step(0., al) * uPillarSh; }
  if (uShade > .001) { vec2 q = (p.xz + vec2(26., 16.)) / vec2(40., 40.); float a = texture2D(tShade, vec2(q.x, 1. - q.y)).r; s *= 1. - a * uShade; }
  return s;
}`;
