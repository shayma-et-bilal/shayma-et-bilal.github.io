/* My heart : une tour de cœurs dans la nuit, de la musaraigne (1 500 battements par minute) à la baleine bleue (2).
   Puis la lune descend vers lui, et son cœur s'emballe.
   Le film ne dépend que du temps t, et ce temps suit le son. Les textes se règlent dans contenu.js.
   Pour figer le film à un instant : index.html#t=20 */
(function () {
  "use strict";
  var C = window.COEUR, M = window.MESURES, P = M.planches, LANGUES = C.langues, NL = LANGUES.length;
  function $(id) { return document.getElementById(id); }
  var toile = $("ciel");
  var gl = toile.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });

  /* ---------- Réglages ---------- */
  var FIG = ["baleine", "elephant", "lui", "chat", "lapin", "hamster", "colibri", "musaraigne"];              // du plus grand au plus petit
  var TAILLE = { baleine: 417, elephant: 87, lui: 24, chat: 7.4, lapin: 5.4, hamster: 2.6, colibri: 1.7, musaraigne: 1 };
  // Qui tient sur qui : le milieu de ses pattes (u, v), posé sur le dos de celui du dessous (u, v)
  var PILE = { elephant: [0.36, 0.638, 0.50, 0.127], lui: [0.11, 1.2, 0.385, 0.021], chat: [0.555, 0.797, 0.158, 0.002], lapin: [0.5, 0.852, 0.40, 0.284], hamster: [0.47, 0.612, 0.42, 0.343], colibri: [0.56, 0.516, 0.36, 0.004], musaraigne: [0.58, 0.342, 0.60, 0.012] };
  // Les moments du film, en secondes. Tout tombe sur un temps du son (60 à la minute).
  var ETAPES = [
    { id: "musaraigne", t: 2, bpm: 1500, c: [1, 0.78, 0.27] }, { id: "colibri", t: 6, bpm: 1200, c: [1, 0.58, 0.20] },
    { id: "hamster", t: 10, bpm: 480, c: [1, 0.43, 0.26] }, { id: "lapin", t: 14, bpm: 240, c: [1, 0.33, 0.42] },
    { id: "chat", t: 18, bpm: 120, c: [1, 0.32, 0.66] }, { id: "lui", t: 22, bpm: 60, c: [1, 0.30, 0.34] },
    { id: "elephant", t: 26, bpm: 30, c: [0.72, 0.48, 1] }, { id: "baleine", t: 32, bpm: 2, c: [0.34, 0.76, 1] }
  ];
  var T = { coup: 34, attente: 36, etoile: 38.15, venue: 39.4, moi: 40, eclat: 44, fin: 50 };
  var OR = [1, 0.80, 0.42], ROUGE = [1, 0.27, 0.33], MER = 0.158;     // MER : jusqu'où la baleine est dans l'eau
  var FENETRE = 2.6;                                                   // secondes visibles sur le tracé du cœur
  var doux = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fige = /#t=([\d.]+)/.exec(location.hash); fige = fige ? +fige[1] : null;
  // Tant que le code n'est pas tapé, son cœur dort en haut de l'écran. Chaque chiffre le fait battre et allume une part de ses mots.
  var V = window.VERROU || { ferme: false, part: 1, touche: -1e4 }, ouvert = !V.ferme;
  var veille = { plein: ouvert ? 1 : 0, haut: ouvert ? 9 : -1.5, front: 0, place: ouvert ? 1 : 0, coup: -1e4, part: 0 };   // haut : jusqu'où monte la lumière dans le cœur ; place : 0 au-dessus du code, 1 à sa place

  function borne(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function mix3(a, b, k) { return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]; }
  function lisse(p) { p = borne(p, 0, 1); return p * p * (3 - 2 * p); }
  function soyeux(p) { p = borne(p, 0, 1); return p * p * p * (p * (p * 6 - 15) + 10); }
  function part(t, a, b) { return borne((t - a) / (b - a), 0, 1); }
  function nombre(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, "\u00A0"); }
  function toile2d(l, h) { var c = document.createElement("canvas"); c.width = l; c.height = h; return c; }
  function hasardDe(g) { return function () { g = (g + 0x6D2B79F5) | 0; var t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function h1(n) { n = Math.sin(n * 12.9898 + 4.1414) * 43758.5453; return n - Math.floor(n); }

  /* ---------- Shaders ---------- */
  var ENTETE = "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n";
  var GRAIN = "float grain(vec2 p) { p = fract(p * vec2(443.897, 441.423) + uGraine); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }\n";
  var VS_PLEIN = ENTETE + `out vec2 vN; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vN = p * 2. - 1.; gl_Position = vec4(vN, 0., 1.); }`;
  var FS_NEBULEUSE = ENTETE + `
in vec2 vN; out vec4 o;
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float b(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
float fb(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * b(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return s; }
void main() {
  vec2 p = vN * 2.4; float w = fb(p * 1.1 + 7.), v = fb(p * 1.6 + w * 2.4);
  float bande = exp(-pow((vN.x * .62 + vN.y * .78 + (w - .5) * .55) / .38, 2.));
  o = vec4(pow(v, 2.2) * (.35 + bande), pow(fb(p * 2.3 + v * 1.7 + 20.), 3.) * bande * 1.6, fb(p * 7.), 1.);
}`;
  var FS_CIEL = ENTETE + `
in vec2 vN; out vec4 o;
uniform sampler2D tNeb, tLune; uniform float uAspect, uT, uGraine, uNeb; uniform vec3 uHaut, uBas, uLueurC, uMer; uniform vec4 uLune, uLueur, uMet[2]; uniform vec2 uGlisse;
` + GRAIN + `
float b1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(fract(sin(i * 12.9898) * 43758.5453), fract(sin((i + 1.) * 12.9898) * 43758.5453), f); }
void main() {
  vec2 p = vN * vec2(uAspect, 1.); float y = vN.y * .5 + .5;
  vec3 c = mix(uBas, uHaut, smoothstep(0., .95, y)), n = texture(tNeb, p * .2 + uGlisse + .5).rgb;
  c += (n.r * vec3(.055, .070, .180) + n.g * vec3(.190, .080, .180)) * uNeb;
  for (int i = 0; i < 2; i++) {                                      // étoiles filantes
    vec4 m = uMet[i]; if (m.w <= 0.) continue;
    vec2 v = p - m.xy * vec2(uAspect, 1.), u = vec2(cos(m.z), sin(m.z)); float x = dot(v, u), w = dot(v, vec2(-u.y, u.x));
    c += vec3(.85, .92, 1.) * (x < 0. ? exp(x * 5.) * step(-.9, x) : exp(-x * x * 9000.)) * exp(-w * w * 60000. * (1. - .6 * clamp(-x, 0., 1.))) * m.w * 1.4;
  }
  // La lune et son halo
  float d = distance(p, uLune.xy) / uLune.z, h = max(0., d - 1.);
  c += uLune.w * (vec3(.62, .68, .95) * exp(-h * 2.3) * .30 + vec3(.34, .37, .68) * exp(-h * .55) * .20);
  if (d < 1.02) { vec2 s = (p - uLune.xy) / uLune.z; float m = texture(tLune, vec2(s.x, -s.y) * .5 + .5).r; c = mix(c, (m * vec3(1.10, 1.05, .95) * 1.12 + vec3(.05, .05, .06)) * (.55 + .45 * uLune.w), 1. - smoothstep(.972, 1.002, d)); }
  // La lumière autour d'eux
  vec2 l = (p - uLueur.xy) / uLueur.z; float dl = dot(l, l); c += uLueurC * uLueur.w * (exp(-dl * 1.5) * .7 + exp(-sqrt(dl + .02) * 1.25) * .3);
  if (uMer.y > 0.) {                                                 // la mer, vue en coupe
    float bo = uMer.x + .0042 * sin(p.x * 15. + uT * 1.1) + .0028 * sin(p.x * 37. - uT * 1.7), z = bo - vN.y;
    if (z > -.01) {
      float zz = max(z, 0.); vec3 e = mix(vec3(.090, .400, .560), vec3(.012, .058, .140), 1. - exp(-zz * 1.75));
      float a = (p.x - uLune.x * .55) / (zz + 1.15), r = b1(a * 8. + uT * .09) * .58 + b1(a * 21. - uT * .15) * .42; r = smoothstep(.40, .95, r);
      e += vec3(.15, .46, .58) * r * exp(-zz * 1.05) * (.85 + 1.5 * uMer.z) + vec3(.10, .34, .46) * uMer.z * exp(-zz * .8) * .6;
      e += vec3(.60, .88, .98) * exp(-zz * 85.) * .55 + vec3(.25, .55, .65) * exp(-zz * 12.) * (.25 + .35 * n.b);
      c = mix(c, e, smoothstep(-.0022, .0022, z) * uMer.y);
    }
  }
  o = vec4(max(vec3(0.), c + (grain(gl_FragCoord.xy) - .5) / 190.), 1.);
}`;
  var VS_ETOILES = ENTETE + `
layout(location=0) in vec2 aCoin; layout(location=1) in vec4 aE; layout(location=2) in vec4 aF;
uniform float uZeta, uVit, uAspect, uAmb, uPx, uMerY, uForce; uniform vec4 uLune; uniform vec2 uPivot; out vec3 vC; out vec2 vP; out float vL;
vec2 pos(float z) { return uPivot + aE.xy * .62 / z; }
void main() {
  float z = .16 + .84 * fract(aE.z + uZeta), z2 = max(.12, z + uVit); vec2 a = pos(z), b = pos(z2), d = b - a; float l = length(d); vec2 u = l > 1e-4 ? d / l : vec2(1., 0.), v = vec2(-u.y, u.x);
  float r = uPx * (1.1 + 2.1 * aE.w * aE.w) / (.55 + .45 * z); r *= 1. - .45 * min(1., l / (r * 9.)); vL = min(l, .6) / r;
  vec2 q = a + u * (aCoin.x * r + (aCoin.x > 0. ? min(l, .6) : 0.)) + v * aCoin.y * r; vP = vec2(aCoin.x > 0. ? aCoin.x + vL : aCoin.x, aCoin.y);
  float vu = smoothstep(.16, .24, z) * smoothstep(1., .86, z) * smoothstep(.98, 1.03, distance(a, uLune.xy) / uLune.z) * step(uMerY, a.y);
  float sc = .60 + .40 * sin(uAmb * (.6 + aF.x * 2.6) + aF.y * 6.28);
  vC = mix(vec3(1., .84, .66), vec3(.76, .86, 1.), aF.z) * (.10 + 1.25 * pow(aE.w, 7.) + .28 * aE.w) * sc * vu * uForce;
  gl_Position = vu * uForce < .004 ? vec4(2., 2., 2., 1.) : vec4(q / vec2(uAspect, 1.), 0., 1.);
}`;
  var FS_ETOILES = ENTETE + `in vec3 vC; in vec2 vP; in float vL; out vec4 o; void main() { vec2 p = vP; float q = clamp(p.x, 0., vL), f = vL > .5 ? pow(1. - q / vL, 1.6) : 1.; p.x -= q; float d = dot(p, p); o = vec4(vC * max(0., exp(-d * 4.5) - .011) * f, 0.); }`;
  var FS_NUAGES = ENTETE + `
in vec2 vN; out vec4 o;
uniform sampler2D tNuages, tNeb; uniform vec4 uBanc, uCoeur; uniform vec3 uClair, uOmbre, uCC, uFond; uniform vec4 uReg; uniform vec2 uTaille; uniform float uMerY;
// uBanc : décalage (tuiles), pixels par tuile, haut (px), dissolution ; uReg : opacité, brume du bas, x de la lune, milieu
void main() {
  vec2 p = vec2(vN.x * .5 + .5, .5 - vN.y * .5) * uTaille;           // en pixels, y vers le bas
  float v = (p.y - uBanc.z) / (uBanc.y * .28516); if (v < 0. || vN.y < uMerY) discard;
  float x = p.x - uReg.w, u = x / uBanc.y + uBanc.x - sign(x) * uBanc.w * .05 * smoothstep(0., 60., abs(x)), w = min(v, .985);
  float a = texture(tNuages, vec2(u, w * .5)).r, l = texture(tNuages, vec2(u, .5 + w * .5)).r; l *= l;
  if (uBanc.w > 0.) { float n = texture(tNeb, vec2(u * .62 + .1, v * .19)).r * 1.5 + texture(tNeb, vec2(u * 1.5, v * .45 + .3)).b * .30 + (1. - l) * .22; a *= 1. - smoothstep(n - .42, n + .10, uBanc.w * 1.55 - .42); a *= 1. - smoothstep(.55, 1., uBanc.w); }
  a *= uReg.x; if (a < .004) discard;
  vec3 c = mix(uOmbre, uClair, pow(l, 1.12)); c *= .80 + .42 * exp(-pow((p.x - uReg.z) / (uTaille.x * .42 + 120.), 2.));
  c = mix(c, uFond, uReg.y * smoothstep(.22, 1.12, v)); c = mix(c, uClair * (.45 + .5 * l), min(1., uBanc.w * 1.6) * .85);
  vec2 k = (p - uCoeur.xy) / uCoeur.z; c += uCC * uCoeur.w * (.22 + l) * exp(-dot(k, k));
  o = vec4(c * a, a);
}`;
  var VS_FIGURE = ENTETE + `uniform vec4 uBoite; out vec2 vU; void main() { vU = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(mix(uBoite.xy, uBoite.zw, vU), 0., 1.); }`;
  var PLANCHE = `
in vec2 vU; out vec4 o;
uniform sampler2D tB, tCoeur, tNeb; uniform vec4 uPl; uniform vec3 uRep; uniform float uLod, uLodC, uT, uB, uG; uniform vec4 uCoeur; uniform vec3 uCC; uniform vec2 uOnde; uniform float uRm;
// Une planche a quatre cases : opacité, lune, matière, veines
float lire(vec2 u, float k) { vec2 g = vec2(uPl.x, 4. / uPl.x), ca = vec2(mod(k, uPl.x), floor(k / uPl.x)), m = .5 * exp2(ceil(uLod)) / uPl.zw; return textureLod(tB, (ca + clamp(u, m, 1. - m)) / g, uLod).r; }
float vagueDe(float ar) { float x = (ar - uOnde.x) / .15; return uOnde.y < 0. ? .55 * pow(.5 + .5 * cos(6.2832 * (ar * 2.2 - uT * 1.4)), 3.) : uOnde.y * exp(-x * x); }
vec4 leCoeur(vec2 q, vec3 cc) {                                      // un vrai volume : opacité, lumière, reflets
  vec2 k = (q - uCoeur.xy) / (uCoeur.z * 1.32 * uCoeur.w); if (max(abs(k.x), abs(k.y)) > .99) return vec4(0.);
  k = k * .5 + .5; k.y = clamp(k.y, .01, .99); float a = textureLod(tCoeur, vec2(k.x, k.y / 3.), uLodC).r, l = textureLod(tCoeur, vec2(k.x, (k.y + 1.) / 3.), uLodC).r, e = textureLod(tCoeur, vec2(k.x, (k.y + 2.) / 3.), uLodC).r;
  return vec4((cc * l * 1.22 + mix(cc, vec3(1., .93, .88), .72) * e * .85) * (.80 + .42 * uB), a);
}
`;
  var FS_BETE = ENTETE + PLANCHE + `
uniform sampler2D tTeintes; uniform float uTeinte, uVis; uniform vec3 uAmb, uLuneC, uEau; uniform vec4 uMer, uDoree;
void main() {
  vec2 q = (vU * uPl.zw - uRep.xy) / uRep.z, u = vU;
  u += (texture(tNeb, q * 1.3 + vec2(uT * .021, uT * .013)).br - .45) * .0016;                       // le pelage frémit
  float al = lire(u, 0.); vec4 co = leCoeur(q, uCC); if (max(al, co.a) < .004) discard;
  float lu = lire(u, 1.), ma = lire(u, 2.), ve = lire(u, 3.); lu *= lu * 1.6; ma *= ma; ve *= ve;
  vec3 te = texture(tTeintes, (vec2(mod(uTeinte, 4.), floor(uTeinte / 4.)) + clamp(u, .01, .99)) / vec2(4., 2.)).rgb * 1.4;
  float r = distance(q, uCoeur.xy), ar = r / uRm, g = exp(-r * r * 22.7), g2 = exp(-r * r * 4.27);
  vec3 c = ma * te * uAmb * 1.15 + lu * uLuneC * 1.25;
  c += uCC * uG * (g * (.10 + 1.05 * ma) * (.50 + .75 * uB) + g2 * ma * .35);
  float vi = ve * (.16 + uG * (.30 + .70 * uB * exp(-ar * 1.6) + .85 * vagueDe(ar))) * (.62 + .6 * ma);
  c += uCC * vi * 1.15 + ve * ve * exp(-r * r * 34.) * .55 * uB * uG;
  c += uDoree.rgb * uDoree.a * (lu * .9 + ma * .35);
  if (uMer.x > 0.) {                                                 // sous l'eau
    float z = q.y - uMer.x - .0012 * sin(q.x * 90. + uT * 1.4), s = smoothstep(-.0015, .0015, z); z = max(z, 0.);
    float ca = pow(texture(tNeb, vec2(q.x * 1.6 + uT * .012, q.y * 1.6 - uT * .02)).b, 3.) * 5.;
    vec3 e = c * vec3(.42, .80, 1.02) + ma * vec3(.10, .32, .40) * ca * exp(-z * 7.); e = mix(e, uEau, (1. - exp(-z * 4.2)) * .62); c = mix(c, e + vec3(.35, .75, .85) * exp(-z * 260.) * .4 * al, s);
  }
  c = mix(c, co.rgb, co.a * .96); al = max(al, co.a * .96); o = vec4(c * al, al) * uVis;
}`;
  var VENT = `
vec2 vent(vec2 q, float t) {                                          // le voile flotte, la traîne ondule
  float v = smoothstep(.70, 1.12, q.x) * smoothstep(.72, .30, q.y), b = smoothstep(.70, 1.22, q.y) * smoothstep(.40, 1.0, q.x) * .55;
  return v * .020 * vec2(.5 * sin(t * 1.25 + q.x * 7. - q.y * 4.), sin(t * 1.55 - q.x * 9. + q.y * 2.)) + b * .012 * vec2(sin(t * 1.1 + q.y * 6. + q.x * 4.), .25 * sin(t * 1.6 + q.x * 9.));
}
`;
  var FS_VERRE = ENTETE + PLANCHE + VENT + `
uniform vec3 uBord, uCorps, uDoree; uniform vec4 uReg; uniform float uVent, uVis;   // uReg : opacité du verre, veines, présence, éclat des paillettes
float ha(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float paillettes(vec2 q, float n) { vec2 g = q * n, i = floor(g), f = fract(g) - .5; float a = ha(i), b = ha(i + 17.3); vec2 d = f - (vec2(a, b) - .5) * .6; return exp(-dot(d, d) * 46.) * pow(.5 + .5 * sin(uT * (.7 + a * 2.4) + b * 40.), 5.) * step(.35, ha(i + 5.1)); }
void main() {
  vec2 q = (vU * uPl.zw - uRep.xy) / uRep.z; if (uVent > 0.) q -= vent(q, uT) * uVent;
  vec2 u = (q * uRep.z + uRep.xy) / uPl.zw; float al = lire(u, 0.); vec4 co = leCoeur(q, uCC); if (max(al, co.a) < .004) discard;
  float bo = lire(u, 1.), ma = lire(u, 2.), ve = lire(u, 3.); bo *= bo * 1.6; ma *= ma; ve *= ve;
  float r = distance(q, uCoeur.xy), ar = r / uRm;
  float vis = 1.; if (uReg.z < 1.) { float n = texture(tNeb, q * .9 + .2).b; vis = smoothstep(0., .22, uReg.z * 1.75 - r * .95 - n * .45); }
  float gaze = smoothstep(.03, .14, al) * (1. - smoothstep(.42, .66, al)) * smoothstep(.60, .70, q.x);                 // le voile : une gaze
  vec3 c = uBord * bo * mix(1.32, .62, gaze) + uCorps * ma * (.9 + .2 * sin(uT * .8 + q.y * 5.));
  c += uCC * uG * (exp(-r * r * 125.) * (.45 + .55 * uB) + exp(-r * r * 18.) * .22 * (.4 + uB));
  c += uCC * ve * uReg.y * (.35 + .8 * uB * exp(-ar * 1.4) + .9 * vagueDe(ar));
  float pa = paillettes(q, 62.) + .8 * paillettes(q + 3.7, 104.); c += mix(uBord, vec3(1.), .5) * pa * uReg.w * al * (.4 + bo + ma);
  c += uDoree * bo * smoothstep(.02, .22, q.x);                       // sa lumière à elle, sur lui
  if (uReg.z < 1.) c += vec3(1., .66, .28) * (1. - vis) * vis * 2.4;
  c += uBord * gaze * .07;
  c = mix(c, co.rgb, co.a * .94); al *= vis; float op = max(al * uReg.x * (1. - .55 * gaze), co.a * .94 * vis); o = vec4(c * max(smoothstep(0., .34, al), co.a * vis), op) * uVis;
}`;
  var VS_MOTS = ENTETE + VENT + `
layout(location=0) in vec2 aCoin; layout(location=1) in vec4 aPos; layout(location=2) in vec4 aNorm; layout(location=3) in vec4 aHasard; layout(location=4) in float aLangue;
uniform vec4 uMots[${NL}]; uniform vec2 uAtlas, uEcran; uniform int uFam; uniform float uCorps, uT, uAmb, uBat, uEcl, uAlpha, uVol, uLodE, uVent, uNiv, uFront; uniform vec4 uC, uOrig, uDepart, uPl; uniform vec3 uRot, uRep; uniform sampler2D tElle;
out vec2 vUV, vCoin; out vec4 vC; flat out float vK;
vec3 tourne(vec3 p) { float a = uRot.x, b = uRot.y; p = vec3(p.x * cos(a) + p.z * sin(a), p.y, p.z * cos(a) - p.x * sin(a)); return vec3(p.x, p.y * cos(b) - p.z * sin(b), p.z * cos(b) + p.y * sin(b)); }
float lireE(vec2 u, float k) { return textureLod(tElle, (vec2(mod(k, uPl.x), floor(k / uPl.x)) + u) / vec2(uPl.x, 4. / uPl.x), uLodE).r; }
void main() {
  int lg = int(aLangue + .5); vec4 m = uMots[lg]; vec2 em = (m.zw - m.xy) * uAtlas; vUV = vec2(mix(m.x, m.z, aCoin.x + .5), mix(m.w, m.y, aCoin.y + .5)); vCoin = aCoin; vK = .85;
  if (uFam == 0) {                                                   // le cœur écrit : chaque mot est posé sur sa surface
    vec3 n = normalize(aNorm.xyz), dx = vec3(cos(aNorm.w), 0., sin(aNorm.w)); n = normalize(n - dx * dot(n, dx)); vec3 dy = cross(n, dx); if (dy.y < 0.) dy = -dy; float s = 1. + .075 * uBat;
    vec3 p = aPos.xyz * s, sortie = normalize(n + (aHasard.xyz - .5) * 1.1); p += sortie * uEcl * (.35 + 1.9 * aHasard.w);
    vec3 nn = tourne(n); if (tourne(dx).x < 0.) dx = -dx; float an = (aHasard.y - .5) * 1.5 * min(1., uEcl); vec3 ex = dx * cos(an) + dy * sin(an), ey = dy * cos(an) - dx * sin(an); vec2 t = em * uCorps * vec2(aPos.w, 1.) * (1. + .5 * uEcl);
    vec3 v = tourne(p + ex * aCoin.x * t.x + ey * aCoin.y * t.y), c0 = tourne(p); float D = uC.w, f = D / max(.02, D - v.z), pres = D - c0.z;
    float face = mix(smoothstep(.05, .34, nn.z), 1., min(1., uEcl * 3.)), a = uAlpha * face * smoothstep(.12, .5, pres);
    float di = max(0., dot(nn, normalize(vec3(-.42, .62, .66)))), sp = pow(max(0., dot(nn, normalize(vec3(-.24, .35, .92)))), 26.), li = (c0.x * .8 + c0.y * .6 - uRot.z) / .22;
    vec3 c = mix(vec3(1., .42, .30), vec3(1., .80, .44), smoothstep(.10, .85, di)) * (.42 + .85 * di) + vec3(1., .93, .80) * sp * .85; c *= 1. + .45 * uBat + .55 * exp(-li * li);
    c *= .86 + .5 * pow(.5 + .5 * sin(uAmb * (.8 + aHasard.y * 2.) + aHasard.w * 60.), 10.); c = mix(c, vec3(1.25, .95, .55), min(1., uEcl * 1.4) * .6);
    float he = aPos.y - uNiv, et = smoothstep(-.05, .05, he); c *= mix(1., .11, et); a *= mix(1., smoothstep(.22, .62, nn.z), et); c += vec3(1., .74, .40) * uFront * exp(-he * he * 90.);   // avant le code : la lumière monte
    vC = vec4(c, a); gl_Position = a < .004 ? vec4(2., 2., 2., 1.) : vec4((uC.xy + v.xy * uC.z * f) / uEcran * vec2(2., 2.), 0., 1.);
  } else {                                                           // elle : les mots descendent de la lune et la dessinent
    float du = 1.15 + .75 * aHasard.y, q = clamp((uT - aNorm.x + du) / du, 0., 1.), e = q * q * q * (q * (q * 6. - 15.) + 10.);
    vec2 w = aPos.xy + vent(aPos.xy, uAmb) * uVent, ci = uOrig.xy + w * uOrig.z, de = uDepart.xy + (aHasard.xy - .5) * uDepart.z * 1.4, d = ci - de;
    float arc = sin(3.14159 * e), tu = e * 7. + aHasard.w * 6.283; vec2 p = mix(de, ci, e) + vec2(d.y, -d.x) * arc * (.20 + .44 * (aHasard.x - .5)) + vec2(cos(tu), sin(tu)) * arc * uVol * 3.;
    float gros = pow(aHasard.z, 9.), pose = smoothstep(.62, 1., e), hh = mix(mix(1.7, uVol * 1.5, gros), uCorps * uOrig.z, pose); vec2 t = em * hh * vec2(aPos.z, 1.);
    float an = (1. - smoothstep(.6, 1., e)) * (aHasard.x - .5) * 1.6; vec2 k = aCoin * t; k = vec2(k.x * cos(an) + k.y * sin(an), k.x * sin(an) - k.y * cos(an)); p += k;
    vec2 u = (aPos.xy * uRep.z + uRep.xy) / uPl.zw; float bo = lireE(u, 1.), ma = lireE(u, 2.); bo *= bo * 1.6; ma *= ma;
    vec3 c = mix(vec3(1., .74, .40), vec3(1., .95, .80), min(1., bo * 1.2)) * (.26 + 1.0 * bo + .95 * ma) * (.85 + .75 * pow(.5 + .5 * sin(uAmb * (.7 + aHasard.y * 2.4) + aHasard.w * 60.), 8.));
    c = mix(mix(vec3(.95, .60, .26), vec3(1.10, .84, .50), gros), c, pose) * (1. + .8 * exp(-max(0., uT - aNorm.x) * 2.5) * step(.999, q));
    float a = mix(.16 + .80 * gros, uAlpha, pose) * smoothstep(0., .22, q); vK = mix(.92, .35, pose); vC = vec4(c, a); gl_Position = a < .004 ? vec4(2., 2., 2., 1.) : vec4(p.x / uEcran.x * 2. - 1., 1. - p.y / uEcran.y * 2., 0., 1.);
  }
}`;
  var FS_MOTS = ENTETE + `
in vec2 vUV, vCoin; in vec4 vC; flat in float vK; uniform sampler2D tMots; uniform vec2 uAtlasPx; out vec4 o;
void main() {
  vec2 fw = fwidth(vUV) * uAtlasPx; float petit = smoothstep(2., 16., max(fw.x, fw.y)), a = texture(tMots, vUV, mix(-.4, -1.1, petit)).r;
  a = mix(smoothstep(.26, .74, a), min(1., a * 1.75), petit) * vC.a; if (a < .005) discard; o = vec4(vC.rgb * a, a * vK);
}`;
  // Le cœur de l'accueil, en vrai volume : on cherche, pour chaque point de l'écran, où le regard touche sa surface
  var FS_COEUR3D = ENTETE + `
in vec2 vN; out vec4 o; uniform vec4 uC; uniform vec2 uEcran; uniform vec3 uRot; uniform float uBat, uAlpha, uDedans, uPx, uNiv, uVeille;
float F(vec3 p) { float z = p.y + .12, Y = p.z * p.z, X = p.x * p.x, a = X + 2.25 * Y + z * z - 1.; return a * a * a - z * z * z * (X + .1125 * Y); }
vec3 G(vec3 p) { float z = p.y + .12, Y = p.z * p.z, X = p.x * p.x, a = X + 2.25 * Y + z * z - 1., b = 6. * a * a, z2 = z * z; return vec3(p.x * (b - 2. * z2 * z), b * z - 3. * z2 * (X + .1125 * Y), p.z * (2.25 * b - .225 * z2 * z)); }
vec3 tourne(vec3 p) { float a = uRot.x, b = uRot.y; p = vec3(p.x * cos(a) + p.z * sin(a), p.y, p.z * cos(a) - p.x * sin(a)); return vec3(p.x, p.y * cos(b) - p.z * sin(b), p.z * cos(b) + p.y * sin(b)); }
vec3 envers(vec3 p) { float a = uRot.x, b = uRot.y; p = vec3(p.x, p.y * cos(b) + p.z * sin(b), p.z * cos(b) - p.y * sin(b)); return vec3(p.x * cos(a) - p.z * sin(a), p.y, p.z * cos(a) + p.x * sin(a)); }
void main() {
  float D = uC.w, k = 1. + .075 * uBat; vec2 s = (vN * uEcran * .5 - uC.xy) / uC.z; vec3 vo = vec3(0., 0., D), vd = normalize(vec3(s, -D)), a = envers(vo) / k, d = envers(vd);
  float b = dot(a, d), c = dot(a, a) - 1.72, h = b * b - c; if (h < 0.) discard; h = sqrt(h); float t0 = max(.02, -b - h), t1 = -b + h, pas = (t1 - t0) / 20., t = t0, m = 1e9, tm = t0; bool touche = false;
  for (int i = 0; i < 21; i++) { float f = F(a + d * t); if (f < 0.) { touche = true; break; } if (f < m) { m = f; tm = t; } t += pas; }
  float al = 1.;
  if (touche) { float x = max(t0, t - pas), y = t; for (int i = 0; i < 9; i++) { t = (x + y) * .5; if (F(a + d * t) < 0.) y = t; else x = t; } t = y; }
  else { for (int i = 0; i < 3; i++) { float e = pas * .3 * exp2(-float(i)); float g = F(a + d * (tm + e)), l = F(a + d * (tm - e)); if (g < m) { m = g; tm += e; } else if (l < m) { m = l; tm -= e; } } t = tm; al = clamp(1. - m / max(1e-4, length(G(a + d * t))) * uC.z * uPx * k, 0., 1.); if (al <= 0.) discard; }   // bord adouci
  vec3 p = a + d * t, n = normalize(tourne(G(p))), v = -vd, l = normalize(vec3(-.42, .62, .66)), hh = normalize(l + v); float nv = max(0., dot(n, v)), di = max(0., dot(n, l)), fr = pow(1. - nv, 3.), re = reflect(-v, n).y, lu = max(0., dot(n, normalize(vec3(.80, .52, .10))));
  vec3 col = vec3(.34, .014, .040) * (.20 + .95 * di) + vec3(.62, .05, .06) * pow(di, 3.) * .35;
  col += vec3(1., .20, .10) * exp(-dot(p, p) * 1.15) * uDedans * (.35 + .65 * nv) * (1. - smoothstep(uNiv - .30, uNiv + .45, p.y));                       // la lumière du dedans
  col += mix(vec3(.24, .20, .48), vec3(.05, .05, .16), smoothstep(-.6, .25, re)) * (.10 + .90 * fr) * .85;   // le ciel et les nuages s'y reflètent
  col += vec3(.62, .70, 1.) * pow(lu, 2.) * fr * 1.5 + vec3(1., .42, .30) * fr * .22;
  float sp = max(0., dot(n, hh)); col += vec3(1., .90, .84) * (pow(sp, 170.) * .95 + pow(sp, 22.) * .16);
  o = vec4(col * uVeille, 1.) * al * uAlpha;
}`;
  // Points de lumière, anneaux et petits cœurs : tout part d'un seul coup
  var VS_LUEURS = ENTETE + `
layout(location=0) in vec2 aCoin; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; layout(location=3) in vec4 aC; uniform vec2 uEcran; out vec2 vP; out vec4 vB, vT;
void main() { vP = aCoin; vB = aB; vT = aC; vec2 k = aCoin * aA.z; if (aC.x > 1.5) k.x *= aC.y; k = vec2(k.x * cos(aA.w) - k.y * sin(aA.w), k.x * sin(aA.w) + k.y * cos(aA.w)); vec2 p = aA.xy + k; gl_Position = vec4(p.x / uEcran.x * 2. - 1., 1. - p.y / uEcran.y * 2., 0., 1.); }`;
  var FS_LUEURS = ENTETE + `
in vec2 vP; in vec4 vB, vT; uniform sampler2D tCoeur; out vec4 o;
void main() {
  if (vT.x < .5) { float d = dot(vP, vP), g = max(0., exp(-d * 5.) - .0067) + vT.y * (exp(-abs(vP.y) * 34.) * exp(-abs(vP.x) * 3.6) + exp(-abs(vP.x) * 34.) * exp(-abs(vP.y) * 3.6)) * max(0., 1. - d); o = vec4(vB.rgb * g * vB.a, 0.); }
  else if (vT.x < 1.5) { float r = length(vP), e = (r - .92) / vT.y, f = exp(-e * e) + .16 * exp(-pow((r - .92) / (vT.y * 5.), 2.)) + vT.z * smoothstep(.92, .0, r) * step(r, .92); if (r > .999) discard; o = vec4(vB.rgb * f * vB.a, 0.); }
  else { vec2 k = vP * .5 + .5; k.y = clamp(k.y, .012, .988); float a = texture(tCoeur, vec2(k.x, k.y / 3.)).r, l = texture(tCoeur, vec2(k.x, (k.y + 1.) / 3.)).r, e = texture(tCoeur, vec2(k.x, (k.y + 2.) / 3.)).r; a *= vB.a; o = vec4((vB.rgb * l * 1.25 + vec3(1., .90, .88) * e * .8) * a, a * (1. - vT.z)); }
}`;
  var VS_TRACE = ENTETE + `layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; uniform vec2 uEcran; out vec4 vC; out float vB; void main() { vC = aC; vB = aP.z; gl_Position = vec4(aP.x / uEcran.x * 2. - 1., 1. - aP.y / uEcran.y * 2., 0., 1.); }`;
  var FS_TRACE = ENTETE + `in vec4 vC; in float vB; out vec4 o; void main() { float g = exp(-vB * vB * 5.); o = vec4((vC.rgb * 1.02 + .16 * g) * g * vC.a, 1.); }`;
  var FS_BAISSE = ENTETE + `
in vec2 vN; out vec4 o; uniform sampler2D tSrc; uniform vec2 uPas; uniform float uSeuil;
void main() {
  vec2 u = vN * .5 + .5; vec3 c = texture(tSrc, u).rgb * 4.;
  c += texture(tSrc, u + uPas).rgb + texture(tSrc, u - uPas).rgb + texture(tSrc, u + vec2(uPas.x, -uPas.y)).rgb + texture(tSrc, u + vec2(-uPas.x, uPas.y)).rgb;
  c /= 8.; if (uSeuil > 0.) { float m = max(c.r, max(c.g, c.b)); c = min(c, vec3(4.)) * smoothstep(uSeuil, uSeuil + .55, m); }
  o = vec4(c, 1.);
}`;
  var FS_MONTE = ENTETE + `
in vec2 vN; out vec4 o; uniform sampler2D tSrc; uniform vec2 uPas; uniform float uForce;
void main() {
  vec2 u = vN * .5 + .5, p = uPas; vec3 c = (texture(tSrc, u + vec2(-p.x * 2., 0.)).rgb + texture(tSrc, u + vec2(p.x * 2., 0.)).rgb + texture(tSrc, u + vec2(0., p.y * 2.)).rgb + texture(tSrc, u + vec2(0., -p.y * 2.)).rgb);
  c += 2. * (texture(tSrc, u + p).rgb + texture(tSrc, u - p).rgb + texture(tSrc, u + vec2(p.x, -p.y)).rgb + texture(tSrc, u + vec2(-p.x, p.y)).rgb);
  o = vec4(c / 12. * uForce, 1.);
}`;
  var FS_FINAL = ENTETE + `
in vec2 vN; out vec4 o; uniform sampler2D tSrc, tEclat; uniform float uEclat, uGraine, uAspect; uniform vec4 uFlash;
` + GRAIN + `
void main() {
  vec2 u = vN * .5 + .5; vec3 c = texture(tSrc, u).rgb + texture(tEclat, u).rgb * uEclat; c += uFlash.rgb * uFlash.a;
  vec3 x = max(c - .72, 0.); c = min(c, .72) + .28 * (1. - exp(-x / .28));
  c *= 1. - .26 * smoothstep(.55, 1.45, length(vN * vec2(min(1., uAspect * 1.25), 1.)));
  o = vec4(c + (grain(gl_FragCoord.xy) - .5) / 90., 1.);
}`;

  /* ---------- Outils WebGL ---------- */
  function programme(vs, fs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (d) {
      var s = gl.createShader(d[0]); gl.shaderSource(s, d[1]); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i), nom = a.name.replace("[0]", ""); u[nom] = { l: gl.getUniformLocation(p, a.name), t: a.type }; }
    return { p: p, u: u };
  }
  function regler(pr, vals) {
    for (var k in vals) {
      var u = pr.u[k], v = vals[k]; if (!u) continue;
      switch (u.t) {
        case gl.FLOAT: gl.uniform1f(u.l, v); break;
        case gl.INT: gl.uniform1i(u.l, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(u.l, v); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(u.l, v); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(u.l, v); break;
        case gl.SAMPLER_2D: gl.activeTexture(gl.TEXTURE0 + v[0]); gl.bindTexture(gl.TEXTURE_2D, v[1]); gl.uniform1i(u.l, v[0]); break;
      }
    }
  }
  function texture(o) {
    var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (o.img && o.gris) { while (gl.getError()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, o.img); if (gl.getError()) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, o.img); }
    else if (o.img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, o.img);
    else gl.texImage2D(gl.TEXTURE_2D, 0, o.f || gl.RGBA8, o.l, o.h, 0, o.ff || gl.RGBA, o.ty || gl.UNSIGNED_BYTE, o.d || null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.boucle || gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.boucle === gl.MIRRORED_REPEAT ? o.boucle : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (o.mip) {
      gl.generateMipmap(gl.TEXTURE_2D); var x = o.net && gl.getExtension("EXT_texture_filter_anisotropic");
      if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    }
    return t;
  }
  function cible(l, h) {
    var t = texture({ l: l, h: h, f: flottant ? gl.RGBA16F : gl.RGBA8, ty: flottant ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE }), f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t: t, f: f, l: l, h: h, ok: gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE };
  }

  /* ---------- Les lettres : une grande planche avec les 52 « je t'aime » ---------- */
  var F = 110, CEL = 168, BASE = 118, MARGE = 16, ESPACE = 0.24, larg = [], planche;
  function dessinerPlanche() {
    var LA = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)), c = toile2d(LA, 8), x = c.getContext("2d");
    var police = "800 " + F + 'px "Nunito", system-ui, "Noto Sans", sans-serif'; x.font = police;
    var px = 0, py = 0, cases = [], i;
    larg = LANGUES.map(function (t) { return x.measureText(t).width / F; });
    for (i = 0; i < NL; i++) { var w = Math.ceil(larg[i] * F) + 2 * MARGE; if (px + w > LA) { px = 0; py += CEL; } cases.push([px, py, w]); px += w; }
    var ha = py + CEL; c.height = ha; x = c.getContext("2d", { willReadFrequently: true });
    x.font = police; x.fillStyle = "#fff"; x.textBaseline = "alphabetic"; x.textAlign = "left"; x.direction = "ltr";
    LANGUES.forEach(function (t, k) { x.fillText(t, cases[k][0] + MARGE, cases[k][1] + BASE); });
    var d = x.getImageData(0, 0, LA, ha).data, r = new Uint8Array(LA * ha); for (i = 0; i < r.length; i++) r[i] = d[i * 4 + 3];
    var u = new Float32Array(NL * 4); cases.forEach(function (q, k) { u.set([q[0] / LA, q[1] / ha, (q[0] + q[2]) / LA, (q[1] + CEL) / ha], k * 4); });
    planche = { l: LA, h: ha, d: r, u: u, em: [LA / F, ha / F] };
  }

  /* ---------- La place de chaque mot ---------- */
  var motsCoeur, motsElle, CORPS_COEUR = 0.082, corpsElle, niveau;
  function remplir(L, corps, rnd, poser) {                            // des mots au hasard, étirés d'un rien pour finir pile au bord
    var s = 0, l = []; while (true) { var k = rnd() < 0.3 ? 0 : 1 + Math.floor(rnd() * (NL - 1)), w = (larg[k] + ESPACE) * corps; if (l.length && s + w * 0.5 > L) break; l.push(k); s += w; if (s >= L) break; }
    var e = borne(L / s, 0.55, 1.25), q = (L - s * e) / 2; l.forEach(function (k) { var w = (larg[k] + ESPACE) * corps * e; poser(q + w / 2, e, k); q += w; });
  }
  function ranger(l) {
    var n = l.length, r = { n: n, pos: new Float32Array(n * 4), norm: new Float32Array(n * 4), has: new Float32Array(n * 4), lang: new Float32Array(n) }, rnd = hasardDe(1704);
    l.forEach(function (m, i) { r.pos.set(m.p, i * 4); r.norm.set(m.n, i * 4); r.has.set([rnd(), rnd(), rnd(), rnd()], i * 4); r.lang[i] = m.k; }); return r;
  }
  function composerCoeur() {
    // La surface : (x² + 9/4 y² + z² - 1)³ = z³ (x² + 9/80 y²)
    var rnd = hasardDe(14), l = [], h = CORPS_COEUR * 1.24, z, x, c;
    function g(x, Y, z) { var b = x * x + z * z - 1 + 2.25 * Y; return b * b * b - z * z * z * (x * x + 0.1125 * Y); }
    function epaisseur(x, z) { if (g(x, 0, z) >= 0) return -1; var a = 0.74, b, i; while (a > 0 && g(x, a, z) >= 0) a -= 0.02; a = Math.max(0, a); b = a + 0.02; for (i = 0; i < 16; i++) { var m = (a + b) / 2; if (g(x, m, z) < 0) a = m; else b = m; } return Math.sqrt(a); }
    for (z = 1.21; z > -0.97; z -= h) {
      var seg = [], cur = null; for (x = -1.2; x <= 1.2; x += 0.006) { var y = epaisseur(x, z); if (y >= 0) { if (!cur) seg.push(cur = []); cur.push([x, y]); } else cur = null; }
      seg.forEach(function (s) {
        var arc = [0], i; for (i = 1; i < s.length; i++) arc.push(arc[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]));
        for (c = 1; c >= -1; c -= 2) remplir(arc[arc.length - 1], CORPS_COEUR, rnd, function (a, e, k) {
          function sur(a) { var j = 1; while (j < arc.length - 1 && arc[j] < a) j++; var q = part(a, arc[j - 1], arc[j]); return [mix(s[j - 1][0], s[j][0], q), mix(s[j - 1][1], s[j][1], q)]; }
          var dl = larg[k] * CORPS_COEUR * e / 2, m = sur(a), g = sur(a - dl), d = sur(a + dl), X = m[0], y = m[1], b = X * X + z * z - 1 + 2.25 * y * y, z3 = z * z * z, dx = d[0] - g[0], dy = (d[1] - g[1]) * c, co = Math.hypot(dx, dy) || 1e-3;
          l.push({ p: [mix(X, (g[0] + d[0]) / 2, 0.8), z - 0.12, mix(y, (g[1] + d[1]) / 2, 0.8) * c, e * borne(co / (2 * dl), 0.3, 1)], n: [6 * X * b * b - 2 * X * z3, 6 * z * b * b - 3 * z * z * (X * X + 0.1125 * y * y), (13.5 * y * b * b - 0.225 * y * z3) * c + 1e-5 * c, Math.atan2(dy, dx)], k: k });
        });
      });
    }
    motsCoeur = ranger(l); var ys = l.map(function (m) { return m.p[1]; }).sort(function (a, b) { return a - b; });
    niveau = function (q) { return q <= 0 ? -1.5 : q >= 1 ? 1.6 : ys[Math.floor(q * ys.length)] + h * 0.5; };
  }
  function composerElle() {
    var E = M.elle, n = E.lignes.length, pas = (E.y1 - E.y0) / n, rnd = hasardDe(27), l = [], cx = P.elle.coeur[0], cy = P.elle.coeur[1]; corpsElle = pas / 1.2;
    E.lignes.forEach(function (r, i) { var y = E.y0 + (i + 0.5) * pas; for (var j = 0; j + 1 < r.length; j += 2) { var a = r[j] / 2000, b = r[j + 1] / 2000; if (b - a > corpsElle * 1.2) remplir(b - a, corpsElle, rnd, function (x, e, k) { var d = Math.hypot(a + x - cx, y - cy); l.push({ p: [a + x, y, e, 0], n: [T.moi + 0.55 + 2.3 * Math.pow(d / 0.85, 0.85) + rnd() * 0.5, 0, 0, 0], k: k }); }); } });
    motsElle = ranger(l);
  }

  /* ---------- Le monde : chacun debout sur le suivant ---------- */
  var W = { baleine: { x: 0, y: 0, L: TAILLE.baleine } };
  FIG.slice(1).forEach(function (id, i) { var d = W[FIG[i]], p = PILE[id], L = TAILLE[id]; W[id] = { x: d.x + p[2] * d.L - p[0] * L, y: d.y - p[3] * d.L + p[1] * L, L: L }; });
  (function () { var l = W.lui, dx = l.x + P.lui.coeur[0] * l.L, dy = l.y - P.lui.coeur[1] * l.L; FIG.forEach(function (id) { W[id].x -= dx; W[id].y -= dy; }); W.elle = W.lui; })();   // son cœur est au centre du monde
  function lieu(id, u, v) { return [W[id].x + u * W[id].L, W[id].y - v * W[id].L]; }
  function coeurDe(id) { return lieu(id, P[id].coeur[0], P[id].coeur[1]); }
  function solDe(id) { return id === "baleine" ? W.baleine.y - MER * W.baleine.L : lieu(id, 0, PILE[id][1])[1]; }
  var SOMMET = lieu("musaraigne", 0, 0.0)[1];

  /* ---------- Les battements ---------- */
  var RYTHME = {}; ETAPES.forEach(function (e) { RYTHME[e.id] = { t: e.id === "baleine" ? T.coup : e.t, p: 60 / e.bpm }; });
  var COUPS = [77, 204, 710, 4011, 4303];                             // son cœur à lui, quand elle arrive
  function bpmMoi(t) { var x = borne(t - T.moi, 0, 3.999), i = Math.floor(x); return COUPS[i] * Math.pow(COUPS[i + 1] / COUPS[i], x - i); }
  var PHASE = (function () { var n = 4 * 960, r = new Float32Array(n + 1), s = 0; for (var i = 1; i <= n; i++) { s += bpmMoi(T.moi + (i - 0.5) / 960) / 60 / 960; r[i] = s; } return r; })();
  var PHASET = (function () { var n = 4 * 960, r = new Float32Array(n + 1), s = 0; for (var i = 1; i <= n; i++) { s += Math.min(1500, bpmMoi(T.moi + (i - 0.5) / 960)) / 60 / 960; r[i] = s; } return r; })();
  function phaseTrace(t) { var x = borne(t - T.moi, 0, 4) * 960, i = Math.min(4 * 960 - 1, Math.floor(x)); return mix(PHASET[i], PHASET[i + 1], x - i); }
  function phaseMoi(t) { var x = borne(t - T.moi, 0, 4) * 960, i = Math.min(4 * 960 - 1, Math.floor(x)); return mix(PHASE[i], PHASE[i + 1], x - i); }
  // Un battement : « boum », puis un petit « boum ». Au-delà de 3 par seconde la lumière ne clignote plus : le cœur vibre.
  function pouls(ph, p, t) {
    var s = (ph - Math.floor(ph)) * p;
    if (p > 0.4) {
      var a = lisse(s / 0.04) * Math.exp(-s * (p > 5 ? 1.5 : 4.6)), b = p > 0.8 && s > 0.26 ? 0.36 * lisse((s - 0.26) / 0.04) * Math.exp(-(s - 0.26) * 6.5) : 0, d = p > 5 ? 3.2 : Math.min(0.95, p * 0.95);
      return { b: a + b, e: 1 + 0.17 * (a + b), o: s / d * 1.15, oa: Math.max(0, 1 - s / d) };
    }
    var v = lisse((0.4 - p) / 0.32), am = p > 0.2 ? 0.16 : 0.05;
    return { b: 0.62 + am * Math.cos(6.2832 * ph) + 0.09 * Math.sin(t * 7.3), e: 1.05 + (0.075 - 0.030 * v) * Math.cos(6.2832 * ph) + 0.018 * Math.sin(t * 11), o: 0, oa: -1 };
  }
  // Le tracé : P, QRS, T. Quand ça va trop vite, il se resserre.
  function onde(ph, p) {
    var f = ph - Math.floor(ph), s = (f < 0.62 ? f : f - 1) * p, k = Math.min(1, p / 0.62), x = s / k, v = lisse((0.30 - p) / 0.20);
    function g(c, l) { var u = (x - c) / l; return Math.exp(-u * u); }
    var n = v < 1 ? g(0, 0.013) * 1.05 - 0.15 * g(-0.034, 0.012) - 0.30 * g(0.036, 0.014) + 0.11 * g(-0.16, 0.030) + 0.24 * g(0.23, 0.048) : 0;
    return v > 0 ? mix(n, Math.pow(0.5 + 0.5 * Math.cos(6.2832 * f), 2.2) * 1.15 - 0.42, v) : n;
  }
  function folie(t) {                                                  // le tracé d'un cœur qui ne sait plus où il en est
    var a = 0.45 + 0.55 * Math.abs(Math.sin(t * 2.1 + Math.sin(t * 0.7) * 2)); return a * (0.52 * Math.sin(t * 34 + 2.2 * Math.sin(t * 5.3)) + 0.34 * Math.sin(t * 57 + 1.7 * Math.sin(t * 8.1)) + 0.22 * Math.sin(t * 21));
  }
  function couleurMoi(b) { return mix3(ROUGE, OR, lisse(Math.log(b / 90) / Math.log(4011 / 90))); }
  function traceFilm(t) {                                             // [hauteur, couleur] à l'instant t du film
    if (t < ETAPES[0].t) return [0, ETAPES[0].c];
    if (t >= T.eclat) return [folie(t), [1, 0.60, 0.62]];
    if (t >= T.moi) { var b = bpmMoi(t); return [onde(phaseTrace(t), 60 / Math.min(1500, b)), couleurMoi(b)]; }
    var i = ETAPES.length - 1; while (ETAPES[i].t > t) i--; var r = RYTHME[ETAPES[i].id], ph = (t - r.t) / r.p; return [ph < -0.5 && r.p > 5 ? 0 : onde(ph, r.p), ETAPES[i].c];
  }

  /* ---------- Mise en place de la carte graphique ---------- */
  var prog = {}, tex = {}, vao = {}, tampon = {}, flottant, cibles, images = {}, NE = 1700, NMAX = 420, NT = 520, echelle = 1;
  var COINS = new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), COINS2 = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
  function attribut(l, d, n, div, dyn) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(l, div); return b; }
  function tableau(f) { var v = gl.createVertexArray(); gl.bindVertexArray(v); f(); gl.bindVertexArray(null); return v; }
  function lettres(m) { return tableau(function () { attribut(0, COINS, 2, 0); attribut(1, m.pos, 4, 1); attribut(2, m.norm, 4, 1); attribut(3, m.has, 4, 1); attribut(4, m.lang, 1, 1); }); }
  function installer() {
    flottant = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
    prog.ciel = programme(VS_PLEIN, FS_CIEL); prog.etoiles = programme(VS_ETOILES, FS_ETOILES); prog.nuages = programme(VS_PLEIN, FS_NUAGES); prog.mots = programme(VS_MOTS, FS_MOTS); prog.lueurs = programme(VS_LUEURS, FS_LUEURS);
    prog.bete = programme(VS_FIGURE, FS_BETE); prog.verre = programme(VS_FIGURE, FS_VERRE); prog.trace = programme(VS_TRACE, FS_TRACE); prog.coeur3d = programme(VS_PLEIN, FS_COEUR3D);
    prog.baisse = programme(VS_PLEIN, FS_BAISSE); prog.monte = programme(VS_PLEIN, FS_MONTE); prog.final = programme(VS_PLEIN, FS_FINAL);
    tex.mots = texture({ l: planche.l, h: planche.h, d: planche.d, f: gl.R8, ff: gl.RED, mip: true, net: true });
    tex.lune = texture({ img: images.lune, gris: true, mip: true }); tex.coeur = texture({ img: images.coeur, gris: true, mip: true }); tex.nuages = texture({ img: images.nuages, gris: true, mip: true, boucle: gl.REPEAT });
    vao.vide = gl.createVertexArray(); vao.coeur = lettres(motsCoeur); vao.elle = lettres(motsElle);
    var rnd = hasardDe(78), e = new Float32Array(NE * 4), c = new Float32Array(NE * 4);
    for (var i = 0; i < NE; i++) { e.set([(rnd() - 0.5) * 3.4, (rnd() - 0.5) * 3.4, rnd(), rnd()], i * 4); c.set([rnd(), rnd(), rnd(), 0], i * 4); }
    vao.etoiles = tableau(function () { attribut(0, COINS2, 2, 0); attribut(1, e, 4, 1); attribut(2, c, 4, 1); });
    tampon.lueurs = new Float32Array(NMAX * 12); tampon.trace = new Float32Array(NT * 2 * 8);
    vao.lueurs = tableau(function () { attribut(0, COINS2, 2, 0); tampon.bl = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tampon.bl); gl.bufferData(gl.ARRAY_BUFFER, tampon.lueurs.byteLength, gl.DYNAMIC_DRAW); for (var j = 0; j < 3; j++) { gl.enableVertexAttribArray(j + 1); gl.vertexAttribPointer(j + 1, 4, gl.FLOAT, false, 48, j * 16); gl.vertexAttribDivisor(j + 1, 1); } });
    vao.trace = tableau(function () { tampon.bt = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tampon.bt); gl.bufferData(gl.ARRAY_BUFFER, tampon.trace.byteLength, gl.DYNAMIC_DRAW); for (var j = 0; j < 2; j++) { gl.enableVertexAttribArray(j); gl.vertexAttribPointer(j, 4, gl.FLOAT, false, 32, j * 16); } });
    var p = programme(VS_PLEIN, FS_NEBULEUSE), f8 = flottant; flottant = false; var n = cible(512, 512); flottant = f8;                 // la nébuleuse est peinte une seule fois
    gl.bindVertexArray(vao.vide); gl.viewport(0, 0, 512, 512); gl.disable(gl.BLEND); gl.useProgram(p.p); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteProgram(p.p); tex.neb = n.t;
    gl.bindTexture(gl.TEXTURE_2D, n.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    cibles = null; tailler();
  }
  function installerFigure(id) { tex[id] = texture({ img: images[id], gris: id !== "teintes", mip: id !== "teintes" }); }

  /* ---------- Cadrage selon l'écran ---------- */
  var vw, vh, Z = {}, cles, clesFin;
  function mesurer() {
    vw = innerWidth; vh = innerHeight;
    var couche = vw > vh && vh <= 520, g = couche ? vw * 0.42 : 0, l = vw - g, et = $("etiquette").getBoundingClientRect(), fi = $("finale").getBoundingClientRect(), pied = $("pied").getBoundingClientRect(); Z.couche = couche;
    Z.cx = g + l / 2; Z.l = Math.min(l * 0.9, vh * 1.15); Z.px = Z.cx; Z.py = vh * 0.6;                     // le point fixe de la caméra
    Z.ecgX = et.left + et.width / 2; Z.ecgL = Math.min(et.width * 0.62, 380); Z.ecgA = borne(vh * 0.026, 12, 26); Z.ecgY = Math.max(et.bottom, fi.bottom) + Z.ecgA * 1.25;
    Z.haut = couche ? vh * 0.05 : Z.ecgY + Z.ecgA * 1.1; Z.pied = couche ? vh : pied.top; Z.aide = pied.top;
    Z.luneR = Math.min(l * 0.105, vh * 0.062) * (couche ? 1.5 : 1); Z.luneX = couche ? vw - Z.luneR * 1.5 : Math.min(vw - Z.luneR * 1.75, Z.cx + vh * 0.42); Z.luneFin = couche ? vh * 0.2 : Math.max(vh * 0.335, Z.haut + Z.luneR * 0.75);
    // Accueil
    Z.coeurE = Math.min(l * 0.29, vh * 0.152); Z.coeurY = couche ? vh * 0.46 : vh * 0.505;
    if ($("verrou")) Z.monte = couche ? 0 : Math.max(0, Z.coeurY - ($("verrou").offsetTop + 26) / 2);      // de combien, quand le code est là
    poserLune();
    var b = $("coeur").style; b.left = Z.cx + "px"; b.top = Z.coeurY + "px"; b.width = b.height = Z.coeurE * 2.5 + "px";
    if (!couche) { $("pour").style.top = $("titre").getBoundingClientRect().bottom - 2 + "px"; $("invite").style.top = Z.coeurY + Z.coeurE * 1.12 + vh * 0.055 + "px"; $("invite").style.bottom = ""; }
    else { $("pour").style.top = $("titre").getBoundingClientRect().bottom + "px"; $("invite").style.top = $("titre").getBoundingClientRect().bottom + 52 + "px"; }
    tracerCamera(); tailler();
  }
  function poserLune() { Z.luneY = veille.place >= 1 ? Z.luneFin : Math.max(Z.luneR * 1.35, Z.luneFin - (Z.monte || 0) * (1 - soyeux(veille.place))); }
  function tailler() {
    if (!prog.final) return;
    var px = borne(window.devicePixelRatio || 1, 1.5, 3) * echelle, l = Math.max(2, Math.round(vw * px)), h = Math.max(2, Math.round(vh * px));
    if (cibles && cibles.l === l && cibles.h === h) return;
    if (cibles) cibles.tout.forEach(function (c) { gl.deleteTexture(c.t); gl.deleteFramebuffer(c.f); });
    toile.width = l; toile.height = h;
    var s = cible(l, h); if (!s.ok && flottant) { flottant = false; s = cible(l, h); }
    cibles = { l: l, h: h, px: px, scene: s, flous: [], tout: [s] };
    for (var i = 0, a = l, b = h; i < 5; i++) { a = Math.max(2, a >> (i ? 1 : 2)); b = Math.max(2, b >> (i ? 1 : 2)); var c = cible(a, b); cibles.flous.push(c); cibles.tout.push(c); }
  }

  /* ---------- Caméra : un point du monde sous le point fixe de l'écran, et la hauteur de monde visible ---------- */
  function vise(p, sx, sy, e) { return { h: vh / e, x: p[0] - (sx - Z.px) / e, y: p[1] + (sy - Z.py) / e }; }
  function cadre(id) {                                                // l'animal posé sur ses nuages, toute la tour au-dessus de lui
    var p = P[id], L = W[id].L, u0 = -p.ox / p.e, u1 = (p.l - p.ox) / p.e, bas = vh * (Z.couche ? (id === "baleine" ? 0.60 : 0.80) : { musaraigne: 0.685, colibri: 0.71, lui: 0.905, elephant: 0.745, baleine: 0.60 }[id] || 0.735), sol = solDe(id);
    var e = id === "baleine" ? Math.min((Z.couche ? vw * 0.6 : vw) * 0.97, vh * 1.35) / ((u1 - u0) * L) : Math.min(Z.l * ({ lui: 9, elephant: 0.92, musaraigne: 1.02, colibri: 0.92 }[id] || 0.86) / ((u1 - u0) * L), (bas - Z.haut) / (SOMMET - sol + (id === "lapin" ? 0.6 : 0)));
    return vise([W[id].x + (u0 + u1) / 2 * L, sol], Z.cx, bas, e);
  }
  function cadreCouple(k) {                                           // tous les deux ; k > 1 : plus près
    var L = W.lui.L, bas = Z.couche ? vh * 0.9 : Math.min(vh * 0.845, Z.pied - vh * 0.02), sol = solDe("lui"), e = Math.min(Z.l * 1.02 / (1.13 * L), (bas - Z.haut) / (SOMMET - sol));
    var c = vise([W.lui.x + 0.55 * L, sol], Z.cx, bas, e); if (k && k !== 1) { var f = lieu("lui", 0.39, 0.32), sy = Math.max(vh * 0.6, Z.haut + (SOMMET - f[1]) * e * k); c = vise(f, Z.cx, sy, e * k); }
    return c;
  }
  function pres(c, k) { return { h: c.h / k, x: c.x, y: c.y }; }
  // Courbe douce qui passe par toutes les étapes sans dépasser (cubique monotone)
  function courbe(ts, vs) {
    var n = ts.length, d = [], m = [], i;
    for (i = 0; i < n - 1; i++) d.push((vs[i + 1] - vs[i]) / (ts[i + 1] - ts[i]));
    for (i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
    return function (t) {
      if (t <= ts[0]) return vs[0]; if (t >= ts[n - 1]) return vs[n - 1];
      var i = 0; while (t > ts[i + 1]) i++;
      var h = ts[i + 1] - ts[i], s = (t - ts[i]) / h, s2 = s * s, s3 = s2 * s;
      return (2 * s3 - 3 * s2 + 1) * vs[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * vs[i + 1] + (s3 - s2) * h * m[i + 1];
    };
  }
  function voie(k) { return { k: k, f: courbe(k.map(function (a) { return a[0]; }), k.map(function (a) { return Math.log(a[1].h); })) }; }
  function tracerCamera() {
    var k = [], n = ETAPES.length, c0 = coeurDe("musaraigne"), r0 = P.musaraigne.taille * W.musaraigne.L * 1.14;
    k.push([0.95, vise(c0, Z.cx, Z.coeurY, Z.coeurE * 3.1 / r0)], [1.35, vise(c0, Z.cx, Z.coeurY, Z.coeurE * 2.2 / r0)]);
    ETAPES.forEach(function (e, i) { var c = cadre(e.id); k.push([e.t + (i ? 1.0 : 0.75), c]); if (i < n - 1) k.push([ETAPES[i + 1].t - 0.4, pres(c, 1.05)]); });
    k.push([T.moi - 0.15, pres(k[k.length - 1][1], 1.04)], [T.moi + 1.35, cadreCouple(1)], [T.eclat, cadreCouple(1.42)]);
    Z.fin = cadreCouple(1); Z.large = cadre("baleine").h * 1.15; cles = voie(k); clesFin = voie([[T.eclat, cadreCouple(1.22)], [T.eclat + 3.2, Z.fin], [T.eclat + 4, Z.fin]]);
  }
  function camera(t) {
    var v = t < T.eclat ? cles : clesFin, k = v.k, i = 0, h = Math.exp(v.f(t)); while (i < k.length - 2 && t > k[i + 1][0]) i++;
    var a = k[i], b = k[i + 1], p = lisse(part(t, a[0], b[0])); if (Math.abs(Math.log(b[1].h / a[1].h)) > 0.12) p = borne((h - a[1].h) / (b[1].h - a[1].h), 0, 1);
    return { h: h, x: mix(a[1].x, b[1].x, p), y: mix(a[1].y, b[1].y, p) };
  }

  /* ---------- Le film : tout dépend du seul temps t ---------- */
  var vue = { libre: false, h: 1, x: 0, y: 0 }, incl = { x: 0, y: 0, vx: 0, vy: 0 }, proche = 0, bpmVif = 77, phaseVive = 0, phaseTr = 0, gerbes = [], pres1 = null;
  function fondu(t, a, b, c, d) { return lisse(part(t, a, b)) * (1 - lisse(part(t, c, d))); }
  function scene(t, amb) {
    var fin = t >= T.eclat, c = vue.libre ? { h: vue.h, x: vue.x, y: vue.y } : camera(t), S = { t: t, amb: amb, fin: fin }, i, id;
    if (!vue.libre && !doux) { c.x += c.h * (0.0045 * Math.sin(amb * 0.37) - 0.035 * incl.x); c.y += c.h * (0.0035 * Math.sin(amb * 0.29 + 1) + 0.025 * incl.y); }
    var sc = t - T.coup; if (sc > 0 && sc < 2.2 && !fin) { c.x += c.h * 0.003 * Math.sin(sc * 37) * Math.exp(-sc * 3); c.y += c.h * 0.004 * Math.cos(sc * 31) * Math.exp(-sc * 3); }
    var se = t - T.eclat; if (se > 0 && se < 1.2) { c.x += c.h * 0.006 * Math.sin(se * 47) * Math.exp(-se * 5); c.y += c.h * 0.006 * Math.cos(se * 41) * Math.exp(-se * 5); }
    S.c = c; S.e = vh / c.h; S.X = function (x) { return Z.px + (x - c.x) * S.e; }; S.Y = function (y) { return Z.py - (y - c.y) * S.e; };
    // L'heure qu'il est dans le ciel : nuit, violet, mer, puis rose
    var lh = Math.log(c.h), vi = lisse((lh - Math.log(48)) / 1.35), me = lisse((lh - Math.log(270)) / 1.1), ro = fin ? 1 : 0, dore = lisse(part(t, T.moi + 0.2, T.moi + 2.4)) * (1 - ro);
    var haut = mix3(mix3([0.030, 0.036, 0.112], [0.086, 0.070, 0.205], vi), [0.105, 0.085, 0.235], me), bas = mix3(mix3([0.090, 0.105, 0.275], [0.330, 0.200, 0.440], vi), [0.520, 0.285, 0.530], me);
    S.haut = mix3(haut, [0.165, 0.055, 0.205], ro); S.bas = mix3(mix3(bas, [0.26, 0.15, 0.30], dore * 0.6), [0.620, 0.205, 0.430], ro);
    S.amb3 = mix3(mix3([0.31, 0.37, 0.63], [0.40, 0.36, 0.64], vi), [0.60, 0.34, 0.58], ro); S.lune3 = mix3([0.80, 0.88, 1.12], [1.0, 0.80, 0.98], ro); S.dos = mix(1, 0.42, lisse((Math.log(150) - lh) / 0.8)); S.haut2 = lisse((lh - Math.log(16)) / 0.9);
    S.clair = mix3([0.47, 0.51, 0.80], [0.58, 0.45, 0.76], vi); S.ombre = mix3([0.040, 0.047, 0.135], [0.095, 0.070, 0.200], vi); S.violet = vi; S.mer = me;
    // Où en est chaque cœur
    var et = -1; for (i = 0; i < ETAPES.length; i++) if (t >= ETAPES[i].t) et = i; if (t >= T.moi) et = 8; S.etape = et; S.p = {}; S.g = {}; S.cc = {}; S.vis = { elle: 1 };
    ETAPES.forEach(function (E, j) {
      var r = RYTHME[E.id], ph = (t - r.t) / r.p, q = ph < 0 && r.p > 5 ? { b: 0, e: 1, o: 0, oa: 0 } : pouls(ph, r.p, t), g = j === et ? mix(0.4, 1, lisse(part(t, E.t - 0.3, E.t + 0.5))) : j < et ? mix(1, 0.52, lisse(part(t, ETAPES[Math.min(7, j + 1)].t, ETAPES[Math.min(7, j + 1)].t + 0.8))) : 0.30;
      if (pres1 !== null && vue.libre) g = mix(0.5, 1, pres1 === E.id ? 1 : 0);
      S.p[E.id] = q; S.g[E.id] = g; S.cc[E.id] = j ? E.c : mix3([1, 0.34, 0.20], E.c, lisse(part(t, 1.35, 2.3))); S.vis[E.id] = fin || j <= et ? 1 : j ? lisse(part(t, E.t - 0.6, E.t - 0.1)) : lisse(part(t, 0.95, 1.12));
    });
    if (t >= T.moi) {
      if (fin) { var k = proche, l = pouls((t - T.eclat) / 0.5, 0.5, t), v = pouls(phaseVive, 60 / bpmVif, t); S.p.lui = { b: mix(l.b, v.b, k), e: mix(l.e * 1.06, v.e * (1.06 + 0.30 * k), k), o: l.o, oa: l.oa }; S.cc.lui = mix3([1, 0.30, 0.38], couleurMoi(bpmVif), k); }
      else { var bm = bpmMoi(t); S.p.lui = pouls(phaseMoi(t), 60 / bm, t); S.p.lui.e *= 1 + 0.10 * lisse(part(t, T.moi + 1, T.eclat)); S.cc.lui = couleurMoi(bm); }
      S.g.lui = 1.15;
    }
    S.venue = part(t, T.moi + 0.35, T.moi + 2.9); S.dore = lisse(part(t, T.moi + 0.6, T.moi + 2.6));
    S.lueur = lueurAutour(S, t); S.haloLune = (0.96 + 0.05 * Math.sin(amb * 0.6)) * (1 - 0.18 * lisse(part(t, T.venue, T.moi + 2))) + 0.9 * Math.exp(-Math.pow((t - T.etoile) / 0.35, 2));
    S.flash = se >= 0 && se < 1.6 ? [1, 0.62, 0.66, (doux ? 0 : 1.5) * Math.exp(-se * 5)] : t < 2 ? [1, 0.66, 0.30, 0.75 * Math.exp(-Math.pow((t - 1.12) / 0.17, 2))] : [1, 0.80, 0.56, 0.09 * Math.exp(-Math.pow((t - T.venue - 0.05) / 0.15, 2))];
    S.eclat = 0.66 + 0.12 * (S.p.lui ? S.p.lui.b : 0) * (fin ? 1 : 0) + (se > 0 ? 0.5 * Math.exp(-se * 1.6) : 0);
    return S;
  }
  function lueurAutour(S, t) {
    var L = lieu("lui", 0.40, 0.45), x = S.X(L[0]), y = S.Y(L[1]), a = vw / vh, r = Math.max(0.05, 24 * S.e / vh * 1.7), f = S.fin ? 0.25 + 0.07 * S.p.lui.b : 0.24 * S.dore + 0.9 * Math.exp(-Math.pow((t - T.venue - 0.15) / 0.4, 2));
    return { p: [(x / vw * 2 - 1) * a, 1 - y / vh * 2, r, f], c: S.fin ? [1.0, 0.46, 0.58] : [1.0, 0.66, 0.40] };
  }
  function meteores(amb) {
    var r = new Float32Array(8); if (doux) return r;
    for (var i = 0; i < 2; i++) {
      var per = i ? 11.3 : 7.7, n = Math.floor(amb / per + i * 0.37), u = (amb / per + i * 0.37 - n) * per / 0.95, h = hasardDe(n * 31 + i * 977);
      if (u > 1) continue; var a = -0.5 - h() * 0.5; if (h() < 0.5) a = -Math.PI - a; var x = (h() - 0.5) * 1.6, y = 0.95 - h() * 0.6, l = 0.75 + h() * 0.5;
      r.set([x + Math.cos(a) * u * l * vh / vw, y + Math.sin(a) * u * l, a, Math.sin(Math.PI * Math.min(1, u)) * 0.8], i * 4);
    }
    return r;
  }

  /* ---------- Dessin ---------- */
  function nx(x) { return x / vw * 2 - 1; } function ny(y) { return 1 - y / vh * 2; }
  function figure(id, S) {
    var p = P[id], w = W[id], k = S.e * w.L / p.e, x = S.X(w.x) - p.ox * k, y = S.Y(w.y) - p.oy * k, l = p.l * k, h = p.h * k; if (x > vw || x + l < 0 || y > vh || y + h < 0 || l < 3 || !tex[id] || S.vis[id] < 0.004) return;
    var verre = id === "lui" || id === "elle", pr = verre ? prog.verre : prog.bete, q = id === "elle" ? { b: S.p.lui.b * 0.8, e: 1, o: S.p.lui.o, oa: S.p.lui.oa * 0.6 } : S.p[id], R = p.taille * w.L * S.e * 1.32 * q.e;
    gl.useProgram(pr.p);
    regler(pr, { uBoite: [nx(x), ny(y), nx(x + l), ny(y + h)], tB: [0, tex[id]], tCoeur: [1, tex.coeur], tNeb: [2, tex.neb], uPl: [p.c, 4 / p.c, p.l, p.h], uRep: [p.ox, p.oy, p.e], uLod: Math.max(0, Math.log2(1 / (k * cibles.px))), uLodC: borne(Math.log2(128 / (R * cibles.px)), 0, 6), uT: S.amb % 1000, uB: q.b, uG: id === "elle" ? 0.55 : S.g[id], uCC: id === "elle" ? [1, 0.80, 0.50] : S.cc[id], uCoeur: [p.coeur[0], p.coeur[1], p.taille, id === "elle" ? 0.0001 : q.e], uOnde: [q.o, q.oa], uRm: id === "lui" ? 0.9 : id === "elle" ? 0.85 : 0.52, uVis: S.vis[id] });
    if (verre) {
      var elle = id === "elle", loin = lisse((Math.log(S.c.h) - Math.log(120)) / 1.2), pr0 = lisse((Math.log(11) - Math.log(S.c.h)) / 1.3);
      regler(pr, elle ? { uBord: [1.22, 0.96, 0.58], uCorps: [0.92, 0.60, 0.27], uDoree: [0, 0, 0], uReg: [S.fin ? 0.84 : 0.66, 0, S.venue, 1.1], uVent: doux ? 0 : 1 } : { uBord: mix3([0.52, 0.90, 1.26], [0.80, 1.0, 1.2], loin), uCorps: S.fin ? [0.16, 0.36, 0.72] : [0.13, 0.28, 0.54], uDoree: [0.50 * S.dore, 0.32 * S.dore, 0.14 * S.dore], uReg: [S.fin ? 0.80 : 0.66, 0.42, 1, 1.0], uVent: 0 });
      if (elle) regler(pr, { uCorps: mix3([0.92, 0.60, 0.27], [0.17, 0.095, 0.075], pr0), uBord: mix3([1.22, 0.96, 0.58], [0.30, 0.21, 0.13], pr0), uReg: [mix(S.fin ? 0.84 : 0.66, 0.97, pr0), 0, S.venue, 1.1 * (1 - pr0)], uCC: mix3([1, 0.80, 0.50], [0.35, 0.22, 0.13], pr0) });                 // de près, on laisse la place aux mots
    } else regler(pr, { tTeintes: [3, tex.teintes], uTeinte: p.teinte, uAmb: id === "baleine" ? [0.30, 0.44, 0.66] : id === "elephant" ? S.amb3 : S.amb3.map(function (v) { return v * (1 + 1.1 * S.haut2); }), uLuneC: S.lune3.map(function (v) { return v * ({ elephant: S.dos, baleine: 0.8 * S.dos, musaraigne: 0.78 + 0.4 * S.haut2 }[id] || 1 + 0.35 * S.haut2); }), uEau: [0.020, 0.110, 0.200], uMer: [id === "baleine" ? MER : 0, 0, 0, 0], uDoree: [1, 0.62, 0.40, id === "baleine" ? 0 : (S.fin ? 0.18 : 0.20 * S.dore) * (id === "elephant" ? S.dos : 1)] });
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  var BANCS = null;
  function bancs(S, i, avant) {                                        // la mer de nuages de l'étape i ; elle s'ouvre pour laisser voir le suivant
    if (i > 6 || S.fin || S.t < 0.95) return; var E = ETAPES[i], av = i === 6 ? 0.55 : 0, di = part(S.t, ETAPES[i + 1].t - 0.55 - av, ETAPES[i + 1].t + 0.65 - av); if (di >= 1) return;
    var e0 = vh / BANCS[i], z = S.e / e0, y = S.Y(solDe(E.id)), x0 = S.X(coeurDe(E.id)[0]), base = vh * 1.22 * z; if (y - base * 0.1 > vh || base < 40) return;
    var q = S.p[E.id], cp = coeurDe(E.id), g = 0.20 * S.g[E.id] * (0.55 + 0.6 * q.b);
    (avant ? [[1, 0.058, 0, 0.012, 1, 0.31], [1.55, 0.056, 0.085, 0.022, 1, 0.77]] : [[0.72, 0.078, -0.045, 0.006, 0.93, 0.13]]).forEach(function (c, j) {
      var W0 = base * c[0], f = avant ? 1 : 0.80; regler(prog.nuages, { uBanc: [i * 0.37 + c[5] + S.amb * c[3] * 0.32 - 0.02 * S.c.x / S.c.h, W0, y - c[1] * W0 + c[2] * vh * z, di], uReg: [c[4], 0.75, Z.luneX, x0], uClair: [S.clair[0] * f, S.clair[1] * f, S.clair[2] * f], uOmbre: S.ombre, uFond: mix3([0.045, 0.050, 0.140], [0.105, 0.075, 0.205], S.violet), uCC: S.cc[E.id], uCoeur: [S.X(cp[0]), y, 0.36 * W[E.id].L * S.e, g * (avant ? 1 : 1.5)], uMerY: -2 }); gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
  }
  var nL = 0;
  function lueur(x, y, r, a, cr, cg, cb, al, ty, p, q) { if (nL >= NMAX || al <= 0.003 || x < -r || x > vw + r || y < -r || y > vh + r) return; tampon.lueurs.set([x, y, r, a, cr, cg, cb, al, ty, p || 0, q || 0, 0], nL++ * 12); }
  function anneau(x, y, r, c, a, ep, plein) { lueur(x, y, r / 0.92, 0, c[0], c[1], c[2], a, 1, borne((ep || 1.1) * 0.92 / r, 0.0015, 0.3), plein || 0); }
  function tracer(S) {                                                // le tracé du cœur : la partie ancienne garde sa couleur
    var t = S.t, n = NT, dt = FENETRE / (n - 1), base = Math.floor(t / dt) * dt, vit = Z.ecgL / FENETRE, x1 = Z.ecgX + Z.ecgL / 2, d = tampon.trace, xs = [], ys = [], cs = [], i, vis = S.trace; if (vis <= 0.003) return;
    for (i = 0; i < n; i++) { var u = i ? base - (i - 1) * dt : t, v = lireTrace(u); xs.push(x1 - (t - u) * vit); ys.push(Z.ecgY - v[0] * Z.ecgA); cs.push(v[1]); }
    var ep = 2.1; for (i = 0; i < n; i++) {
      var a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = xs[b] - xs[a], dy = ys[b] - ys[a], l = Math.hypot(dx, dy) || 1, px = -dy / l * ep, py = dx / l * ep, al = vis * lisse((xs[i] - x1 + Z.ecgL) / (Z.ecgL * 0.45)) * (0.55 + 0.45 * lisse((xs[i] - x1 + Z.ecgL) / Z.ecgL)), c = cs[i];
      d.set([xs[i] + px, ys[i] + py, 1, 0, c[0], c[1], c[2], al, xs[i] - px, ys[i] - py, -1, 0, c[0], c[1], c[2], al], i * 16);
    }
    gl.useProgram(prog.trace.p); gl.bindVertexArray(vao.trace); gl.bindBuffer(gl.ARRAY_BUFFER, tampon.bt); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); regler(prog.trace, { uEcran: [vw, vh] }); gl.blendEquation(gl.MAX); gl.drawArrays(gl.TRIANGLE_STRIP, 0, n * 2); gl.blendEquation(gl.FUNC_ADD);
    var f = cs[0]; lueur(xs[0], ys[0], 13, 0, 0.5 + f[0] * 0.5, 0.5 + f[1] * 0.5, 0.5 + f[2] * 0.5, 1.5 * vis, 0, 0);
  }
  function effets(S) {
    var t = S.t, amb = S.amb, E, i, k, c, x, y, q, r;
    // Un anneau part du cœur à chaque battement
    if (S.etape >= 0 && S.etape < 8) {
      E = ETAPES[S.etape]; c = coeurDe(E.id); x = S.X(c[0]); y = S.Y(c[1]); r = P[E.id].taille * W[E.id].L * S.e; var per = Math.max(60 / E.bpm, 0.5), R = RYTHME[E.id];
      if (E.id === "baleine") { q = t - T.coup; if (q > 0 && q < 4) { anneau(x, y, r + (1 - Math.exp(-q * 1.1)) * vh * 0.62, E.c, 0.85 * Math.exp(-q * 1.15), 1.6, 0.05); if (q > 0.28) anneau(x, y, r + (1 - Math.exp(-(q - 0.28) * 1.1)) * vh * 0.46, E.c, 0.35 * Math.exp(-(q - 0.28) * 1.3), 1.2); } }
      else for (i = 0; i < 3; i++) { q = (t - R.t) / per; k = Math.floor(q) - i; if (k < 0 && i) continue; q = (q - k) * per; if (q >= 0) anneau(x, y, r * 1.25 + (1 - Math.exp(-q * 1.5)) * Math.min(vw, vh) * 0.30, E.c, 0.42 * Math.exp(-q * 2.4) * lisse(part(t, E.t, E.t + 0.4)), 1.1); }
    }
    var cl = coeurDe("lui"); x = S.X(cl[0]); y = S.Y(cl[1]); r = P.lui.taille * W.lui.L * S.e; var hh = 29 * S.e;
    if (t >= T.moi) for (i = 0; i < 4; i++) { var pe = S.fin ? 1 : 0.5, t0 = S.fin ? T.eclat : T.moi; q = (t - t0) / pe; k = Math.floor(q) - i; if (k < 0) continue; q = (q - k) * pe; anneau(x, y, r * 1.5 + (1 - Math.exp(-q * 0.8)) * hh * 0.85, S.fin ? [1, 0.52, 0.58] : S.cc.lui, 0.36 * Math.exp(-q * 1.5), 1.2); }
    // La lumière quitte la lune et descend vers lui
    var a = part(t, T.etoile, T.venue); c = lieu("lui", 0.62, 0.42); var ax = S.X(c[0]), ay = S.Y(c[1]);
    if (a > 0 && t < T.venue + 0.5) {
      var ch = function (u) { u = u * u * (1.6 - 0.6 * u); var bx = Z.luneX - vw * 0.42, by = Z.luneY - vh * 0.035; return [mix(mix(Z.luneX, bx, u), mix(bx, ax, u), u), mix(mix(Z.luneY, by, u), mix(by, ay, u), u)]; };
      for (i = 0; i < 46; i++) { var u = a - i * 0.0105; if (u <= 0) break; q = ch(u); k = 1 - i / 46; lueur(q[0] + (h1(i) - 0.5) * i * 0.28, q[1] + (h1(i + 9) - 0.5) * i * 0.28, (i ? 10 : 30) * k + 2, 0, 1, 0.86, 0.60, (i ? 0.55 : 1.7) * k * (1 - part(t, T.venue, T.venue + 0.12)), 0, i ? 0 : 0.8); }
    }
    q = t - T.venue; if (q > 0 && q < 2) { anneau(ax, ay, 6 + (1 - Math.exp(-q * 2.2)) * Math.min(vw, vh) * 0.30, [1, 0.88, 0.70], 0.9 * Math.exp(-q * 2.4), 1.5, 0.14); lueur(ax, ay, 90 * Math.exp(-q * 1.2), 0, 1, 0.86, 0.64, 1.6 * Math.exp(-q * 2.6), 0, 0.7); }
    q = t - T.eclat; if (q > 0 && q < 3) { anneau(x, y, hh * 0.2 + (1 - Math.exp(-q * 1.4)) * vh * 0.75, [1, 0.80, 0.76], 1.1 * Math.exp(-q * 1.5), 2.6, 0.05); }
    var ym = S.Y(W.baleine.y - MER * W.baleine.L); var vm = lisse(part(t, 32.2, 33.2)); if (ym < vh && vm > 0) {
      for (i = 0; i < 54; i++) { var pf = 0.35 + 0.65 * h1(i * 3.3), hy = (h1(i * 1.9) + amb * 0.010 * pf) % 1; x = ((h1(i * 5.7) + amb * 0.006 * (h1(i) - 0.3) + 1) % 1) * vw; y = ym + (vh * 1.02 - ym) * (1 - hy); lueur(x + 6 * Math.sin(amb * 0.5 + i), y, 1.5 + 3.2 * pf, 0, 0.50, 0.95, 1, vm * 0.42 * pf * Math.sin(Math.PI * hy) * (0.55 + 0.45 * Math.sin(amb * 0.9 + i * 2.1)), 0, 0); }
      for (i = 0; i < 26; i++) { k = (h1(i * 4.7) + h1(i * 9.1) + h1(i * 2.2)) / 1.5 - 1; x = Z.luneX + k * vw * 0.34; lueur(x, ym + 1.5 + 5 * h1(i * 7.9), 5 + 6 * h1(i * 1.1), 0, 1, 0.94, 0.86, vm * 0.60 * Math.pow(0.5 + 0.5 * Math.sin(amb * (0.8 + 1.4 * h1(i * 6.1)) + i * 2.7), 3) * (1 - Math.abs(k)), 0, 0.35); }
    }
    // Poussière d'or autour d'elle, puis les cœurs s'envolent
    if (t > T.moi + 0.8) {
      var ap = lisse(part(t, T.moi + 0.8, T.moi + 2.5)), L = W.lui.L, o = [S.X(W.lui.x), S.Y(W.lui.y)], ec = L * S.e, vis = ap * lisse((Math.log(900) - Math.log(S.c.h)) / 1.2) * lisse((Math.log(S.c.h) - Math.log(4)) / 1.2);
      if (vis > 0) for (i = 0; i < 70; i++) { var v = 5 + 6 * h1(i + 0.5), z = (amb / v + h1(i * 3.1)) % 1, X = 0.62 + (h1(i * 7.7) - 0.5) * 1.15 + 0.05 * Math.sin(amb * 0.7 + i), Y = 1.2 - z * 1.35 + 0.1 * (h1(i * 1.3) - 0.5); lueur(o[0] + X * ec, o[1] + Y * ec, 2.4 + 3.4 * h1(i * 5.3), 0, 1, 0.82, 0.52, vis * 0.75 * Math.sin(Math.PI * z) * (0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(amb * (2 + 3 * h1(i)) + i), 2)), 0, 0); }
    }
    var pasTropPres = lisse((Math.log(S.c.h) - Math.log(17)) / 1.1); if (S.fin && !doux && pasTropPres > 0.01) {      // de près, ils cacheraient les animaux
      var nb = 34 + Math.round(26 * proche); for (i = 0; i < nb; i++) {
        var vie = 4.2 + 2.6 * h1(i * 2.3), z0 = T.eclat + (i < 14 ? 0.02 * i : 0.10 * i), g = (t - z0) / vie, n = Math.floor(g); if (g < 0) continue; g -= n; var s = i + n * 71, an = (h1(s * 1.7) - 0.5) * 2.2, vv = 0.42 + 0.55 * h1(s * 2.9);
        X = (0.16 + 0.26 * h1(s * 4.1)) + Math.sin(an) * vv * (1 - Math.exp(-g * 2.2)) * 1.15 + 0.035 * Math.sin(amb * 1.6 + s); Y = 0.36 - g * vv * 1.45 - 0.12 * (1 - Math.exp(-g * 6)); var ta = (0.020 + 0.034 * Math.pow(h1(s * 6.3), 2)) * ec; k = h1(s * 8.8);
        var hy = o[1] + Y * ec; lueur(o[0] + X * ec, hy, ta * lisse(g / 0.10), 0.35 * Math.sin(amb * 1.3 + s), 1, 0.17 + 0.38 * k, 0.34 + 0.27 * k, pasTropPres * 0.95 * (1 - lisse((g - 0.62) / 0.38)) * (Z.couche ? 1 : lisse((hy - Z.ecgY) / (vh * 0.10))), 2, 0.55 + 0.45 * Math.abs(Math.cos(amb * (0.6 + 0.8 * h1(s)) + s)), 0);
      }
    }
    // Sous son doigt : une gerbe de cœurs
    gerbes = gerbes.filter(function (b) { return amb - b.t < 2.6 && amb >= b.t; });
    gerbes.forEach(function (b) { var d = amb - b.t; anneau(b.x, b.y, 8 + (1 - Math.exp(-d * 3)) * 90, [1, 0.72, 0.66], 0.7 * Math.exp(-d * 3.4), 1.6); for (var i = 0; i < 16; i++) { var s = b.g + i * 3.7, an = i / 16 * 6.283 + h1(s) * 0.5, v = 60 + 95 * h1(s * 1.9), f = 1 - Math.exp(-d * 2.6), k = h1(s * 5.1); lueur(b.x + Math.cos(an) * v * f, b.y + Math.sin(an) * v * f - 46 * d * d * 0.6 - 18 * d, (7 + 11 * h1(s * 3.3)) * lisse(d / 0.12), 0.5 * Math.sin(d * 3 + s), 1, 0.17 + 0.42 * k, 0.34 + 0.28 * k, 1 - lisse((d - 1.3) / 1.2), 2, 0.6 + 0.4 * Math.cos(d * 4 + s), 0); } });
  }
  function accueil(S) {                                               // le cœur écrit, puis la plongée dedans
    var t = S.t, amb = S.amb; if (t >= 1.5) return;
    var bat = Math.max(0, S.batAcc), ec = t < 0.35 ? 0 : 2.6 * Math.pow(part(t, 0.35, 1.5), 1.35), zoom = t < 0.25 ? 1 - 0.07 * lisse(t / 0.25) : 0.93 * Math.exp(2.6 * Math.pow(part(t, 0.25, 1.4), 1.7)), al = 1 - lisse(part(t, 1.10, 1.45)), corps = 1 - lisse(part(t, 0.95, 1.25));
    var y = Z.coeurY - (Z.monte || 0) * (1 - soyeux(veille.place)) + (doux ? 0 : 4 * Math.sin(amb * 0.9)) * (1 - part(t, 0, 0.4)), R = Z.coeurE * zoom, rot = doux ? 0 : 0.36 * Math.sin(amb * 0.55) * (1 - lisse(part(t, 0, 0.7)));
    // le corps du cœur : verre rouge sombre, éclairé de l'intérieur
    nL = 0; lueur(Z.cx, y, R * 3.2, 0, 1, 0.34, 0.22, (0.16 + 0.10 * bat) * corps * mix(0.35, 1, veille.plein), 0, 0);
    var dc = (performance.now() - veille.coup) / 1000; if (dc < 1.8 && !doux) anneau(Z.cx, y, R * (1.15 + 1.5 * (1 - Math.exp(-dc * 1.9))), [1, 0.50, 0.44], 0.62 * Math.exp(-dc * 2.6), 1.7);      // l'onde de chaque chiffre
    envoyerLueurs();
    var place = [Z.cx - vw / 2, vh / 2 - y, R, mix(4.4, 2.2, lisse(part(t, 0.3, 1.3)))], tour3 = [rot, doux ? 0 : 0.05 * Math.sin(amb * 0.41), -1.6 + (amb * 0.55) % 5.2];
    if (corps > 0) { gl.useProgram(prog.coeur3d.p); gl.bindVertexArray(vao.vide); regler(prog.coeur3d, { uC: place, uEcran: [vw, vh], uRot: tour3, uBat: bat, uAlpha: corps, uDedans: 0.28 + 0.62 * bat + 1.6 * part(t, 0.4, 1.2), uPx: cibles.px, uNiv: veille.haut, uVeille: mix(0.62, 1, veille.plein) }); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.useProgram(prog.mots.p); gl.bindVertexArray(vao.coeur);
    regler(prog.mots, { uFam: 0, tMots: [0, tex.mots], tElle: [1, tex.elle || tex.coeur], uMots: planche.u, uAtlas: planche.em, uAtlasPx: [planche.l, planche.h], uEcran: [vw, vh], uCorps: CORPS_COEUR, uAmb: amb, uBat: bat, uEcl: ec, uAlpha: al * S.montre, uC: place, uRot: tour3, uNiv: veille.haut, uFront: veille.front });
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, motsCoeur.n);
  }
  function envoyerLueurs() { if (!nL) return; gl.useProgram(prog.lueurs.p); gl.bindVertexArray(vao.lueurs); gl.bindBuffer(gl.ARRAY_BUFFER, tampon.bl); gl.bufferSubData(gl.ARRAY_BUFFER, 0, tampon.lueurs, 0, nL * 12); regler(prog.lueurs, { uEcran: [vw, vh], tCoeur: [0, tex.coeur] }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nL); nL = 0; }
  var hAvant = null;
  function dessiner(S) {
    var c = cibles, g = (S.amb * 7.13) % 1, t = S.t, A = vw / vh, i; if (gl.isContextLost()) return;
    if (!BANCS || BANCS.vh !== vh || BANCS.vw !== vw) { BANCS = ETAPES.slice(0, 7).map(function (e) { return cadre(e.id).h; }); BANCS.vh = vh; BANCS.vw = vw; }
    var lune = [nx(Z.luneX) * A, ny(Z.luneY), Z.luneR / vh * 2, S.haloLune], yMer = S.Y(W.baleine.y - MER * W.baleine.L), mer = yMer < vh * 1.2 && t > 1.3, lh = Math.log(S.c.h);
    var vit = hAvant && S.dt > 0 ? borne((lh - hAvant) / S.dt * 0.10 * 0.045, -0.12, 0.12) : 0; hAvant = lh; if (S.vit !== undefined) vit = S.vit;
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.scene.f); gl.viewport(0, 0, c.l, c.h); gl.disable(gl.BLEND); gl.bindVertexArray(vao.vide); gl.useProgram(prog.ciel.p);
    regler(prog.ciel, { tNeb: [0, tex.neb], tLune: [1, tex.lune], uAspect: A, uT: S.amb % 1000, uGraine: g, uNeb: 1 - 0.55 * S.mer, uHaut: S.haut, uBas: S.bas, uLune: lune, uLueur: S.lueur.p, uLueurC: S.lueur.c, uMer: [ny(yMer), mer ? 1 : 0, S.p.baleine.b], uMet: meteores(S.amb), uGlisse: [0.0012 * S.amb, 0.012 * lh] });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(prog.etoiles.p); gl.bindVertexArray(vao.etoiles); regler(prog.etoiles, { uZeta: 1 + 0.10 * lh, uVit: vit, uAspect: A, uAmb: S.amb, uPx: 2 / vh, uMerY: mer ? ny(yMer) : -2, uForce: 1 - 0.45 * S.mer - 0.2 * (S.fin ? 1 : 0), uLune: lune, uPivot: [nx(Z.cx) * A, ny(vh * 0.55)] }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, NE);
    gl.bindVertexArray(vao.vide);
    // Nuages lointains, à l'horizon
    var loin = S.violet * (S.fin ? 0.9 : 1); if (loin > 0.01 && t > 1.4) { gl.useProgram(prog.nuages.p); regler(prog.nuages, { tNuages: [0, tex.nuages], tNeb: [1, tex.neb], uTaille: [vw, vh], uMerY: ny(yMer) }); [[0.95, 0.205, 0.004, 0.72, 0.20], [1.45, 0.150, 0.007, 0.80, 0.62]].forEach(function (q) { var w0 = vh * q[0]; regler(prog.nuages, { uBanc: [q[4] + S.amb * q[2] * 0.3 - 0.01 * S.c.x / S.c.h, w0, yMer - q[1] * w0, 0], uReg: [loin * q[3], 0.35, Z.luneX, Z.cx], uClair: S.fin ? [0.98, 0.58, 0.72] : [0.74, 0.50, 0.76], uOmbre: S.fin ? [0.46, 0.16, 0.36] : [0.26, 0.17, 0.40], uFond: S.bas, uCC: [0, 0, 0], uCoeur: [0, 0, 1, 0] }); gl.drawArrays(gl.TRIANGLES, 0, 3); }); }
    // La tour, de la baleine à la musaraigne
    if (t >= 0.95) for (i = 7; i >= 0; i--) {
      if (i < 7) { gl.useProgram(prog.nuages.p); regler(prog.nuages, { tNuages: [0, tex.nuages], tNeb: [1, tex.neb], uTaille: [vw, vh] }); bancs(S, i, false); }
      figure(ETAPES[i].id, S);
      if (i === 5 && S.venue > 0) { figure("elle", S); elleEnMots(S); }
      gl.bindVertexArray(vao.vide); if (i < 7) { gl.useProgram(prog.nuages.p); regler(prog.nuages, { tNuages: [0, tex.nuages], tNeb: [1, tex.neb], uTaille: [vw, vh] }); bancs(S, i, true); }
    }
    if (t < 1.5) {                                                    // les nuages de l'accueil
      gl.useProgram(prog.nuages.p); gl.bindVertexArray(vao.vide); var q = part(t, 0.3, 1.25), z = Math.exp(2.2 * q * q), dy = q * q * vh * 0.9 + (1 - soyeux(veille.place)) * vh * 0.09, nuit = mix(0.50, 1, veille.plein * 0.35 + 0.65 * soyeux(veille.place)); regler(prog.nuages, { tNuages: [0, tex.nuages], tNeb: [1, tex.neb], uTaille: [vw, vh], uMerY: -2 });
      if (q < 1) [[0.95, 0.735, 0.006, 0.85, 0.42], [1.35, 0.80, 0.012, 1, 0.80], [2.0, 0.88, 0.022, 1, 0.12]].forEach(function (b, j) { var w0 = vh * 1.1 * b[0] * z, f = (0.78 + 0.11 * j) * nuit; regler(prog.nuages, { uBanc: [b[4] + S.amb * b[2] * 0.32, w0, vh * b[1] - 0.078 * w0 + dy, 0], uReg: [b[3] * (1 - q * q), 0.75, Z.luneX, Z.cx], uClair: [S.clair[0] * f, S.clair[1] * f, S.clair[2] * f], uOmbre: S.ombre, uFond: [0.045, 0.050, 0.140], uCC: [1, 0.42, 0.26], uCoeur: [Z.cx, vh * 0.76, Z.coeurE * 1.9, (0.17 + 0.16 * S.batAcc) * veille.place] }); gl.drawArrays(gl.TRIANGLES, 0, 3); });
      accueil(S);
    }
    nL = 0; if (t >= 1.2) { effets(S); tracer(S); } envoyerLueurs();
    // Halo lumineux : on réduit l'image, on la floute, on l'ajoute
    gl.disable(gl.BLEND); gl.bindVertexArray(vao.vide); gl.useProgram(prog.baisse.p); var src = c.scene, f;
    for (i = 0; i < c.flous.length; i++) { f = c.flous[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.viewport(0, 0, f.l, f.h); regler(prog.baisse, { tSrc: [0, src.t], uPas: [(i ? 1 : 1.5) / src.l, (i ? 1 : 1.5) / src.h], uSeuil: i ? 0 : 0.62 }); gl.drawArrays(gl.TRIANGLES, 0, 3); src = f; }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(prog.monte.p);
    for (i = c.flous.length - 1; i > 0; i--) { f = c.flous[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.viewport(0, 0, f.l, f.h); regler(prog.monte, { tSrc: [0, c.flous[i].t], uPas: [0.5 / c.flous[i].l, 0.5 / c.flous[i].h], uForce: 0.85 }); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, c.l, c.h); gl.useProgram(prog.final.p);
    regler(prog.final, { tSrc: [0, c.scene.t], tEclat: [1, c.flous[0].t], uEclat: S.eclat * 0.36, uGraine: g, uAspect: A, uFlash: S.flash }); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function elleEnMots(S) {
    var p = P.elle, w = W.elle; if (!tex.elle) return; gl.useProgram(prog.mots.p); gl.bindVertexArray(vao.elle); var px = corpsElle * w.L * S.e;
    regler(prog.mots, { uFam: 1, tMots: [0, tex.mots], tElle: [1, tex.elle], uMots: planche.u, uAtlas: planche.em, uAtlasPx: [planche.l, planche.h], uEcran: [vw, vh], uCorps: corpsElle, uT: S.t, uAmb: S.amb % 1000, uAlpha: mix(0.34, 1, lisse((px - 1.5) / 7)), uVol: borne(vh * 0.011, 6, 12), uOrig: [S.X(w.x), S.Y(w.y), w.L * S.e, 0], uDepart: [Z.luneX, Z.luneY, Z.luneR, 0], uPl: [p.c, 4 / p.c, p.l, p.h], uRep: [p.ox, p.oy, p.e], uLodE: 1, uVent: doux ? 0 : 1 });
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, motsElle.n);
  }

  /* ---------- Textes ---------- */
  $("titre").textContent = C.titre; $("pour").textContent = C.pour; $("invite").textContent = C.attente; $("fin1").textContent = C.fin[0]; $("fin2").textContent = C.fin[1]; $("legende").textContent = C.lune; $("aide").textContent = C.aide;
  $("qui").textContent = C.noms.musaraigne; $("bpm").textContent = nombre(1500); $("unite").textContent = C.unite; toile.setAttribute("aria-label", C.description);
  var ecrit = {};
  function ecrire(id, v) { if (ecrit[id] !== v) { ecrit[id] = v; $(id).textContent = v; } }
  function montrer(id, v) { if (ecrit["." + id] !== v) { ecrit["." + id] = v; $(id).classList.toggle("visible", v); } }
  function etiquette(q, v, u, c) { ecrire("qui", q); ecrire("bpm", v); ecrire("unite", u); var k = c.map(function (x) { return Math.round(borne(x * 0.86 + 0.14, 0, 1) * 255); }).join(", "); if (ecrit.c !== k) { ecrit.c = k; $("bpm").style.setProperty("--c", k); } }
  function textes(S) {
    var t = S.t, i = S.etape, E = ETAPES[borne(i, 0, 7)], libre = vue.libre && pres1, moi = false;
    if (libre) {
      if (pres1 === "elle") etiquette(C.elle, nombre(motsElle.n), C.motsElle, OR); else if (pres1 === "lui") etiquette(C.moi, nombre(4011), C.unite, OR); else { E = ETAPES.filter(function (e) { return e.id === pres1; })[0]; etiquette(C.noms[pres1], nombre(E.bpm), C.unite, E.c); }
    } else if (S.fin) { moi = proche > 0.12; if (moi) etiquette(C.moi, nombre(Math.round(bpmVif)), C.unite, couleurMoi(bpmVif)); else if (t < T.eclat + 1) etiquette(C.moi, nombre(COUPS[4]), C.unite, couleurMoi(COUPS[4])); }
    else if (i === 8) { var x = t - T.moi, b = bpmMoi(T.moi + (x > 3 ? 3 + (x - 3) * 1.3 : x));      // le sommet reste lisible un instant
      etiquette(C.moi, nombre(Math.round(b)), C.unite, couleurMoi(b)); }
    else if (t >= T.attente) etiquette(C.prochain, String(28 - Math.floor(t - T.attente)), C.secondes, E.c);
    else { var a = i > 0 ? ETAPES[i - 1].bpm : 77, k = doux ? 1 : lisse((t - E.t) / 0.5); etiquette(C.noms[E.id], nombre(Math.round(Math.exp(mix(Math.log(a), Math.log(E.bpm), k)))), C.unite, E.c); }
    montrer("etiquette", libre || moi || (!S.fin && t >= 1.75)); montrer("finale", S.fin && !libre && !moi && t > T.eclat + 0.25); montrer("legende", !!C.lune && t > T.etoile + 0.1 && t < T.moi + 1.1);
    var an = libre ? $("qui").textContent + ", " + $("bpm").textContent + " " + $("unite").textContent : S.fin ? C.fin.join(" ") : i >= 0 && i < 8 && t < T.attente ? C.noms[E.id] + ", " + E.bpm + " " + C.unite : t >= T.etoile && i < 8 ? C.lune : ""; if (an) ecrire("annonce", an);
  }

  /* ---------- Le tracé : celui du film se calcule, celui de la fin s'enregistre ---------- */
  var PAS = FENETRE / (NT - 1), ruban = { v: new Float32Array(NT + 16), c: [], k: -1 };
  function lireTrace(u) { var k = Math.floor(u / PAS + 1e-6); if (ruban.k >= 0 && k <= ruban.k && k > ruban.k - NT - 8) { var i = k % ruban.v.length; if (ruban.c[i]) return [ruban.v[i], ruban.c[i]]; } return traceFilm(u); }
  function enregistrer(t, dt) {
    var n = Math.floor(t / PAS), k = ruban.k < 0 || n - ruban.k > NT ? n - NT : ruban.k + 1, r, v, c, m = ruban.v.length;
    for (; k <= n; k++) {
      var u = k * PAS; if (ruban.k < 0 || u < t - dt - PAS) { r = traceFilm(u); v = r[0]; c = r[1]; }
      else if (vue.libre && pres1 && pres1 !== "elle" && pres1 !== "lui") { r = RYTHME[pres1]; v = onde((u - r.t) / r.p, r.p); c = ETAPES.filter(function (e) { return e.id === pres1; })[0].c; }
      else { var a = lisse(proche * 4), p = 60 / Math.min(1500, bpmVif); v = mix(folie(u), onde(phaseTr - (t - u) / p, p), a); c = mix3([1, 0.60, 0.62], couleurMoi(bpmVif), a); }
      ruban.v[k % m] = v; ruban.c[k % m] = c;
    }
    ruban.k = n;
  }

  /* ---------- Son ---------- */
  // Le fichier a la même horloge que le film. Il part dès qu'elle touche le cœur, le seul moment où un téléphone accepte de lancer un son.
  var son = null, repere = { s: 0, a: 0 }, saut = 0, reprise = false, ctx = null;
  if (C.son && fige === null) {
    son = $("son"); son.src = C.son;
    son.addEventListener("playing", function () { document.body.classList.add("sonne"); });
    ["pause", "error"].forEach(function (n) { son.addEventListener(n, function () { if (!son.ended) document.body.classList.remove("sonne"); }); });
    $("muet").addEventListener("click", function () { son.muted = !son.muted; this.setAttribute("aria-pressed", son.muted); });
  }
  function relancer() { var p = son.play(); if (p) p.catch(function () { /* son refusé : le film continue en silence */ }); }
  function jouer(t) { if (!son) return; if (Math.abs(son.currentTime - t) > 0.01) try { son.currentTime = t; } catch (e) { /* pas encore chargé */ } relancer(); }
  function entendu() {                                                // où en est le son, sans les à-coups de l'horloge du navigateur
    if (!son || son.paused || son.seeking || son.readyState < 3) return null;
    var m = performance.now(), s = son.currentTime; if (s !== repere.s) repere = { s: s, a: m };
    return s > 0 && m - repere.a < 600 ? s + (m - repere.a) / 1000 : null;
  }
  // Quand elle approche son doigt, on entend le cœur accélérer pour de vrai
  function preparerBoum() { if (!son || ctx) return; try { ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); } catch (e) { ctx = null; } }
  var dernierBoum = 0;
  function boum(force) {
    if (!ctx || son.muted || ctx.state !== "running" || ctx.currentTime - dernierBoum < 0.055) return; var t = dernierBoum = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), l = borne(30 / bpmVif, 0.05, 0.16);
    o.frequency.setValueAtTime(mix(92, 170, part(Math.log(bpmVif), 4.3, 8.3)), t); o.frequency.exponentialRampToValueAtTime(44, t + l); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.42 * force, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + l + 0.05);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + l + 0.08);
  }

  /* ---------- Déroulé ---------- */
  var etat = "charge", temps = 0, ambiance = 0, avant = 0, charge = false, apparu = 0, depart = 0;
  function touchee() { if (etat !== "accueil" || !charge || !ouvert) return; preparerBoum(); jouer(doux ? T.eclat - 0.3 : 0); commencer(); }
  function commencer() {
    document.body.classList.remove("accueil", "fini", "zoome", "mots"); vue.libre = false; vol++; pres1 = null; proche = cible1 = 0; incl.x = incl.y = 0; ruban.k = -1; ruban.c = []; gerbes = [];
    if (doux) { temps = T.fin; return finir(); }
    etat = "film"; temps = 0; depart = performance.now(); document.body.classList.add("film");
  }
  function finir() { etat = "fini"; document.body.classList.remove("film"); document.body.classList.add("fini"); toile.tabIndex = 0; $("zoomer").textContent = "Zoomer"; geste = performance.now(); }
  function voile(suite) { toile.style.transition = "opacity .35s"; toile.style.opacity = 0; setTimeout(function () { suite(); toile.style.opacity = 1; setTimeout(function () { toile.style.transition = toile.style.opacity = ""; }, 400); }, 360); }
  $("accueil").addEventListener("click", touchee);                    // le cœur, ou n'importe où autour
  $("passer").addEventListener("click", function () { if (etat === "film") voile(function () { temps = Math.max(temps, T.eclat + 2.5); if (son && !son.paused) son.currentTime = temps; }); });
  $("revoir").addEventListener("click", function () { if (etat !== "fini") return; jouer(doux ? T.eclat - 0.3 : 0); voile(commencer); });

  // Téléphone qui peine : on baisse la définition. Si ça ne change rien (économie d'énergie), on la remet et on n'y touche plus.
  var mesures = [], cumul = 0, essai = null, verrou = fige !== null, geste = 0, pair = 0;
  function surveiller(reel) {
    if (verrou || !reel) return;
    var n = mesures.push(reel); cumul += reel; if (n < 24 && (n < 5 || cumul < 1.2)) return;
    var md = mesures.sort(function (a, b) { return a - b; })[n >> 1]; mesures = []; cumul = 0;
    if (essai && md > essai.md * 0.85 && md < 0.045) { echelle = essai.e; verrou = true; tailler(); }
    else if (md > 0.027 && echelle > 0.34) { essai = { e: echelle, md: md }; echelle = Math.max(0.34, echelle * (md > 0.15 ? 0.45 : md > 0.05 ? 0.62 : 0.8)); tailler(); }
    else essai = null;
  }
  document.addEventListener("visibilitychange", function () {         // elle change d'appli : le son attend son retour
    mesures = []; cumul = 0; if (!son) return;
    if (document.hidden) { if (!son.paused) { reprise = true; son.pause(); } } else if (reprise) { reprise = false; relancer(); }
  });
  function preparer(t, amb, dt) {
    var S = scene(t, amb), b = pouls(amb / 1.15, 1.15, amb).b; S.dt = dt; S.montre = doux ? 1 : lisse(apparu / 1.4); var dc = (performance.now() - veille.coup) / 1000; S.batAcc = t > 0 ? Math.max(b * (1 - part(t, 0, 0.3)), 1.25 * lisse(t / 0.06) * Math.exp(-t * 3.2)) : Math.max(b * mix(0.22, 1, veille.place), dc < 3 ? 1.2 * lisse(dc / 0.05) * Math.exp(-dc * 3.4) : 0);
    if (!vue.libre && t > 0.95) { var d = Math.log(camera(t).h) - Math.log(camera(t - 0.04).h); S.vit = doux ? 0 : -borne(d * 0.30, -0.10, 0.10); } else S.vit = 0;
    S.trace = vue.libre ? (pres1 === "elle" ? 0 : 1) : S.fin ? 1 : lisse(part(t, 1.9, 2.5)); return S;
  }
  function eveiller(dt) {                                             // avant le code, puis juste après : le cœur se remplit, et descend à sa place
    var but = V.ferme ? V.part : 1, h = veille.haut, k = doux ? 1 : 1 - Math.exp(-dt * (but ? 4.2 : 7));
    if (but > veille.part) veille.coup = performance.now(); veille.part = but;
    veille.plein += (but - veille.plein) * k; veille.haut += (niveau(but) - veille.haut) * k; veille.front += (borne(Math.abs(veille.haut - h) / Math.max(dt, 0.004) * 1.5, 0, 1.1) - veille.front) * Math.min(1, dt * 14);
    if (ouvert) veille.place = doux ? 1 : Math.min(1, veille.place + dt / (etat === "film" ? 0.45 : 1.7));
    poserLune(); if (veille.place >= 1) { veille.plein = 1; veille.haut = 9; veille.front = 0; }
  }
  var tourne = false;
  function lancer() { if (tourne) return; tourne = true; avant = performance.now(); requestAnimationFrame(boucle); }
  function boucle(m) {
    if (etat === "fige") { tourne = false; return; }
    requestAnimationFrame(boucle);
    var repos = etat === "fini" && !doigts.size && m - geste > 12000 && !vue.libre && !survol; if (repos && (pair ^= 1)) return;   // au repos, une image sur deux : moins de batterie
    var reel = (m - avant) / 1000 || 0, dt = Math.min(0.1, reel); avant = m; ambiance += dt; apparu += dt; if (veille.place < 1) eveiller(dt);
    if (etat === "film") {
      var r = son && temps < 0.2 && m - depart < 1400 && entendu() === null ? 0.14 : 1, e = entendu(), ec = e === null ? 0 : e - temps;
      if (ec > 0.7) temps += ec;                                      // l'image a pris du retard : elle rejoint le son
      else if (ec > -0.7) r = 1 + borne(ec * 1.2, -0.35, 0.35);       // le film se cale sur le son
      else if (m - saut > 2500) { saut = m; son.currentTime = temps + 0.1; }   // réseau lent, le son est parti en retard : il rejoint l'image
      temps += Math.min(0.25, reel) * r; if (temps >= T.fin) finir();
    } else if (etat === "fini") { temps += dt; interaction(dt); }
    if (!repos) surveiller(reel);                                     // avant le dessin : changer la définition efface l'image
    var S = preparer(temps, ambiance, dt); if (etat === "fini") enregistrer(temps, dt); if (etat !== "accueil" && etat !== "charge") textes(S); dessiner(S);
  }

  /* ---------- Toucher, glisser, zoomer ---------- */
  var doigts = new Map(), ecart = 0, bouge = 0, vol = 0, survol = false, cible1 = 0, sillage = 0;
  var CADRE = { x0: W.baleine.x, x1: W.baleine.x + W.baleine.L, y0: W.baleine.y - 0.34 * W.baleine.L, y1: SOMMET };
  function plan(sx, sy) { var e = vh / vue.h; return [vue.x + (sx - Z.px) / e, vue.y - (sy - Z.py) / e]; }
  function liberer() { if (vue.libre) return; var c = camera(temps); vue.h = c.h; vue.x = c.x; vue.y = c.y; vue.libre = true; cible1 = 0; }
  function pose() { return !vue.libre || (Math.abs(Math.log(vue.h / Z.fin.h)) < 0.10 && Math.hypot(vue.x - Z.fin.x, vue.y - Z.fin.y) < 0.06 * vue.h); }
  function cadrer() {
    vue.h = borne(vue.h, 0.9, Z.large); var d = 0.30 * vue.h; vue.x = borne(vue.x, Math.min(CADRE.x0 + d, Z.fin.x), Math.max(CADRE.x1 - d, Z.fin.x)); vue.y = borne(vue.y, Math.min(CADRE.y0 + d, Z.fin.y), Math.max(CADRE.y1 - d * 0.2, Z.fin.y));
    var z = !pose(); document.body.classList.toggle("zoome", z); $("zoomer").textContent = z ? "Revenir" : "Zoomer"; pres1 = z ? leProche() : null; document.body.classList.toggle("mots", pres1 === "elle");
  }
  function leProche() {                                               // celui qu'elle regarde
    var e = vh / vue.h, m = 1e9, r = null, S = Math.min(Z.l, vh * 0.6);
    ETAPES.concat([{ id: "elle" }]).forEach(function (E) { var id = E.id, p = P[id], hau = id === "lui" || id === "elle", w = p.l / p.e * W[id].L * e * (hau ? 1.5 : 1), c = coeurDe(id), x = Z.px + (c[0] - vue.x) * e, y = Z.py - (c[1] - vue.y) * e, s = Math.abs(Math.log(w / S)) * (w > S ? 0.45 : 1) + 1.5 * Math.hypot(x - Z.cx, y - vh * 0.55) / Math.max(w, S * 0.7); if (s < m) { m = s; r = id; } }); return r;
  }
  function zoomer(sx, sy, f) { liberer(); var p = plan(sx, sy); vue.h = borne(vue.h / f, 0.9, Z.large); var q = plan(sx, sy); vue.x += p[0] - q[0]; vue.y += p[1] - q[1]; cadrer(); }
  function voler(c, duree) {
    liberer(); var d = { h: vue.h, x: vue.x, y: vue.y }, t0 = performance.now(), id = ++vol, retour = c === Z.fin; duree = doux ? 1 : duree || 2100;
    (function pas() {
      if (id !== vol) return; var p = soyeux((performance.now() - t0) / duree), h = d.h * Math.pow(c.h / d.h, p), k = Math.abs(Math.log(c.h / d.h)) < 0.05 ? p : (h - d.h) / (c.h - d.h); vue.h = h; vue.x = mix(d.x, c.x, k); vue.y = mix(d.y, c.y, k); cadrer();
      if (p < 1) requestAnimationFrame(pas); else if (retour) { vue.libre = false; pres1 = null; }
    })();
  }
  $("zoomer").addEventListener("click", function () { geste = performance.now(); if (!pose()) voler(Z.fin); else voler(vise(lieu("elle", 0.63, 0.36), Z.cx, vh * 0.58, vh / 2.3), 2600); });
  function centre() { var x = 0, y = 0; doigts.forEach(function (d) { x += d.x; y += d.y; }); return { x: x / doigts.size, y: y / doigts.size }; }
  function entre() { var d = Array.from(doigts.values()); return d.length < 2 ? 0 : Math.hypot(d[0].x - d[1].x, d[0].y - d[1].y); }
  function approche(x, y) { var c = camera(temps), e = vh / c.h, k = coeurDe("lui"), d = Math.hypot(x - Z.px - (k[0] - c.x) * e, y - Z.py + (k[1] - c.y) * e), R = Math.min(vw, vh) * 0.62; cible1 = d > R ? 0 : 0.05 + 0.95 * Math.pow(borne(1.10 - d / R, 0, 1), 1.25); }
  toile.addEventListener("pointerdown", function (e) {
    if (etat !== "fini") return; vol++; geste = performance.now(); if (ctx && ctx.state === "suspended") ctx.resume(); try { toile.setPointerCapture(e.pointerId); } catch (x) { /* souris synthétique */ }
    if (vue.libre && pose()) { vue.libre = false; pres1 = null; }
    bouge = doigts.size ? 99 : 0; doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); ecart = entre(); if (doigts.size === 1 && !vue.libre) approche(e.clientX, e.clientY); else cible1 = 0;
  });
  toile.addEventListener("pointermove", function (e) {
    if (etat !== "fini") return;
    if (!doigts.has(e.pointerId)) { if (e.pointerType === "mouse" && !vue.libre) { survol = true; approche(e.clientX, e.clientY); } return; }
    var a = centre(); doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); var b = centre(), dx = b.x - a.x, dy = b.y - a.y; bouge += Math.abs(dx) + Math.abs(dy); geste = performance.now();
    if (doigts.size === 1 && !vue.libre) { approche(b.x, b.y); incl.vx += dx * 0.0030; incl.vy += dy * 0.0030; if (bouge > 14 && geste - sillage > 420) { sillage = geste; gerbe(b.x, b.y); } }
    else { liberer(); var s = vh / vue.h, d = entre(); vue.x -= dx / s; vue.y += dy / s; if (ecart && d) zoomer(b.x, b.y, d / ecart); else cadrer(); ecart = d; }
  });
  function leve(e) {
    if (!doigts.delete(e.pointerId)) return; if (ctx && ctx.state === "suspended") ctx.resume(); ecart = entre(); if (!doigts.size && e.pointerType !== "mouse") cible1 = 0;
    if (!doigts.size && vue.libre && pose()) voler(Z.fin, 500);
    if (!doigts.size && bouge < 10 && e.type === "pointerup") { gerbe(e.clientX, e.clientY); if (navigator.vibrate) navigator.vibrate(14); }
  }
  function gerbe(x, y) { gerbes.push({ t: ambiance, x: x, y: y, g: Math.random() * 999 }); if (gerbes.length > 7) gerbes.shift(); }
  toile.addEventListener("pointerup", leve); toile.addEventListener("pointercancel", leve); toile.addEventListener("pointerleave", function () { survol = false; if (!doigts.size) cible1 = 0; });
  toile.addEventListener("wheel", function (e) { e.preventDefault(); if (etat === "fini") { vol++; geste = performance.now(); zoomer(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0022)); } }, { passive: false });
  document.addEventListener("gesturestart", function (e) { e.preventDefault(); });
  toile.addEventListener("keydown", function (e) {
    if (etat !== "fini") return; var k = e.key; vol++; geste = performance.now();
    if (k === "+" || k === "=") zoomer(Z.cx, vh * 0.55, 1.5); else if (k === "-") zoomer(Z.cx, vh * 0.55, 1 / 1.5); else if (k === "0" || k === "Escape") voler(Z.fin);
    else if (k === "Enter" || k === " ") { var c = camera(temps), q = coeurDe("lui"), s = vh / c.h; gerbe(Z.px + (q[0] - c.x) * s, Z.py - (q[1] - c.y) * s); }
    else if (k.indexOf("Arrow") === 0) { liberer(); var d = 0.09 * vue.h; vue.x += k === "ArrowLeft" ? -d : k === "ArrowRight" ? d : 0; vue.y += k === "ArrowUp" ? d : k === "ArrowDown" ? -d : 0; cadrer(); } else return;
    e.preventDefault();
  });
  function interaction(dt) {
    proche += (cible1 - proche) * Math.min(1, dt * (cible1 > proche ? 5 : 2.4)); if (proche < 0.004 && !cible1) proche = 0; bpmVif = 77 * Math.pow(4011 / 77, proche);
    var a = phaseVive; phaseVive += dt * bpmVif / 60; phaseTr += dt * Math.min(1500, bpmVif) / 60; if (proche > 0.12 && Math.floor(phaseVive) !== Math.floor(a)) { boum(0.55 + 0.45 * proche); if (navigator.vibrate && doigts.size && bpmVif < 420) navigator.vibrate(12); }
    incl.vx -= incl.x * dt * 9; incl.vy -= incl.y * dt * 9; var f = Math.exp(-dt * 4.2); incl.vx *= f; incl.vy *= f; incl.x = borne(incl.x + incl.vx * dt * 5, -0.8, 0.8); incl.y = borne(incl.y + incl.vy * dt * 5, -0.6, 0.6);
  }

  /* ---------- Chargement : d'abord le cœur de l'accueil, puis toute la tour ---------- */
  function image(src) { return new Promise(function (ok, non) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { non(new Error(src)); }; i.src = src; }); }
  function avantDelai(p, ms) { return Promise.race([p, new Promise(function (r) { setTimeout(r, ms); })]).catch(function () {}); }
  function souffler() {                                               // entre deux étapes, la page répond ; et on ne gêne pas le code en train d'être tapé
    return new Promise(function (ok) { (function voir() { if (V.ferme && performance.now() - V.touche < 450) setTimeout(voir, 100); else setTimeout(ok, 24); })(); });
  }
  function charger(noms, a) { return Promise.all(noms.map(function (n) { return image("images/" + n + ".webp").then(function (i) { images[n] = i; }, a ? function () { return image("images/" + n + ".webp?r=1").then(function (i) { images[n] = i; }); } : undefined); })); }
  function secours() {                                                // sans WebGL2 : l'image, les mots et le son
    document.body.className = "secours pret" + (ouvert ? "" : " verrou"); $("finale").classList.add("visible"); if (son) addEventListener("click", function () { if (!V.ferme && son.paused) relancer(); });
  }
  function ouvrir() { charge = true; $("coeur").disabled = false; $("invite").textContent = C.invite; }
  document.addEventListener("ouvert", function () { ouvert = true; document.body.classList.add("descend"); });      // le titre attend que le cœur soit passé
  if (!gl) { secours(); return; }
  var TOUTE = ["teintes", "musaraigne", "colibri", "hamster", "lapin", "chat", "lui", "elephant", "baleine", "elle"], tour = charger(TOUTE, true); tour.catch(function () {});
  var polices = document.fonts ? avantDelai(Promise.all([document.fonts.load('800 40px "Nunito"'), document.fonts.load('400 40px "Great Vibes"'), document.fonts.load('italic 600 40px "Cormorant Garamond"'), document.fonts.load('800 40px "Nunito"', LANGUES.join(""))]), 3500) : null;
  Promise.all([charger(["coeur", "lune", "nuages"], true), polices]).then(function () {
    return [dessinerPlanche, composerCoeur, composerElle, function () { mesurer(); installer(); }].reduce(function (p, etape) { return p.then(souffler).then(etape); }, Promise.resolve());
  }).then(function () {
    toile.addEventListener("webglcontextlost", function (e) { e.preventDefault(); });
    toile.addEventListener("webglcontextrestored", function () { prog = {}; tex = {}; installer(); TOUTE.forEach(function (n) { if (images[n]) installerFigure(n); }); });
    addEventListener("resize", function () { var z = vue.libre; mesurer(); if (z) cadrer(); });
    if (fige === null || !ouvert) { etat = "accueil"; document.body.classList.add("pret"); lancer(); }
    return tour.then(function () { return TOUTE.reduce(function (p, n) { return p.then(souffler).then(function () { installerFigure(n); }); }, Promise.resolve()); });
  }).then(function () {
    window.MyHeart = {
      figer: function (t, amb) { temps = t; apparu = 9; if (etat !== "fini") etat = "fige"; if (t >= T.fin && etat !== "fini") finir(); amb = amb === undefined ? t + 3 : amb; if (t >= T.fin) enregistrer(t, 0); var S = preparer(t, amb, 0); if (t > 0) { document.body.classList.remove("accueil"); textes(S); } dessiner(S); },
      etat: function () { return { etat: etat, t: temps, echelle: echelle, flottant: flottant, mots: [motsCoeur.n, motsElle.n], vue: vue, proche: proche, bpm: bpmVif, pres: pres1, Z: Z, erreur: gl.getError() }; }, coeurs: function () { var c = vue.libre ? vue : camera(temps), e = vh / c.h, r = {}; FIG.concat(["elle"]).forEach(function (id) { var k = coeurDe(id); r[id] = [Z.px + (k[0] - c.x) * e, Z.py - (k[1] - c.y) * e]; }); return r; }
    };
    if (fige === null && !doux) [12, 34.3, 42.2].reduce(function (p, t) { return p.then(souffler).then(function () { dessiner(preparer(t, ambiance, 0)); dessiner(preparer(0, ambiance, 0)); }); }, Promise.resolve()).then(ouvrir); else if (fige === null) ouvrir();   // chaque effet est essayé une fois, hors de sa vue : pas de saccade pendant le film
    function montrer() { document.body.classList.add("pret"); veille.place = 1; eveiller(0); etat = "fige"; window.MyHeart.figer(fige); if (fige >= T.fin) lancer(); }
    if (fige !== null) { if (ouvert) montrer(); else document.addEventListener("ouvert", montrer); }
  }).catch(function (e) { if (window.console) console.error(e); secours(); });
})();
