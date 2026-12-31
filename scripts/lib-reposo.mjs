/**
 * Que la vuelta termine enfocándose, sin que nada se encime.
 *
 * Los cuadros del giro van derechitos, pero salen de un video y son suaves. Las fotos de las
 * prendas son nítidas, pero están ladeadas, como colgadas. Antes la foto entraba encima del último
 * cuadro y por un instante se veían dos sudaderas.
 *
 * Aquí se arma la foto en la postura exacta en la que para la vuelta: la silueta y la luz son las
 * del cuadro; la tela, las letras y las costuras, las de la foto. Los demás cuadros no se tocan.
 *
 *   1. empata()  busca cómo enderezar la foto: primero giro y tamaño, luego un acomodo suave (una
 *                malla de pocos puntos, para que nunca se deformen la estrella ni las letras).
 *   2. enfoca()  pone el detalle de la foto donde de verdad coincide y deja el cuadro donde no
 *                (una manga más arriba, el dobladillo que se asoma).
 *
 * Una imagen es { w, h, d } con d = RGBA de 0 a 1, premultiplicado.
 */
import sharp from "sharp";

const paso = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export async function lee(fuente, w, h) {
  const img = sharp(fuente).ensureAlpha();
  const { data, info } = await (w ? img.resize(w, h, { fit: "fill", kernel: "lanczos3" }) : img).raw().toBuffer({ resolveWithObject: true });
  const d = new Float32Array(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] / 255;
    d[i] = (data[i] / 255) * a;
    d[i + 1] = (data[i + 1] / 255) * a;
    d[i + 2] = (data[i + 2] / 255) * a;
    d[i + 3] = a;
  }
  return { w: info.width, h: info.height, d };
}

/** De regreso a algo que sharp entiende. */
export function aSharp({ w, h, d }) {
  const o = Buffer.alloc(w * h * 4);
  for (let i = 0; i < d.length; i += 4) {
    const a = Math.max(0, Math.min(1, d[i + 3]));
    for (let c = 0; c < 3; c++) o[i + c] = a > 0.002 ? Math.max(0, Math.min(255, Math.round((d[i + c] / a) * 255))) : 0;
    o[i + 3] = Math.round(a * 255);
  }
  return sharp(o, { raw: { width: w, height: h, channels: 4 } });
}

const cambia = async (img, w, h) => lee(await aSharp(img).png().toBuffer(), w, h);

/** Muestra suave (bicúbica) para no perder nitidez al enderezar. */
function muestra(img, x, y, o) {
  const { w, h, d } = img;
  o[0] = o[1] = o[2] = o[3] = 0;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  if (x0 < -2 || y0 < -2 || x0 > w + 1 || y0 > h + 1) return o;
  const peso = (t) => {
    const a = Math.abs(t);
    return a <= 1 ? 1.5 * a * a * a - 2.5 * a * a + 1 : a < 2 ? -0.5 * a * a * a + 2.5 * a * a - 4 * a + 2 : 0;
  };
  for (let j = -1; j < 3; j++) {
    const yy = y0 + j;
    if (yy < 0 || yy >= h) continue;
    const py = peso(y - yy);
    for (let i = -1; i < 3; i++) {
      const xx = x0 + i;
      if (xx < 0 || xx >= w) continue;
      const p = py * peso(x - xx);
      const k = (yy * w + xx) * 4;
      o[0] += d[k] * p;
      o[1] += d[k + 1] * p;
      o[2] += d[k + 2] * p;
      o[3] += d[k + 3] * p;
    }
  }
  o[3] = Math.max(0, Math.min(1, o[3]));
  for (let c = 0; c < 3; c++) o[c] = Math.max(0, Math.min(o[3], o[c]));
  return o;
}

function desenfoca(f, w, h, sigma) {
  const r = Math.max(1, Math.ceil(sigma * 2.6));
  const k = Array.from({ length: r * 2 + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma)));
  const t = k.reduce((a, b) => a + b, 0);
  const corre = (en, dx, dy) => {
    const o = new Float32Array(en.length);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let i = -r; i <= r; i++) {
          const xx = Math.max(0, Math.min(w - 1, x + i * dx));
          const yy = Math.max(0, Math.min(h - 1, y + i * dy));
          s += en[yy * w + xx] * k[i + r];
        }
        o[y * w + x] = s / t;
      }
    return o;
  };
  return corre(corre(f, 1, 0), 0, 1);
}

const encima = (a, b) => {
  let i = 0;
  let u = 0;
  for (let k = 3; k < a.d.length; k += 4) {
    i += Math.min(a.d[k], b.d[k]);
    u += Math.max(a.d[k], b.d[k]);
  }
  return i / u;
};

/** Porcentaje de silueta que no coincide entre dos imágenes del mismo tamaño. */
export const desfase = (a, b) => (1 - encima(a, b)) * 100;

const centro = ({ w, h, d }) => {
  let n = 0;
  let sx = 0;
  let sy = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = d[(y * w + x) * 4 + 3];
      n += a;
      sx += a * (x + 0.5);
      sy += a * (y + 0.5);
    }
  return { n, x: sx / n / w, y: sy / n / h };
};

/** Lado de la imagen chica donde se hacen las cuentas. */
const M = 240;

/**
 * Lo que se empata, a escala "sigma": la silueta, el dibujo (letras, líneas, costuras) sin importar
 * qué tan clara es la tela, y dónde hay más dibujo (así se encuentran aunque arranquen lejos).
 */
function rasgos(img, sigma) {
  const m = img.w;
  const e = m / 240;
  const n = m * m;
  const alfa = new Float32Array(n);
  const luz = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    alfa[i] = img.d[i * 4 + 3];
    luz[i] = img.d[i * 4] * 0.3 + img.d[i * 4 + 1] * 0.5 + img.d[i * 4 + 2] * 0.2;
  }
  const peso = desenfoca(alfa, m, m, 9 * e);
  const base = desenfoca(luz, m, m, 9 * e);
  const adentro = desenfoca(alfa, m, m, 2.4 * e);
  const suelto = luz.map((v, i) => (alfa[i] > 0.6 ? v - base[i] / Math.max(0.15, peso[i]) : 0));
  const fuerza = desenfoca(suelto.map((v) => v * v), m, m, 14 * e);
  const puro = suelto.map((v, i) => (v / (Math.sqrt(fuerza[i]) + 0.03)) * 0.5 * paso(0.8, 0.98, adentro[i]));
  const dibujo = desenfoca(puro, m, m, Math.max(0.7, sigma * 0.7 * e));
  const bulto = desenfoca(suelto.map((v, i) => Math.min(1, Math.abs(v) * 7) * paso(0.8, 0.98, adentro[i])), m, m, Math.max(2, sigma * 1.3) * e);
  return [desenfoca(alfa, m, m, sigma * e), dibujo, bulto];
}

const bspline = (t) => [((1 - t) ** 3) / 6, (3 * t ** 3 - 6 * t ** 2 + 4) / 6, (-3 * t ** 3 + 3 * t ** 2 + 3 * t + 1) / 6, t ** 3 / 6];

/** Resuelve A·x = b (A simétrica positiva). */
function cholesky(A, b, n) {
  const L = Float64Array.from(A);
  for (let j = 0; j < n; j++) {
    let s = L[j * n + j];
    for (let k = 0; k < j; k++) s -= L[j * n + k] ** 2;
    const d = Math.sqrt(Math.max(1e-12, s));
    L[j * n + j] = d;
    for (let i = j + 1; i < n; i++) {
      let v = L[i * n + j];
      for (let k = 0; k < j; k++) v -= L[i * n + k] * L[j * n + k];
      L[i * n + j] = v / d;
    }
  }
  const x = Float64Array.from(b);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < i; k++) x[i] -= L[i * n + k] * x[k];
    x[i] /= L[i * n + i];
  }
  for (let i = n - 1; i >= 0; i--) {
    for (let k = i + 1; k < n; k++) x[i] -= L[k * n + i] * x[k];
    x[i] /= L[i * n + i];
  }
  return x;
}

const toma = (f, m, x, y) => {
  const xx = Math.max(0, Math.min(m - 1.001, x));
  const yy = Math.max(0, Math.min(m - 1.001, y));
  const i = Math.floor(xx);
  const j = Math.floor(yy);
  const a = xx - i;
  const b = yy - j;
  return (f[j * m + i] * (1 - a) + f[j * m + i + 1] * a) * (1 - b) + (f[(j + 1) * m + i] * (1 - a) + f[(j + 1) * m + i + 1] * a) * b;
};

/** Cuánto se mueve el punto (x, y) según la malla. */
function mueve({ n, c }, x, y) {
  const fx = x * n;
  const fy = y * n;
  const ix = Math.min(n - 1, Math.max(0, Math.floor(fx)));
  const iy = Math.min(n - 1, Math.max(0, Math.floor(fy)));
  const bx = bspline(fx - ix);
  const by = bspline(fy - iy);
  let ux = 0;
  let uy = 0;
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      const w = by[j] * bx[i];
      const t = ((iy + j) * (n + 3) + ix + i) * 2;
      ux += c[t] * w;
      uy += c[t + 1] * w;
    }
  return [ux, uy];
}

/** Una pasada del acomodo suave: mueve la malla hasta que los rasgos de B caen en los de A. */
function acomoda(malla, A, B, m, { rigidez, vueltas, pesos }) {
  const { n } = malla;
  const N = n + 3;
  const D = N * N * 2;
  const salto = m > 300 ? 3 : 2;
  for (let r = 0; r < vueltas; r++) {
    const H = new Float64Array(D * D);
    const g = new Float64Array(D);
    const idx = new Int32Array(16);
    const pes = new Float64Array(16);
    for (let y = 1; y < m - 1; y += salto)
      for (let x = 1; x < m - 1; x += salto) {
        const i = y * m + x;
        const fx = ((x + 0.5) / m) * n;
        const fy = ((y + 0.5) / m) * n;
        const ix = Math.min(n - 1, Math.floor(fx));
        const iy = Math.min(n - 1, Math.floor(fy));
        const bx = bspline(fx - ix);
        const by = bspline(fy - iy);
        let ux = 0;
        let uy = 0;
        for (let j = 0; j < 4; j++)
          for (let k = 0; k < 4; k++) {
            const t = (iy + j) * N + ix + k;
            const w = by[j] * bx[k];
            idx[j * 4 + k] = t;
            pes[j * 4 + k] = w;
            ux += malla.c[t * 2] * w;
            uy += malla.c[t * 2 + 1] * w;
          }
        const px = x + ux * m;
        const py = y + uy * m;
        let hxx = 0;
        let hxy = 0;
        let hyy = 0;
        let ex = 0;
        let ey = 0;
        for (let k = 0; k < 3; k++) {
          if (!pesos[k]) continue;
          const dif = A[k][i] - toma(B[k], m, px, py);
          const gx = ((toma(B[k], m, px + 1, py) - toma(B[k], m, px - 1, py)) / 2) * m;
          const gy = ((toma(B[k], m, px, py + 1) - toma(B[k], m, px, py - 1)) / 2) * m;
          // Lo que de plano no coincide (una manga que va por otro lado) jala poquito.
          const w = pesos[k] / (1 + (dif / (k ? 0.3 : 0.16)) ** 2);
          hxx += w * gx * gx;
          hxy += w * gx * gy;
          hyy += w * gy * gy;
          ex += w * gx * dif;
          ey += w * gy * dif;
        }
        if (hxx + hyy < 1e-4) continue;
        for (let a = 0; a < 16; a++) {
          const wa = pes[a];
          const ia = idx[a] * 2;
          g[ia] += wa * ex;
          g[ia + 1] += wa * ey;
          for (let b = 0; b < 16; b++) {
            const w = wa * pes[b];
            const ib = idx[b] * 2;
            H[ia * D + ib] += w * hxx;
            H[ia * D + ib + 1] += w * hxy;
            H[(ia + 1) * D + ib] += w * hxy;
            H[(ia + 1) * D + ib + 1] += w * hyy;
          }
        }
      }
    // Rigidez: que la malla no se doble de golpe.
    let traza = 0;
    for (let i = 0; i < D; i++) traza += H[i * D + i];
    const lam = (rigidez * traza) / D;
    const une = (lista) => {
      for (const eje of [0, 1]) {
        let s = 0;
        for (const [t, w] of lista) s += malla.c[t * 2 + eje] * w;
        for (const [t, w] of lista) {
          g[t * 2 + eje] -= lam * w * s;
          for (const [t2, w2] of lista) H[(t * 2 + eje) * D + t2 * 2 + eje] += lam * w * w2;
        }
      }
    };
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const t = j * N + i;
        if (i > 0 && i < N - 1) une([[t - 1, 1], [t, -2], [t + 1, 1]]);
        if (j > 0 && j < N - 1) une([[t - N, 1], [t, -2], [t + N, 1]]);
        if (i < N - 1 && j < N - 1) une([[t, 1.4], [t + 1, -1.4], [t + N, -1.4], [t + N + 1, 1.4]]);
      }
    for (let i = 0; i < D; i++) H[i * D + i] += lam * 0.002 + 1e-6;
    const va = cholesky(H, g, D);
    let mayor = 0;
    for (let i = 0; i < D; i++) {
      malla.c[i] += Math.max(-0.03, Math.min(0.03, va[i]));
      mayor = Math.max(mayor, Math.abs(va[i]));
    }
    if (mayor < 0.0003) break;
  }
}

/** La misma malla con más puntos. */
function afina(vieja, n) {
  const N = n + 3;
  const nueva = { n, c: new Float64Array(N * N * 2) };
  if (!vieja) return nueva;
  for (let r = 0; r < 60; r++)
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const x = Math.max(0, Math.min(1, (i - 1) / n));
        const y = Math.max(0, Math.min(1, (j - 1) / n));
        const [a, b] = mueve(vieja, x, y);
        const [a2, b2] = mueve(nueva, x, y);
        nueva.c[(j * N + i) * 2] += (a - a2) * 0.9;
        nueva.c[(j * N + i) * 2 + 1] += (b - b2) * 0.9;
      }
  return nueva;
}

/** Pinta la foto con cierta postura, en un cuadrado de m. */
function pinta(foto, en, m) {
  const o = { w: m, h: m, d: new Float32Array(m * m * 4) };
  const t = new Float32Array(4);
  for (let y = 0; y < m; y++)
    for (let x = 0; x < m; x++) {
      const [u, v] = en((x + 0.5) / m, (y + 0.5) / m);
      o.d.set(muestra(foto, u * foto.w - 0.5, v * foto.h - 0.5, t), (y * m + x) * 4);
    }
  return o;
}

/** De 0 a 1: qué tanto coincide el dibujo de las dos (1 = calcado). */
function parecido(A, B) {
  let ab = 0;
  let aa = 0;
  let bb = 0;
  for (let i = 0; i < A[1].length; i++) {
    const w = Math.max(A[2][i], B[2][i]);
    ab += A[1][i] * B[1][i] * w;
    aa += A[1][i] ** 2 * w;
    bb += B[1][i] ** 2 * w;
  }
  return ab / Math.sqrt(aa * bb + 1e-9);
}

/**
 * Cómo enderezar la foto para que caiga en el cuadro. Regresa "en(x, y)": para un punto del cuadro
 * (de 0 a 1), qué punto de la foto le toca (también de 0 a 1).
 */
export async function empata(cuadro, foto) {
  const C = await cambia(cuadro, M, M);
  const G = M / 2;
  const Cg = await cambia(cuadro, G, G);
  const Fg = await cambia(foto, G, G);
  const [c, p] = [centro(Cg), centro(Fg)];
  const gira = (ang, esc, dx, dy) => (x, y) => {
    const ax = x - c.x - dx;
    const ay = y - c.y - dy;
    const [co, si] = [Math.cos(ang) / esc, Math.sin(ang) / esc];
    return [ax * co + ay * si + p.x, -ax * si + ay * co + p.y];
  };

  // 1 · Giro, tamaño y lugar. Manda el dibujo; la silueta ayuda (una manga puede ir por otro lado).
  const busca = (q, pasos, sigma, pesos, rondas, m, imgC, imgF) => {
    const A = rasgos(imgC, sigma);
    const nota = (t) => {
      const B = rasgos(pinta(imgF, gira(...t), m), sigma);
      let dif = 0;
      for (let k = 0; k < 3; k++) if (pesos[k]) for (let i = 0; i < m * m; i++) dif += (pesos[k] * (A[k][i] - B[k][i]) ** 2) / (1 + ((A[k][i] - B[k][i]) / 0.4) ** 2);
      return dif;
    };
    let v = nota(q);
    for (let r = 0; r < rondas; r++) {
      for (let i = 0; i < 4; i++)
        for (const s of [1, -1])
          for (let k = 0; k < 6; k++) {
            const t = [...q];
            t[i] += s * pasos[i];
            const nv = nota(t);
            if (nv >= v) break;
            [v, q] = [nv, t];
          }
      pasos = pasos.map((x) => x * 0.5);
    }
    return q;
  };
  // Se arranca desde varios ángulos y gana el que deja el dibujo mejor calcado, no la silueta.
  const e0 = Math.sqrt(c.n / p.n);
  const Ac = rasgos(Cg, 2.6);
  const salidas = [-9, -6, -3, 0, 3, 6, 9].map((g) => {
    const lejos = busca([(g * Math.PI) / 180, e0, 0, 0], [0.03, e0 * 0.03, 0.015, 0.015], 5, [1, 0.6, 1.6], 2, G, Cg, Fg);
    const q = busca(lejos, [0.02, e0 * 0.015, 0.01, 0.01], 2.6, [0.5, 1, 1], 3, G, Cg, Fg);
    return { q, v: parecido(Ac, rasgos(pinta(Fg, gira(...q), G), 2.6)) };
  });
  const mejor = salidas.sort((x, y) => y.v - x.v)[0];
  const F0 = await cambia(foto, M, M);
  const q = busca(mejor.q, [0.006, e0 * 0.006, 0.003, 0.003], 2, [0.5, 1, 0.6], 3, M, C, F0);
  const base = gira(...q);

  // 2 · Acomodo suave, de grueso a fino.
  const D1 = pinta(foto, base, M);
  let malla = null;
  for (const { n, sigma, rigidez, pesos } of [
    { n: 3, sigma: 5, rigidez: 20, pesos: [0.8, 0.6, 1.4] },
    { n: 5, sigma: 3.2, rigidez: 6, pesos: [0.8, 1, 0.8] },
    { n: 8, sigma: 2, rigidez: 2, pesos: [0.8, 1, 0] },
  ]) {
    malla = afina(malla, n);
    acomoda(malla, rasgos(C, sigma), rasgos(D1, sigma), M, { rigidez, vueltas: 12, pesos });
  }
  const m2 = M * 2;
  const C2 = await cambia(cuadro, m2, m2);
  const D2 = pinta(foto, base, m2);
  for (const { n, sigma, rigidez } of [
    { n: 12, sigma: 1.3, rigidez: 1.1 },
    { n: 16, sigma: 0.8, rigidez: 0.8 },
  ]) {
    malla = afina(malla, n);
    acomoda(malla, rasgos(C2, sigma), rasgos(D2, sigma), m2, { rigidez, vueltas: 7, pesos: [0.7, 1, 0] });
  }
  const en = (x, y) => {
    const [ux, uy] = mueve(malla, x, y);
    return base(x + ux, y + uy);
  };
  const puesta = pinta(foto, en, m2);
  const [ra, rb] = [rasgos(C2, 0.8), rasgos(puesta, 0.8)];
  return { en, ladeo: (-q[0] * 180) / Math.PI, antes: desfase(D1, C), despues: desfase(puesta, C2), calca: parecido(ra, rb), dibujos: [ra[1], rb[1]], puesta, C: C2 };
}

/** Cada mancha de dibujo chueco (con su margen) se va completa a la foto o completa al cuadro. */
function enteros(vale, chueco, m, margen) {
  const cerca = new Uint8Array(m * m);
  for (let y = 0; y < m; y++)
    for (let x = 0; x < m; x++) {
      if (chueco[y * m + x] < 0.045) continue;
      for (let dy = -margen; dy <= margen; dy++)
        for (let dx = -margen; dx <= margen; dx++) {
          const [xx, yy] = [x + dx, y + dy];
          if (dx * dx + dy * dy <= margen * margen && xx >= 0 && yy >= 0 && xx < m && yy < m) cerca[yy * m + xx] = 1;
        }
    }
  const o = Float32Array.from(vale);
  const visto = new Uint8Array(m * m);
  for (let i0 = 0; i0 < m * m; i0++) {
    if (!cerca[i0] || visto[i0]) continue;
    const mancha = [i0];
    visto[i0] = 1;
    let afuera = 0;
    for (let q = 0; q < mancha.length; q++) {
      const i = mancha[q];
      if (vale[i] < 0.5) afuera++;
      for (const j of [i - 1, i + 1, i - m, i + m]) {
        if (j < 0 || j >= m * m || visto[j] || !cerca[j]) continue;
        visto[j] = 1;
        mancha.push(j);
      }
    }
    const foto = afuera / mancha.length < 0.04 ? 1 : 0;
    for (const i of mancha) o[i] = foto;
  }
  return o;
}

/**
 * La foto en la postura del cuadro, de "lado" pixeles. "tono" es cuánto hay que subir cada color
 * de los cuadros para que se vean como la foto.
 */
export async function enfoca(cuadro, foto, lado = 1200) {
  const { en, ladeo, antes, despues, calca, dibujos, puesta, C } = await empata(cuadro, foto);
  const m = C.w;
  const e = m / 240;
  const canal = (img, c) => Float32Array.from({ length: m * m }, (_, i) => img.d[i * 4 + c]);
  const luz = (img) => Float32Array.from({ length: m * m }, (_, i) => img.d[i * 4] * 0.3 + img.d[i * 4 + 1] * 0.5 + img.d[i * 4 + 2] * 0.2);

  // Tono general: el video salió un poco distinto a la foto.
  const suma = (img) => {
    const t = [0, 0, 0, 0];
    for (let i = 0; i < m * m; i++) if (C.d[i * 4 + 3] > 0.98 && puesta.d[i * 4 + 3] > 0.98) for (let c = 0; c < 4; c++) t[c] += img.d[i * 4 + c];
    return t.slice(0, 3).map((x) => x / t[3]);
  };
  const [ta, tb] = [suma(puesta), suma(C)];
  const tono = ta.map((x, i) => Math.max(0.75, Math.min(1.35, x / Math.max(0.01, tb[i]))));

  // Dónde sí se vale poner la foto: las dos están completas y se parecen.
  const af = desenfoca(canal(puesta, 3), m, m, 2.2 * e);
  const ac = desenfoca(canal(C, 3), m, m, 2.2 * e);
  const lf = desenfoca(luz(puesta), m, m, 2.6 * e);
  const lc = desenfoca(luz(C), m, m, 2.6 * e);
  const tg = tono[0] * 0.3 + tono[1] * 0.5 + tono[2] * 0.2 || 1;
  // Una línea que está en una y en la otra no: se verían dos.
  const chueco = desenfoca(
    dibujos[0].map((v, i) => {
      const w = dibujos[1][i];
      return Math.max(0, Math.abs(v - w) - 0.34 - 0.45 * Math.max(0, Math.min(Math.abs(v), Math.abs(w)) * Math.sign(v * w)));
    }),
    m,
    m,
    2.4 * e,
  );
  let vale = new Float32Array(m * m);
  for (let i = 0; i < m * m; i++) {
    const claro = Math.max(lf[i], lc[i] * tg);
    const dif = Math.abs(lf[i] - lc[i] * tg) / (0.05 + claro * 0.55);
    vale[i] = paso(0.955, 0.998, af[i]) * paso(0.93, 0.995, ac[i]) * (1 - paso(0.3, 0.62, dif));
  }
  // Un hoyito aislado se rellena; un pedacito suelto se quita.
  vale = desenfoca(vale, m, m, 3 * e).map((x) => paso(0.42, 0.86, x));
  // Un dibujo que no calca se queda entero de un solo lado: la unión nunca pasa por en medio de una
  // letra. Si cabe completo en la foto, manda la foto; si se sale, manda el cuadro.
  vale = enteros(vale, chueco, m, Math.round(3 * e));
  vale = desenfoca(vale, m, m, 2 * e);

  // La luz de cada zona viene del cuadro: así no cambia de golpe al enfocarse.
  const ganancia = [0, 1, 2].map((c) => {
    const f = desenfoca(canal(puesta, c).map((x, i) => x * vale[i]), m, m, 16 * e);
    const k = desenfoca(canal(C, c).map((x, i) => x * vale[i]), m, m, 16 * e);
    return f.map((x, i) => (x > 0.0025 ? Math.max(0.6, Math.min(1.7, (k[i] * tono[c]) / x)) : 1));
  });

  const grande = await cambia(cuadro, lado, lado);
  const o = { w: lado, h: lado, d: new Float32Array(lado * lado * 4) };
  const t = new Float32Array(4);
  const k = new Float32Array(4);
  for (let y = 0; y < lado; y++)
    for (let x = 0; x < lado; x++) {
      const i = (y * lado + x) * 4;
      const a0 = grande.d[i + 3];
      if (a0 < 0.01) continue;
      const [X, Y] = [(x + 0.5) / lado, (y + 0.5) / lado];
      // La orilla del cuadro crecido sale borrosa: se afila tantito.
      const alfa = paso(0.16, 0.84, a0);
      for (let c = 0; c < 3; c++) k[c] = (grande.d[i + c] / a0) * tono[c];
      const p = toma(vale, m, X * m - 0.5, Y * m - 0.5);
      if (p > 0.003) {
        const [u, v] = en(X, Y);
        muestra(foto, u * foto.w - 0.5, v * foto.h - 0.5, t);
        if (t[3] > 0.5) for (let c = 0; c < 3; c++) k[c] = k[c] * (1 - p) + (t[c] / t[3]) * toma(ganancia[c], m, X * m - 0.5, Y * m - 0.5) * p;
      }
      for (let c = 0; c < 3; c++) o.d[i + c] = Math.max(0, Math.min(1, k[c])) * alfa;
      o.d[i + 3] = alfa;
    }
  let cubre = 0;
  let total = 0;
  for (let i = 0; i < m * m; i++) {
    cubre += vale[i] * C.d[i * 4 + 3];
    total += C.d[i * 4 + 3];
  }
  return { imagen: o, tono, ladeo, antes, despues, calca, cubre: (cubre / total) * 100, vale, m };
}

/**
 * Entre la manga y el cuerpo a veces queda un pedacito del fondo blanco del video. Se quita, con la
 * orillita donde se mezcló con la tela. Es para ropa oscura cuyo diseño no trae blanco.
 */
export function sinBlancos(img) {
  const { w, h } = img;
  const v = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const a = img.d[i * 4 + 3];
    v[i] = a > 0.1 ? Math.min(img.d[i * 4], img.d[i * 4 + 1], img.d[i * 4 + 2]) / a : 0;
  }
  const fuera = new Uint8Array(w * h);
  let cola = [];
  for (let i = 0; i < w * h; i++) if (v[i] > 0.72) cola.push(i);
  if (!cola.length) return img;
  for (const i of cola) fuera[i] = 1;
  for (let r = 0; r < 6; r++) {
    const nueva = [];
    for (const i of cola) {
      const x = i % w;
      const y = (i / w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx;
        const yy = y + dy;
        const j = yy * w + xx;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h || fuera[j] || v[j] < 0.2) continue;
        fuera[j] = 1;
        nueva.push(j);
      }
    }
    cola = nueva;
  }
  const d = Float32Array.from(img.d);
  for (let i = 0; i < w * h; i++) if (fuera[i]) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = d[i * 4 + 3] = 0;
  return { w, h, d };
}

/** Sube los colores de un cuadro para que se vean como la foto. */
export function entona(img, tono) {
  const d = Float32Array.from(img.d);
  for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) d[i + c] = Math.min(d[i + 3], d[i + c] * tono[c]);
  return { w: img.w, h: img.h, d };
}
