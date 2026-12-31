import { abrir, cerrar, soportaAvif } from "@/components/giro/cuadros";
import { getMedia } from "@/lib/media";
import { asset } from "@/lib/site";
import { FRAGMENTO, VERTICE } from "./telon.glsl";

/**
 * El lienzo de la escena del 002 (WebGL 2). Baja las fotos, calcula los encuadres y pinta lo que
 * digan los números de `Estado`; quien los mueve es vuelta/pelicula.ts.
 *
 * Los encuadres están hechos para que cada persona caiga en el mismo lugar de la pantalla en las
 * dos fotos: por eso, al girar su hoja, parece que se volteó.
 */

/** Todo lo que se mueve. Son puros números para que GSAP los lleve de un lado a otro. */
export interface Estado {
  /** Cámara del atardecer: 0 → 1 se acerca; `amplio` = 1 abre el cuadro para que quepan los cuatro. */
  empuje: number;
  amplio: number;
  /** Se va la luz: primero la última, luego la noche cerrada. */
  ocaso: number;
  noche: number;
  sol: number;
  solY: number;
  /** "Drop" y "001": desplazamiento (en anchos de pantalla) y presencia. */
  dropX: number;
  dropA: number;
  unoX: number;
  unoA: number;
  /** El viento se lleva las letras (0 → 1.1). */
  viento: number;
  /** La estrella: presencia, tamaño, ángulo, resplandor y su viaje al pecho de la sudadera. */
  estrella: number;
  tam: number;
  angulo: number;
  brillo: number;
  destello: number;
  vuelo: number;
  largo: number;
  estelas: number;
  /** Radio de la luz que alcanza las espaldas, en pantallas de alto. */
  onda: number;
  /** Las cuatro hojas: 0 = de espaldas, 1 = de frente. */
  h0: number;
  h1: number;
  h2: number;
  h3: number;
  fuga: number;
  /** Cámara de la noche: 1 = de cerca, 0 = el grupo completo. `deriva` sigue empujando despacio. */
  zoom: number;
  deriva: number;
  luz: number;
  haz: number;
  /** Cada número del 002. */
  d0: number;
  d1: number;
  d2: number;
  pecho: number;
  pisoA: number;
  pisoB: number;
  orillaA: number;
  orillaB: number;
  polvo: number;
  rafaga: number;
}

export const estadoInicial = (): Estado => ({
  empuje: 0,
  amplio: 0,
  ocaso: 0,
  noche: 0,
  sol: 1,
  solY: 0.02,
  dropX: -0.16,
  dropA: 0,
  unoX: 0.16,
  unoA: 0,
  viento: 0,
  estrella: 0,
  tam: 0.1,
  angulo: 0,
  brillo: 0,
  destello: 0,
  vuelo: 0,
  largo: 0,
  estelas: 0,
  onda: 0,
  h0: 0,
  h1: 0,
  h2: 0,
  h3: 0,
  fuga: 0,
  zoom: 1,
  deriva: 0,
  luz: 0.35,
  haz: 0,
  d0: 0,
  d1: 0,
  d2: 0,
  pecho: 0,
  pisoA: 0,
  pisoB: 0,
  orillaA: 1,
  orillaB: 0,
  polvo: 0,
  rafaga: 0,
});

export interface Medidas {
  /** Alto del encabezado y margen de la página, en px. */
  cabeza: number;
  margen: number;
}

export interface Telon {
  mide: (m: Medidas) => void;
  pinta: (s: Estado, tiempo: number, puntero: { x: number; y: number; k: number }) => void;
  /** Arma el lienzo y baja las fotos. Se cumple cuando ya está todo; falla si no se puede. */
  carga: () => Promise<void>;
  /** Qué ya se puede enseñar. */
  hay: { programa: boolean; tarde: boolean; noche: boolean };
  /** Avisa cuánto tardó el cuadro: si el aparato no alcanza, baja la resolución. */
  ritmo: (ms: number) => void;
  suelta: () => void;
}

/** Rectángulo de una foto en la pantalla, en px. */
interface Cuadro {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Medidas sobre las fotos, de 0 a 1. */
const FOTO = {
  compu: {
    tarde: 1491 / 1055,
    noche: 16 / 9,
    /** Orillas entre persona y persona, y a qué altura van las cabezas. */
    cortes: [0.2225, 0.437, 0.723],
    // Cuánto más ancha va la foto de noche para que cada quien caiga en su lugar, y su corrimiento.
    escala: 1.696,
    corre: -0.5856,
    cabezas: [0.29, 0.326],
    /** La estrella bordada de la Sudadera Órbita. */
    pecho: { x: 0.5394, y: 0.5704, w: 0.0848 },
  },
  celular: {
    tarde: 941 / 1672,
    noche: 9 / 16,
    cortes: [0.218, 0.44, 0.745],
    escala: 1.25,
    corre: -0.1748,
    cabezas: [0.3275, 0.435],
    pecho: { x: 0.3891, y: 0.5654, w: 0.1348 },
  },
} as const;

/** Centro y ancho de la estrella dentro del relieve (los imprime scripts/build-vuelta.mjs). */
const ESTRELLA = { x: 0.4639, y: 0.499, w: 0.709 };

const LETRA = { arriba: 0.704 } as const;

type Textura = "tTarde" | "tOcaso" | "tMTarde" | "tNoche" | "tMNoche" | "tLetras" | "tEmblema";
const UNIDADES: Record<Textura, number> = { tTarde: 0, tOcaso: 1, tMTarde: 2, tNoche: 3, tMNoche: 4, tLetras: 5, tEmblema: 6 };

/** `alPerder`: el aparato se quedó sin memoria de video (pasa en celular al dejar la página atrás). */
export function creaTelon(canvas: HTMLCanvasElement, vertical: boolean, alPerder: () => void): Telon | null {
  // Sin tarjeta gráfica (aceleración apagada, equipo muy viejo) se trabaría: mejor la foto quieta.
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
  if (!gl) return null;

  let fuera = false;
  const compila = (tipo: number, codigo: string) => {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, codigo);
    gl.compileShader(s);
    return s;
  };
  const programa = gl.createProgram()!;
  gl.attachShader(programa, compila(gl.VERTEX_SHADER, VERTICE));
  gl.attachShader(programa, compila(gl.FRAGMENT_SHADER, FRAGMENTO));
  gl.bindAttribLocation(programa, 0, "a");
  gl.linkProgram(programa);
  /** Se arma en otro hilo donde se puede; preguntar antes de tiempo congelaría la página. */
  const paralelo = gl.getExtension("KHR_parallel_shader_compile") as { COMPLETION_STATUS_KHR: number } | null;
  const armado = async () => {
    for (let i = 0; i < 600; i++) {
      if (fuera) throw new Error("La escena ya no está en la página");
      if (!paralelo || gl.getProgramParameter(programa, paralelo.COMPLETION_STATUS_KHR)) break;
      await new Promise((r) => window.setTimeout(r, 16));
    }
    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) {
      if (process.env.NODE_ENV !== "production") for (const s of gl.getAttachedShaders(programa) ?? []) console.error(gl.getShaderInfoLog(s));
      throw new Error("No se pudo armar el lienzo");
    }
    gl.useProgram(programa);
    for (const nombre of Object.keys(UNIDADES) as Textura[]) gl.uniform1i(u(nombre), UNIDADES[nombre]);
    hay.programa = true;
  };
  // Un solo triángulo que cubre la pantalla.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  const lugares = new Map<string, WebGLUniformLocation | null>();
  const u = (nombre: string) => {
    if (!lugares.has(nombre)) lugares.set(nombre, gl.getUniformLocation(programa, nombre));
    return lugares.get(nombre)!;
  };

  // ── Texturas ───────────────────────────────────────────────────────────────
  const texturas = {} as Record<Textura, WebGLTexture>;
  for (const nombre of Object.keys(UNIDADES) as Textura[]) {
    const t = gl.createTexture()!;
    texturas[nombre] = t;
    gl.activeTexture(gl.TEXTURE0 + UNIDADES[nombre]);
    gl.bindTexture(gl.TEXTURE_2D, t);
    // Un punto negro mientras llega la buena.
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }
  const maxima = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
  const FORMATOS = { rgb: [gl.RGB8, gl.RGB], rg: [gl.RG8, gl.RG], r: [gl.R8, gl.RED] } as const;
  const sube = (nombre: Textura, fuente: TexImageSource, formato: keyof typeof FORMATOS, niveles = true) => {
    const [interno, externo] = FORMATOS[formato];
    gl.activeTexture(gl.TEXTURE0 + UNIDADES[nombre]);
    gl.bindTexture(gl.TEXTURE_2D, texturas[nombre]);
    gl.texImage2D(gl.TEXTURE_2D, 0, interno, externo, gl.UNSIGNED_BYTE, fuente);
    // Las versiones chicas evitan que chispee y, de paso, son el desenfoque de las sombras.
    if (niveles) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, niveles ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  };

  // ── Medidas ────────────────────────────────────────────────────────────────
  const foto = vertical ? FOTO.celular : FOTO.compu;
  let W = 0;
  let H = 0;
  let dpr = 1;
  let calidad = 1;
  let cabeza = 64;
  let margen = 18;
  let cortes: [number, number, number] = [0.25, 0.5, 0.75];
  let centro = { x: 0.5, y: 0.45, tam: 0.6 };
  let numeros = { x: [0.2, 0.5, 0.8], corte: [0.35, 0.65] };
  let canto: [number, number] = [0, 0];
  let perdido = false;

  /** Encuadre del atardecer. Al anochecer, en celular, se abre para que quepan los cuatro. */
  const cuadroTarde = (empuje: number, amplio: number): Cuadro => {
    const r = foto.tarde;
    if (vertical && amplio > 0.5) {
      const w = Math.max(W, H * r) * 1.005;
      return { x: (W - w) / 2, y: (H - w / r) * 0.35, w, h: w / r };
    }
    const w = vertical ? Math.max(1.28 * W, H * r * 1.3) : Math.max(1.02 * W, 1.08 * H * r);
    const h = w / r;
    const [ox, oy, cerca, baja] = vertical ? [0.53, 0.22, 0.15, 0.2] : [0.5, 0.08, 0.18, 0.24];
    const s = 1 + cerca * empuje;
    const x0 = vertical ? W / 2 - w * 0.53 : (W - w) / 2;
    const y0 = vertical ? 0 : -0.008 * H;
    const sobra = Math.max(0, y0 + h - H);
    return { x: x0 + ox * w * (1 - s), y: y0 + oy * h * (1 - s) - sobra * baja * empuje, w: w * s, h: h * s };
  };

  /** Encuadre final de la noche: el grupo completo, con lugar para la frase. */
  const cuadroFinal = (deriva: number): Cuadro => {
    const r = foto.noche;
    const w = vertical ? Math.max(W, Math.min(1.1 * W, H * r)) : Math.max(W, H * r);
    const h = w / r;
    const s = 1 + 0.045 * deriva;
    const x = (W - w) * (vertical ? 0.5 : 0.66);
    const y = (H - h) * (vertical ? 0.62 : 0.32);
    return { x: x + foto.pecho.x * w * (1 - s), y: y + foto.pecho.y * h * (1 - s), w: w * s, h: h * s };
  };

  /** De cerca (z = 1) cada quien está donde estaba de espaldas; de ahí la cámara se aleja. */
  const cuadroNoche = (z: number, deriva: number): Cuadro => {
    const fin = cuadroFinal(deriva);
    if (z < 0.0005) return fin;
    const a = cuadroTarde(1, 1);
    const w1 = a.w * foto.escala;
    const h1 = w1 / foto.noche;
    const x1 = a.x + a.w * foto.corre;
    const y1 = a.y + a.h * foto.cabezas[0] - h1 * foto.cabezas[1];
    const w = fin.w * Math.pow(w1 / fin.w, z);
    // Crece alrededor de un punto fijo: se siente como alejarse, no como deslizarse.
    const k = Math.abs(w1 - fin.w) < 1 ? z : (w - fin.w) / (w1 - fin.w);
    return { x: fin.x + (x1 - fin.x) * k, y: fin.y + (y1 - fin.y) * k, w, h: w / foto.noche };
  };

  const pon4 = (nombre: string, r: Cuadro) => gl.uniform4f(u(nombre), -r.x / r.w, -r.y / r.h, W / r.w, H / r.h);

  /** "Drop 001" (rojo) y "002" (verde), dibujados con la letra de la página. */
  const pintaLetras = () => {
    const k = Math.min(dpr, 1.5, 2048 / W, 2048 / H, maxima / Math.max(W, H));
    const hoja = document.createElement("canvas");
    hoja.width = Math.round(W * k);
    hoja.height = Math.round(H * k);
    const c = hoja.getContext("2d");
    if (!c) return;
    c.scale(k, k);
    c.globalCompositeOperation = "lighter";
    c.textBaseline = "alphabetic";
    const familia = getComputedStyle(canvas).fontFamily;
    const cw = W / 100;
    const ch = H / 100;
    const escribe = (texto: string, px: number, aire: number, x: number, y: number, lado: "izq" | "der") => {
      const letras = Array.from(texto, (l) => ({ l, w: c.measureText(l).width + aire * px }));
      const total = letras.reduce((s, l) => s + l.w, 0) - aire * px;
      let cx = lado === "izq" ? x : x - total;
      for (const { l, w } of letras) {
        c.fillText(l, cx, y);
        cx += w;
      }
    };

    // Atardecer: las mismas medidas que "En el" y "te dimos la" (Vuelta.module.css).
    const chica = vertical ? Math.min(13 * cw, 6.4 * ch) : Math.min(5 * cw, 7.4 * ch);
    const px = vertical ? Math.min(32 * cw, 17.4 * ch) : Math.min(13.6 * cw, 28 * ch);
    const arriba = cabeza + (vertical ? 3.8 : 5) * ch + chica * 0.74;
    c.fillStyle = "#f00";
    c.font = `850 expanded ${px}px ${familia}`;
    escribe("Drop", px, -0.04, margen - (vertical ? 2 : 0.6 * cw), arriba + px * LETRA.arriba, "izq");
    if (vertical) {
      const px2 = Math.min(41.4 * cw, 22.5 * ch);
      c.font = `850 expanded ${px2}px ${familia}`;
      escribe("001", px2, -0.04, margen - 2, arriba + 1.8 * ch + px * 0.74 + px2 * LETRA.arriba, "izq");
    } else escribe("001", px, -0.04, W - margen, arriba + px * LETRA.arriba, "der");

    // Noche: de orilla a orilla de la pared.
    const fin = cuadroFinal(0);
    const pn = vertical ? Math.min(70 * cw, 40 * ch) : Math.min(32.6 * cw, 72 * ch);
    const top = vertical ? fin.y + 0.15 * fin.h : cabeza + 3.2 * ch;
    const [x0, ancho] = vertical ? [3.4 * cw, 93.2 * cw] : [3.6 * cw, 92.4 * cw];
    c.fillStyle = "#0f0";
    c.font = `900 ${vertical ? "extra-condensed" : "expanded"} ${pn}px ${familia}`;
    const anchos = ["0", "0", "2"].map((d) => c.measureText(d).width);
    const hueco = (ancho - anchos.reduce((a, b) => a + b, 0)) / 2;
    let x = x0;
    const centros: number[] = [];
    const finales: number[] = [];
    ["0", "0", "2"].forEach((d, i) => {
      c.fillText(d, x, top + pn * LETRA.arriba);
      centros.push((x + anchos[i]! / 2) / W);
      finales.push((x + anchos[i]! + hueco / 2) / W);
      x += anchos[i]! + hueco;
    });
    numeros = { x: centros, corte: finales };
    const paso = (px * 0.05) / 7;
    canto = [(paso * 0.42) / W, paso / H];
    sube("tLetras", hoja, "rg");
    hay.letras = true;
  };

  let repinta = 0;
  const talla = () => {
    // En celular más de 2 puntos por pixel no se nota y sí calienta el teléfono.
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt((vertical ? 1_700_000 : 3_700_000) / (W * H))) * calidad;
    const w = Math.max(2, Math.round(W * dpr));
    const h = Math.max(2, Math.round(H * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
  };

  const mide = (m: Medidas) => {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W || !H || perdido || fuera) return;
    cabeza = m.cabeza;
    margen = m.margen;
    talla();
    const a = cuadroTarde(1, 1);
    cortes = foto.cortes.map((c) => (a.x + c * a.w) / W) as typeof cortes;
    centro = { x: 0.5, y: vertical ? 0.42 : 0.47, tam: vertical ? Math.min(W * 1.02, H * 0.5) / H : Math.min(H * 0.68, W * 0.44) / H };
    if (!hay.fuente) return;
    window.clearTimeout(repinta);
    if (hay.letras) repinta = window.setTimeout(() => !fuera && !perdido && pintaLetras(), 140);
    else pintaLetras();
  };

  // ── Descargas ──────────────────────────────────────────────────────────────
  const hay = { programa: false, tarde: false, ocaso: false, noche: false, letras: false, fuente: false };
  /** Presencia de cada cosa: sube sola en cuanto llega, para que nada aparezca de golpe. */
  const luz = { tarde: 0, ocaso: 0, noche: 0, letras: 0 };
  const cancela = new AbortController();

  const baja = async (ruta: string, formato: keyof typeof FORMATOS, nombre: Textura) => {
    const res = await fetch(ruta, { signal: cancela.signal });
    if (!res.ok) throw new Error(`${ruta}: ${res.status}`);
    const imagen = await abrir(await res.blob());
    // Una por cuadro: subirlas juntas a la tarjeta de video daría un tirón al bajar.
    await new Promise(requestAnimationFrame);
    if (!fuera && !perdido) sube(nombre, imagen, formato);
    cerrar(imagen);
  };
  const deVuelta = (nombre: string, ext: string) => asset(`/media/vuelta/${nombre}.${ext}`);
  const justa = (anchos: number[], ancho: number) => anchos.find((a) => a >= ancho) ?? anchos.at(-1)!;

  const carga = async () => {
    await armado();
    const avif = await soportaAvif();
    const ext = avif ? "avif" : "webp";
    const pide = window.devicePixelRatio > 2 ? 2 : window.devicePixelRatio || 1;
    const m = getMedia(vertical ? "campana-jardin-v" : "campana-jardin-cerca");
    const lista = m?.[ext] ?? [];
    const tardeW = justa(lista.map(([w]) => w), cuadroTarde(0, 0).w * pide * 0.9);
    const tarde = lista.find(([w]) => w === tardeW)?.[1];
    const lado = vertical ? "v" : "h";
    const nocheW = justa(vertical ? [720, 1080, 1440] : [1200, 1920, 2400], cuadroFinal(0).w * pide * (vertical ? 1 : 1.15));
    const ocasoW = justa(vertical ? [640, 941] : [900, 1491], cuadroTarde(0, 0).w * pide * 0.7);

    const letras = Promise.all(["850 40px", "900 40px"].map((f) => document.fonts.load(`${f} ${getComputedStyle(canvas).fontFamily}`, "Drop 0123")))
      .catch(() => undefined)
      .then(() => {
        hay.fuente = true;
        if (W && !fuera) pintaLetras();
      });
    const primero = Promise.all([tarde ? baja(asset(tarde), "rgb", "tTarde") : Promise.reject(new Error("sin foto")), baja(deVuelta(`mascara-tarde-${lado}-${vertical ? 720 : 1200}`, "webp"), "r", "tMTarde"), letras]).then(() => {
      hay.tarde = true;
    });
    await primero;
    await Promise.all([
      baja(deVuelta(`ocaso-${lado}-${ocasoW}`, ext), "rgb", "tOcaso").then(() => {
        hay.ocaso = true;
      }),
      baja(deVuelta("emblema-relieve", "webp"), "rg", "tEmblema"),
      Promise.all([baja(deVuelta(`noche-${lado}-${nocheW}`, ext), "rgb", "tNoche"), baja(deVuelta(`mascara-noche-${lado}-${vertical ? 900 : 1600}`, "webp"), "r", "tMNoche")]).then(() => {
        hay.noche = true;
      }),
    ]);
  };

  // ── Pintar ─────────────────────────────────────────────────────────────────
  let antes = 0;
  const pinta: Telon["pinta"] = (s, t, puntero) => {
    if (!W || !hay.programa || perdido || fuera) return;
    const dt = Math.min(0.1, Math.max(0, t - antes));
    antes = t;
    for (const k of ["tarde", "ocaso", "noche", "letras"] as const) if (hay[k] && luz[k] < 1) luz[k] = Math.min(1, luz[k] + dt * 2.2);

    gl.uniform2f(u("uRes"), canvas.width, canvas.height);
    gl.uniform1f(u("uAsp"), W / H);
    gl.uniform1f(u("uT"), t % 600);
    gl.uniform4f(u("uHay"), luz.tarde, luz.ocaso, luz.noche, luz.letras);
    gl.uniform3f(u("uPunt"), puntero.x, puntero.y, puntero.k);
    pon4("uA", cuadroTarde(s.empuje, s.amplio));
    const noche = cuadroNoche(s.zoom, s.deriva);
    pon4("uB", noche);
    pon4("uBf", cuadroFinal(0));

    gl.uniform1f(u("uOcaso"), s.ocaso);
    gl.uniform1f(u("uNoche"), s.noche);
    gl.uniform1f(u("uViento"), s.viento);
    gl.uniform3f(u("uSol"), vertical ? 0.08 : 0.03, s.solY, s.sol);
    gl.uniform4f(u("uPal"), s.dropX, s.dropA, s.unoX, s.unoA);
    // En compu "Drop" va a la izquierda y "001" a la derecha; en celular, uno arriba del otro.
    const cw = W / 100;
    const ch = H / 100;
    const mitad = vertical ? (cabeza + 3.8 * ch + 0.74 * Math.min(13 * cw, 6.4 * ch) + 0.74 * Math.min(32 * cw, 17.4 * ch) + 0.9 * ch) / H : 0.52;
    gl.uniform2f(u("uCorte"), vertical ? 1 : 0, mitad);
    gl.uniform2f(u("uCanto"), canto[0], canto[1]);

    // La estrella nace al centro y termina bordada en el pecho de la Órbita.
    const p = foto.pecho;
    const pecho = { x: (noche.x + p.x * noche.w) / W, y: (noche.y + p.y * noche.h) / H, tam: (p.w * noche.w) / ESTRELLA.w / H };
    const v = s.vuelo;
    const tam = centro.tam * s.tam * Math.pow(pecho.tam / centro.tam, v);
    const corrido = v * tam * (H / W);
    const x = centro.x + (pecho.x - centro.x) * v + (0.5 - ESTRELLA.x) * corrido;
    const y = centro.y + (pecho.y - centro.y) * v - Math.sin(Math.PI * v) * 0.05;
    gl.uniform4f(u("uEmb"), x, y, tam, s.estrella);
    gl.uniform3f(u("uEmbLuz"), s.brillo, s.angulo, s.destello);
    gl.uniform2f(u("uEstelas"), s.largo, s.estelas);
    gl.uniform1f(u("uOnda"), s.onda);
    gl.uniform1f(u("uAlto"), centro.y);
    gl.uniform3f(u("uPecho"), pecho.x, pecho.y, s.pecho);

    gl.uniform3f(u("uHojas"), cortes[0], cortes[1], cortes[2]);
    gl.uniform4f(u("uGiro"), s.h0, s.h1, s.h2, s.h3);
    gl.uniform1f(u("uFuga"), s.fuga);
    gl.uniform1f(u("uLuz"), s.luz);
    gl.uniform1f(u("uHaz"), s.haz);
    gl.uniform3f(u("uDig"), s.d0, s.d1, s.d2);
    gl.uniform3f(u("uDigX"), numeros.x[0]!, numeros.x[1]!, numeros.x[2]!);
    gl.uniform2f(u("uDigCorte"), numeros.corte[0]!, numeros.corte[1]!);
    gl.uniform2f(u("uPiso"), s.pisoA, s.pisoB);
    gl.uniform2f(u("uOrilla"), s.orillaA, s.orillaB);
    gl.uniform2f(u("uPolvo"), s.polvo, s.rafaga);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // ── Ritmo: si el aparato no alcanza, menos pixeles antes que menos cuadros ──
  let lentos = 0;
  const ritmo = (ms: number) => {
    lentos = ms > 24 && ms < 200 ? lentos + 1 : Math.max(0, lentos - 0.5);
    if (lentos < 14 || calidad <= 0.5) return;
    lentos = 0;
    calidad *= 0.8;
    talla();
  };

  const seFue = (e: Event) => {
    e.preventDefault();
    perdido = true;
    alPerder();
  };
  canvas.addEventListener("webglcontextlost", seFue);

  return {
    mide,
    pinta,
    carga,
    hay,
    ritmo,
    suelta: () => {
      fuera = true;
      cancela.abort();
      window.clearTimeout(repinta);
      canvas.removeEventListener("webglcontextlost", seFue);
      for (const t of Object.values(texturas)) gl.deleteTexture(t);
      gl.deleteProgram(programa);
    },
  };
}
