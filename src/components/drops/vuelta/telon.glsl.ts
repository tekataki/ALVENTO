/**
 * El dibujo de la escena del 002, en un solo lienzo. Tiene dos caras: el atardecer con los cuatro
 * de espaldas (ladoA) y la noche con los cuatro de frente (ladoB). La pantalla está partida en
 * cuatro hojas, una por persona, y cada hoja gira sobre su eje: así cada quien se voltea en su
 * lugar.
 *
 * Todo va en un lienzo y no en capas de HTML a propósito: antes eran unas quince capas del tamaño
 * de la pantalla, y en celular (sobre todo iPhone) se desfasaban y parpadeaban.
 *
 * `q` es la pantalla de 0 a 1, con la y hacia abajo. Los números los mueve vuelta/pelicula.ts.
 */
export const VERTICE = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0., 1.); }`;

export const FRAGMENTO = `#version 300 es
precision highp float;
precision highp sampler2D;

uniform vec2 uRes;
uniform float uAsp, uT;
/** Encuadre de cada foto: uv = q * zw + xy. uBf es el encuadre final de la noche. */
uniform vec4 uA, uB, uBf;
/** Qué ya llegó: atardecer, última luz, noche y letras. */
uniform vec4 uHay;
/** Puntero (-1 a 1) y qué tan presente está. */
uniform vec3 uPunt;

// Cara A
uniform float uOcaso, uNoche, uViento;
uniform vec3 uSol;
uniform vec4 uPal;
uniform vec2 uCorte, uCanto;
// Estrella
uniform vec4 uEmb;
uniform vec3 uEmbLuz;
uniform vec2 uEstelas;
uniform float uOnda;
// Hojas
uniform vec3 uHojas;
uniform vec4 uGiro;
uniform float uFuga;
// Cara B
uniform float uLuz, uHaz;
uniform vec3 uDig, uDigX;
uniform vec2 uDigCorte;
uniform vec3 uPecho;
// Toda la pantalla
uniform vec2 uPiso, uOrilla, uPolvo;
uniform float uAlto;

uniform sampler2D tTarde, tOcaso, tMTarde, tNoche, tMNoche, tLetras, tEmblema;
out vec4 color;

const vec3 NOCHE = vec3(.0431, .0353, .0314);
const vec3 HUESO = vec3(.937, .91, .855);
const vec3 AMBAR = vec3(.941, .714, .404);
const float PI = 3.14159265;

float azar(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float azar2(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(azar2(i), azar2(i + vec2(1, 0)), f.x), mix(azar2(i + vec2(0, 1)), azar2(i + vec2(1, 1)), f.x), f.y);
}
/** Distancia en pantallas de alto: un círculo se ve redondo en cualquier tamaño. */
float lejos(vec2 q, vec2 c) { return length((q - c) * vec2(uAsp, 1.)); }

// ── "Drop 001", pintado detrás de ellos ──────────────────────────────────────
vec3 conPalabras(vec3 c, vec2 q, float libre) {
  if (uPal.y + uPal.w < .004 || uHay.w < .01) return c;
  float parte = step(uCorte.y, mix(q.x, q.y, uCorte.x));
  vec2 p = q;
  p.x -= mix(uPal.x, uPal.z, parte);
  float a = mix(uPal.y, uPal.w, parte) * uHay.w * libre;
  if (uViento > 0.) {
    // El viento entra por la izquierda y se las lleva hechas polvo.
    vec2 g = q * vec2(uAsp, 1.);
    float n = ruido(g * 7.) * .6 + ruido(g * 26.) * .4;
    float k = uViento * 2. - q.x * .5 - n * .62;
    float ido = smoothstep(0., .7, k);
    p.x -= ido * (.07 + .2 * n);
    p.y += ido * ido * (.03 + .09 * n);
    a *= 1. - smoothstep(.08, .62, k);
  }
  float cara = texture(tLetras, p).r, canto = 0.;
  for (int i = 1; i <= 7; i++) canto = max(canto, texture(tLetras, p - uCanto * float(i)).r);
  float sombra = textureLod(tLetras, p - uCanto * 20., 4.4).r;
  float dia = 1. - .7 * uOcaso;
  c *= 1. - .58 * sombra * a;
  c = mix(c, vec3(.56, .335, .14) * dia, canto * a);
  vec3 tinta = mix(vec3(1., .965, .885), vec3(1., .85, .6), smoothstep(.06, .5, q.y) * .8 + .2 * q.x);
  return mix(c, tinta * dia, cara * a);
}

/** Rayas de larga exposición: el cielo gira alrededor de la estrella. */
vec3 estelas(vec2 q) {
  vec2 d = (q - uEmb.xy) * vec2(uAsp, 1.);
  float r = length(d), paso = .021;
  float id = floor(r / paso), f = (fract(r / paso) - .5) * paso * uRes.y;
  float h = azar(id + 3.), h2 = azar(id * 1.7 + 11.), h3 = azar(id * 2.3 + 29.);
  if (r < .17 || h3 < .2) return vec3(0.);
  float ang = atan(d.y, d.x) / (2. * PI);
  float largo = (.03 + .2 * h2) * uEstelas.x;
  float t = fract(ang - h - uT * (.012 + .012 * h3) - uEstelas.x * .22);
  float cola = smoothstep(0., largo, t) * step(t, largo);
  float ancho = max(1., uRes.y / 900.);
  float linea = smoothstep(ancho * 1.25, ancho * .2, abs(f));
  float punta = smoothstep(ancho * 2.6, 0., length(vec2(f, (largo - t) * 2. * PI * r * uRes.y)));
  vec3 tono = mix(HUESO, AMBAR, step(.74, h));
  return tono * (linea * cola * cola * (.18 + .6 * h2 * h2) + punta * .7) * uEstelas.y;
}

// ── Cara A: atardecer, de espaldas ───────────────────────────────────────────
vec3 ladoA(vec2 q) {
  vec2 uv = q * uA.zw + uA.xy;
  float cerca = textureLod(tMTarde, uv, 4.).r;
  uv += uPunt.xy * vec2(.011, .007) * (cerca - .4);
  // Mientras llega la foto ya hay atardecer: colores sacados de ella.
  vec3 cielo = mix(vec3(.42, .29, .12), vec3(.2, .17, .13), smoothstep(0., 1., q.x * .8 + q.y * .5)) + vec3(.5, .32, .13) * exp(-lejos(q, vec2(.03, .05)) * 2.6);
  vec3 foto = mix(cielo, texture(tTarde, uv).rgb, uHay.x);
  float gente = texture(tMTarde, uv).r * uHay.x;
  vec3 c = foto;
  if (uNoche < 1.) {
    c = mix(c, mix(c * .16, texture(tOcaso, uv).rgb, uHay.y), uOcaso);
    c = conPalabras(c, q, 1. - gente);
    // El último sol baja con la escena.
    float s = max(0., 1. - lejos(q, uSol.xy) / 1.15);
    c += vec3(1., .6, .25) * uSol.z * s * s * (.32 + .16 * s);
  }
  c *= 1. - uNoche;
  if (uNoche > 0.) {
    c += estelas(q) * uNoche * (1. - smoothstep(.0, .5, uOnda));
    // La estrella alumbra las espaldas: mismos cuatro, ya con los colores de la noche.
    float d = lejos(q, vec2(.5, uEmb.y));
    float llega = smoothstep(uOnda, uOnda - .42, d);
    float l = dot(foto, vec3(.34, .5, .16));
    vec3 frio = mix(vec3(l), foto, .3) * vec3(.74, .9, .94);
    frio = pow(frio, vec3(1.12)) * mix(.34, .92, gente);
    c += frio * llega * uNoche * (1.06 - .42 * d);
    // El frente de la luz, mientras avanza.
    float filo = (d - uOnda + .03) / (.012 + .03 * uOnda);
    c += mix(AMBAR, HUESO, .35) * exp(-filo * filo) * .2 * uNoche * smoothstep(.02, .2, uOnda) * smoothstep(1.35, .5, uOnda);
  }
  // Abajo y a la izquierda se oscurece para que la frase se lea.
  float base = 1. - q.y;
  float piso = uCorte.x > .5 ? .95 * smoothstep(.56, .04, base) : max(.86 * pow(max(0., 1. - base / .36), 1.5), .86 * smoothstep(.62, .06, base * .92 + q.x * .42));
  return mix(c, NOCHE, piso * uPiso.x);
}

// ── Cara B: noche, de frente ─────────────────────────────────────────────────
vec3 ladoB(vec2 q) {
  vec2 uv = q * uB.zw + uB.xy;
  float cerca = textureLod(tMNoche, uv, 4.).r;
  uv += uPunt.xy * vec2(.008, .005) * (cerca - .3);
  vec3 c = texture(tNoche, uv).rgb * uHay.z;
  float libre = 1. - texture(tMNoche, uv).r;

  // El 002 vive en la pared: se mueve con la cámara y cada número llega girando.
  vec2 f = (uv - uBf.xy) / uBf.zw;
  if (uDig.x + uDig.y + uDig.z > .004 && f.y > -.2 && f.y < 1.) {
    float i = step(uDigCorte.x, f.x) + step(uDigCorte.y, f.x);
    float v = i < .5 ? uDig.x : i < 1.5 ? uDig.y : uDig.z;
    float cx = i < .5 ? uDigX.x : i < 1.5 ? uDigX.y : uDigX.z;
    float ap = cos((1. - v) * 1.5);
    vec2 p = vec2(cx + (f.x - cx) / max(ap, .03), f.y);
    float mio = step(i < .5 ? -9. : i < 1.5 ? uDigCorte.x : uDigCorte.y, p.x) * step(p.x, i < .5 ? uDigCorte.x : i < 1.5 ? uDigCorte.y : 9.);
    float cara = texture(tLetras, p).g, canto = 0.;
    for (int k = 1; k <= 6; k++) canto = max(canto, texture(tLetras, p + vec2(uCanto.x * float(k), -uCanto.y * float(k))).g);
    float sombra = textureLod(tLetras, p + vec2(uCanto.x * 16., -uCanto.y * 16.), 4.4).g;
    float a = v * libre * mio * uHay.w * (1. - .42 * smoothstep(.1, 1., cerca));
    float tono = mix(.3, .9, smoothstep(.02, 1., f.x));
    c *= 1. - .5 * sombra * a;
    c = mix(c, vec3(.3, .27, .22) * (.5 + tono), max(0., canto - cara) * a * .85);
    c = mix(c, vec3(1., .955, .875), cara * tono * a);
  }

  // El reflector entra por la derecha. Luego sigue al mouse.
  float barre = smoothstep(0., .6, q.x - 1. + uLuz * 1.65);
  vec2 dp = (q - (uPunt.xy * .5 + .5)) * vec2(uAsp, 1.);
  c *= mix(.13, 1., barre) * (1. + uPunt.z * .55 * exp(-dot(dp, dp) * 5.));
  // Su rayo, con el polvo que alumbra.
  vec2 s = (q - vec2(1.04, uCorte.x > .5 ? .3 : .13)) * vec2(uAsp, 1.);
  float r = length(s), ang = atan(s.y, -s.x);
  float haz = exp(-pow((ang - .3 - .025 * sin(uT * .31)) / .24, 2.)) * exp(-r * .95);
  c += vec3(1., .95, .84) * haz * uHaz * (.15 + .07 * ruido(vec2(r * 7. - uT * .32, ang * 13.)));

  // La estrella bordada recibe a la que voló desde el cielo.
  c += vec3(1., .86, .62) * uPecho.z * exp(-lejos(q, uPecho.xy) * 13.);

  // La foto se apaga arriba y abajo: en pantallas muy altas no se le ve la orilla.
  c = mix(NOCHE, c, smoothstep(0., .11, uv.y) * smoothstep(1., .91, uv.y));
  float base = (1. - q.y) / (uCorte.x > .5 ? .58 : .54);
  return mix(c, NOCHE, uPiso.y * .97 * smoothstep(1.02, .06, base));
}

// ── El emblema: una placa con canto, a cualquier ángulo ──────────────────────
/** Distancia a la orilla de la estrella (x) y de su órbita (y). Positiva adentro. */
vec2 relieve(vec2 p) {
  if (abs(p.x) > 1. || abs(p.y) > 1.) return vec2(-.12);
  return (texture(tEmblema, p * .5 + .5).rg * 255. - 128.) / 127. * .125;
}
vec4 emblema(vec2 p, float ang, float px) {
  if (dot(p, p) > 1.3) return vec4(0.);
  float c = cos(ang), s = sin(ang);
  if (abs(c) < .002) c = c < 0. ? -.002 : .002;
  const float G = .05;
  float za = (-G - p.x * s) / c, zb = (G - p.x * s) / c;
  float z = max(min(za, zb), -1.2), fin = min(max(za, zb), 1.2);
  if (fin <= z) return vec4(0.);
  vec2 d = vec2(-1.), o = vec2(0.);
  float m = -1.;
  bool cara = false, toca = false;
  // Se avanza por adentro de la placa hasta tocar el metal.
  for (int i = 0; i < 30; i++) {
    o = vec2(p.x * c - z * s, p.y);
    d = relieve(o);
    float dd = max(d.x, d.y);
    m = max(m, dd);
    if (dd > 0.) { toca = true; cara = i == 0; break; }
    if (z >= fin) break;
    z = min(fin, z + max(-dd, .006) / max(abs(s), .02));
  }
  if (toca && !cara) {
    float z2 = min(fin, z + .03 / max(abs(s), .02));
    vec2 d2 = relieve(vec2(p.x * c - z2 * s, p.y));
    m = max(m, max(d2.x, d2.y));
  }
  float a = smoothstep(-px, px, m);
  if (a < .004) return vec4(0.);
  float aro = step(d.x, d.y);
  vec3 L = normalize(vec3(-.42, -.62, -.66));
  vec2 g = vec2(max(relieve(o + vec2(.012, 0.)).x, relieve(o + vec2(.012, 0.)).y) - max(relieve(o - vec2(.012, 0.)).x, relieve(o - vec2(.012, 0.)).y),
                max(relieve(o + vec2(0., .012)).x, relieve(o + vec2(0., .012)).y) - max(relieve(o - vec2(0., .012)).x, relieve(o - vec2(0., .012)).y));
  g = -g / max(length(g), 1e-4);
  vec3 col;
  float frente = c > 0. ? 1. : -1.;
  if (cara || !toca) {
    // La cara: lisa, con un bisel que agarra la luz.
    float bisel = 1. - smoothstep(0., .028, max(d.x, d.y));
    vec3 n = normalize(mix(vec3(0., 0., -frente), vec3(g, -frente * .55), bisel * .8));
    n = vec3(n.x * c + n.z * s, n.y, -n.x * s + n.z * c);
    float dif = max(0., dot(n, L));
    float esp = pow(max(0., dot(n, normalize(L + vec3(0., 0., -1.)))), 46.);
    vec3 base = mix(HUESO, vec3(.86, .74, .55), aro * .8);
    // Un brillo la recorre de lado a lado, como metal pulido.
    float pasa = (p.x * .86 + p.y * .5 - fract(uT * .42) * 3.4 + 1.7) / .13;
    col = base * (.4 + .8 * dif) * (1.04 - .16 * p.y - .1 * p.x) + vec3(1., .93, .8) * esp * .7 + vec3(1., .95, .86) * exp(-pasa * pasa) * .34;
  } else {
    // El canto: oro viejo que refleja el cielo de la escena.
    vec3 n = normalize(vec3(g.x * c, g.y, -g.x * s));
    vec3 r = reflect(vec3(0., 0., 1.), n);
    float cielo = smoothstep(-.35, .95, -r.y * .65 + .45 * sin(r.x * 4.6 + 1.1));
    col = mix(vec3(.13, .075, .035), vec3(1., .8, .47), cielo) * (.62 + .6 * max(0., dot(n, L)));
  }
  return vec4(col, a);
}

float mota(vec2 q, float escala, float vel, float semilla) {
  vec2 p = q * vec2(uAsp, 1.) * escala + vec2(-uT * vel - uPolvo.y * escala * .35, sin(uT * .32 + q.x * 4. + semilla) * .12 + uPolvo.y * escala * .1);
  vec2 i = floor(p), f = fract(p);
  float h = azar2(i + semilla);
  if (h < .66) return 0.;
  vec2 o = vec2(azar2(i + semilla + 3.1), azar2(i + semilla + 7.7)) * .7 + .15;
  float r = .025 + .085 * azar2(i + semilla + 1.3);
  float d = max(0., 1. - length(f - o) / r);
  return d * d * (.55 + .45 * sin(uT * (.5 + h) + h * 40.));
}

/** Lo que hay detrás de las hojas: la estrella, alumbrando. */
vec3 atras(vec2 q) {
  vec2 v = (q - vec2(.5, uAlto)) * vec2(uAsp, 1.);
  // En celular la pantalla es larga: la luz se apaga antes para no dejar columnas.
  float d = length(v) * (1. + .75 * uCorte.x), rayos = ruido(vec2(atan(v.y, v.x) * 5.5, uT * .22));
  rayos = .35 + 1.5 * rayos * rayos;
  return NOCHE + (vec3(1., .62, .26) * exp(-d * 3.6) * 1.35 * rayos + vec3(1., .82, .54) * exp(-d * 6.4) * 1.3 + vec3(1., .96, .88) * exp(-d * 13.) * .9) * uFuga;
}

void main() {
  vec2 q = vec2(gl_FragCoord.x / uRes.x, 1. - gl_FragCoord.y / uRes.y);

  // ¿En qué hoja cae y cuánto ha girado?
  float x0 = 0., x1 = uHojas.x, giro = uGiro.x;
  if (q.x >= uHojas.z) { x0 = uHojas.z; x1 = 1.; giro = uGiro.w; }
  else if (q.x >= uHojas.y) { x0 = uHojas.y; x1 = uHojas.z; giro = uGiro.z; }
  else if (q.x >= uHojas.x) { x0 = uHojas.x; x1 = uHojas.y; giro = uGiro.y; }

  vec3 c;
  if (giro < .0005) c = ladoA(q);
  else if (abs(giro - 1.) < .0005) c = ladoB(q);
  else {
    float t = giro * PI, ct = cos(t), st = sin(t);
    float cx = (x0 + x1) * .5, h = (x1 - x0) * .5 * uAsp, d = (q.x - cx) * uAsp;
    // Perspectiva: la orilla que se acerca crece y la que se aleja se encoge.
    const float K = .55;
    float den = ct - d * K * st;
    float s = d / (h * (abs(den) < 1e-4 ? 1e-4 : den));
    float y = .5 + (q.y - .5) * (1. + s * h * K * st);
    float fino = 1.4 / (max(abs(den), .002) * h * uRes.y);
    float dentro = smoothstep(1. + fino, 1. - fino, abs(s)) * smoothstep(-.002, .002, y) * smoothstep(1.002, .998, y);
    c = atras(q);
    if (dentro > .002) {
      vec2 p = vec2(cx + (den > 0. ? s : -s) * h / uAsp, clamp(y, 0., 1.));
      vec3 hoja = den > 0. ? ladoA(p) : ladoB(p);
      float plano = abs(ct);
      hoja *= mix(.3, 1., pow(plano, .7));
      // Al pasar de canto, la luz de atrás le recorre la superficie.
      float roza = exp(-pow((plano - .3) / .2, 2.));
      hoja += vec3(1., .82, .56) * roza * .3 * uFuga * (1. - abs(s) * .55) * exp(-pow((q.y - uAlto) * 1.5, 2.));
      c = mix(c, hoja, dentro);
    }
  }

  // La luz que se cuela entre las hojas mientras giran.
  if (uFuga > .003) {
    vec4 ab = sin(clamp(uGiro, 0., 1.) * PI);
    float w = uAsp * 15.;
    float cuela = exp(-abs(q.x - uHojas.x) * w) * max(ab.x, ab.y) + exp(-abs(q.x - uHojas.y) * w) * max(ab.y, ab.z) + exp(-abs(q.x - uHojas.z) * w) * max(ab.z, ab.w);
    c += vec3(1., .78, .48) * cuela * .34 * uFuga * exp(-pow((q.y - uAlto) * 1.7, 2.));
  }

  // La estrella: resplandor, destello del lente y el emblema.
  if (uEmbLuz.x > .003) {
    float d = lejos(q, uEmb.xy) / max(uEmb.z, .02);
    float late = 1. + .07 * sin(uT * 2.1) + .03 * sin(uT * 5.3);
    c += (vec3(1., .86, .62) * exp(-d * 2.7 / late) * .62 + vec3(1., .95, .85) * exp(-d * d * 14.) * .5 * uEmbLuz.z) * uEmbLuz.x;
    vec2 v = abs(q - uEmb.xy) * vec2(uAsp, 1.) / max(uEmb.z, .02);
    c += vec3(1., .9, .72) * exp(-v.x * 1.7 - v.y * 150.) * .5 * uEmbLuz.x;
  }
  if (uEmb.w > .003) {
    vec2 p = (q - uEmb.xy) * vec2(uAsp, 1.) / (uEmb.z * .5);
    vec4 e = emblema(p, uEmbLuz.y, 1.4 / (uEmb.z * .5 * uRes.y));
    c = mix(c, e.rgb, e.a * uEmb.w);
  }

  // Polvo en el aire: dorado con el sol, claro con el reflector.
  if (uPolvo.x > .004) {
    float p = mota(q, 7., .05, 1.) * .5 + mota(q, 12., .035, 17.) * .38 + mota(q, 21., .02, 41.) * .26;
    c += mix(vec3(1., .95, .86), vec3(1., .78, .45), 1. - uNoche) * p * uPolvo.x;
  }

  // Las orillas se funden con la noche de la página.
  c = mix(c, NOCHE, uOrilla.x * smoothstep(.26, 0., q.y) + uOrilla.y * smoothstep(.2, .012, 1. - q.y));
  // Un grano mínimo: sin él, lo oscuro sale a franjas.
  c += (azar2(gl_FragCoord.xy + fract(uT) * 61.) - .5) / 150.;
  color = vec4(c, 1.);
}`;
