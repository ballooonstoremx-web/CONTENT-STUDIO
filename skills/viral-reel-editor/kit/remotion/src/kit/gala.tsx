// Estética «gala» (negro, dorado, plateado) y arreglos de inspiración armados SOLO con fotos reales
// del catálogo: cada globo conserva su diseño y proporción; el tamaño sigue la medida real (pulgadas).
import React from 'react';
import {AbsoluteFill, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {clamp, ease} from './tiempo';

export const ORO = 'linear-gradient(100deg, #9c7a2e 0%, #f7e3a1 35%, #c9a24b 55%, #fff4c9 70%, #a8842f 100%)';

/** Texto con relleno dorado y brillo que lo recorre. */
export const TextoOro: React.FC<{children: React.ReactNode; size: number; brillo?: number; fuente?: string; peso?: number; espacio?: number}> =
({children, size, brillo = 0, fuente = 'Pop', peso = 700, espacio = 0}) => {
  const f = useCurrentFrame();
  const s = interpolate((f - brillo) % 90, [0, 30], [-30, 130], clamp);
  return <span style={{display: 'inline-block', fontFamily: `${fuente}, Emo`, fontWeight: peso, fontSize: size, letterSpacing: espacio, lineHeight: 1.08,
    backgroundImage: `linear-gradient(110deg, transparent ${s - 10}%, rgba(255,255,255,.95) ${s}%, transparent ${s + 10}%), ${ORO}`,
    WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', filter: 'drop-shadow(0 4px 10px rgba(0,0,0,.7))', padding: '0 8px'}}>{children}</span>;
};

/** Aparición elegante: sube, enfoca y aclara. Ya es visible al 45 % en su primer cuadro si `visibleDesde0`. */
export const Aparece: React.FC<{at: number; children: React.ReactNode; dur?: number; visibleDesde0?: boolean}> = ({at, children, dur = 14, visibleDesde0}) => {
  const f = useCurrentFrame();
  const k0 = visibleDesde0 ? 0.45 : 0;
  const k = k0 + (1 - k0) * interpolate(f, [at, at + dur], [0, 1], {...clamp, easing: ease});
  if (f < at && !visibleDesde0) return null;
  return <div style={{opacity: k, transform: `translateY(${(1 - k) * 40}px)`, filter: `blur(${(1 - k) * 10}px)`}}>{children}</div>;
};

/** Fondo de gala: negro con resplandor dorado y bokeh que flota. */
export const FondoGala: React.FC<{n?: number}> = ({n = 26}) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, #2b2210 0%, #0d0b07 55%, #000 100%)'}}>
    {Array.from({length: n}).map((_, i) => {
      const sz = 20 + random(i) * 90, x = random(i + 1) * 1080, y0 = random(i + 2) * 1920;
      const y = (y0 - f * (0.6 + random(i + 3) * 1.4) + 1920 * 3) % 2100 - 90;
      const plata = random(i + 4) > 0.65;
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: sz, height: sz, borderRadius: '50%', filter: `blur(${sz / 5}px)`,
        background: plata ? 'rgba(220,225,235,.35)' : 'rgba(230,190,90,.38)', opacity: 0.5 + 0.5 * Math.sin(f / 12 + i)}} />;
    })}
  </AbsoluteFill>;
};

/** Confeti dorado y plateado que cae (celebración). */
export const ConfetiOro: React.FC<{start?: number; n?: number}> = ({start = 0, n = 60}) => {
  const f = useCurrentFrame() - start;
  if (f < 0) return null;
  return <>{Array.from({length: n}).map((_, i) => {
    const x = random(i + 11) * 1080, v = 7 + random(i + 12) * 9, y = -60 - random(i + 13) * 700 + f * v;
    const giro = f * (4 + random(i) * 8), plata = random(i + 14) > 0.6;
    return <div key={i} style={{position: 'absolute', left: x + Math.sin(f / 9 + i) * 30, top: y, width: 14, height: 26, borderRadius: 3,
      background: plata ? 'linear-gradient(90deg,#9aa3ad,#f4f6f8,#9aa3ad)' : ORO, transform: `rotate(${giro}deg) scaleX(${Math.cos(giro / 30)})`, opacity: 0.95}} />;
  })}</>;
};

/** Destello dorado de transición (cubre el corte entre dos escenas). */
export const DestelloOro: React.FC<{dur?: number}> = ({dur = 12}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 3, dur], [0, 0.6, 0], clamp);
  return <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, rgba(255,236,170,1) 0%, rgba(214,170,70,.6) 35%, transparent 75%)', opacity: o, mixBlendMode: 'screen'}} />;
};

export type GloboArreglo = {src: string; aspecto: number; pulgadas: number; x: number; y: number; rot?: number};

/** Arreglo de inspiración: fotos reales del catálogo con hilos hacia un ancla (bouquet / centro de mesa). */
export const Arreglo: React.FC<{globos: GloboArreglo[]; ppp: number; ancla: [number, number]; paso?: number; hilos?: boolean}> =
({globos, ppp, ancla, paso = 4, hilos = true}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  const datos = globos.map((g, i) => {
    const L = g.pulgadas * ppp;
    const w = g.aspecto >= 1 ? L : L * g.aspecto, h = g.aspecto >= 1 ? L / g.aspecto : L;
    const s = spring({frame: f - i * paso, fps, config: {damping: 14, stiffness: 90, mass: 0.9}});
    const fy = Math.sin(f / 22 + i * 1.7) * 9, fr = Math.sin(f / 30 + i) * 1.5;
    return {g, w, h, s, cx: g.x, cy: g.y + fy + (1 - s) * 260, fr};
  });
  return <AbsoluteFill>
    {hilos && <svg width={1080} height={1920} style={{position: 'absolute'}}>
      {datos.map(({cx, cy, h, s}, i) => {
        const x0 = cx, y0 = cy + h / 2 - 6, [ax, ay] = ancla;
        const mx = (x0 + ax) / 2 + Math.sin(f / 18 + i) * 25;
        return <path key={i} d={`M${x0},${y0} C${mx + 40},${y0 + 120} ${mx - 40},${ay - 160} ${ax},${ay}`} stroke="rgba(240,215,150,.85)" strokeWidth={3} fill="none" opacity={s} />;
      })}
      <circle cx={ancla[0]} cy={ancla[1]} r={14} fill="#c9a24b" opacity={datos.length ? datos[0].s : 1} />
    </svg>}
    {datos.map(({g, w, h, s, cx, cy, fr}) =>
      <Img key={g.src} src={staticFile(g.src)} style={{position: 'absolute', left: cx - w / 2, top: cy - h / 2, width: w, height: h, opacity: Math.min(1, s * 1.5),
        transform: `rotate(${(g.rot ?? 0) + fr}deg)`, filter: 'drop-shadow(0 20px 30px rgba(0,0,0,.6))'}} />)}
  </AbsoluteFill>;
};
