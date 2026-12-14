// Efectos de acabado. Ninguno cambia colores ni formas de los globos: van encima o en transición.
import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame} from 'remotion';
import {clamp} from './tiempo';

/** Destellos de estrella en bucle (revelación). zona = [x, y, ancho, alto] en px. */
export const Destellos: React.FC<{start?: number; n?: number; zona?: [number, number, number, number]}> = ({start = 0, n = 18, zona = [160, 330, 760, 700]}) => {
  const f = useCurrentFrame() - start;
  return <>{Array.from({length: n}).map((_, i) => {
    const cx = zona[0] + random(i) * zona[2], cy = zona[1] + random(i + 50) * zona[3];
    const ph = random(i + 100) * 40, t = (f - ph) % 46;
    const o = interpolate(t, [0, 10, 22], [0, 1, 0], clamp);
    const sz = 26 + random(i + 7) * 46;
    return <svg key={i} width={sz} height={sz} viewBox="0 0 10 10" style={{position: 'absolute', left: cx, top: cy, opacity: f > ph ? o : 0, transform: `rotate(${t * 3}deg) scale(${0.4 + o * 0.8})`, filter: 'drop-shadow(0 0 6px white)'}}>
      <path d="M5 0 L6 4 L10 5 L6 6 L5 10 L4 6 L0 5 L4 4 Z" fill="white" /></svg>;
  })}</>;
};

/** Destello blanco de entrada (impacto). */
export const Flash: React.FC<{dur?: number}> = ({dur = 7}) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{background: 'white', opacity: interpolate(f, [0, dur], [1, 0], clamp)}} />;
};

/** Barrido de brillo diagonal (luz que recorre la pieza). */
export const Barrido: React.FC<{desde: number; hasta: number}> = ({desde, hasta}) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [desde, hasta], [-60, 160], clamp);
  return <AbsoluteFill style={{background: `linear-gradient(115deg, transparent ${s - 12}%, rgba(255,255,255,.45) ${s}%, transparent ${s + 12}%)`, mixBlendMode: 'soft-light'}} />;
};

/** Viñeta suave para centrar la mirada. */
export const Vineta: React.FC<{x?: number; y?: number; fuerza?: number}> = ({x = 50, y = 45, fuerza = 0.28}) => (
  <AbsoluteFill style={{background: `radial-gradient(ellipse at ${x}% ${y}%, transparent 55%, rgba(0,0,0,${fuerza}) 100%)`}} />
);

/** Rebobinado tipo cinta (V3): desenfoque + líneas de VHS + rótulo. k va de 0 a 1. */
export const Rebobinado: React.FC<{k: number; texto?: string}> = ({k, texto = '⏪ REWIND'}) => k <= 0 ? null : <>
  <AbsoluteFill style={{background: `repeating-linear-gradient(0deg, rgba(255,255,255,${0.12 * k}) 0 4px, transparent 4px 9px)`}} />
  <div style={{position: 'absolute', top: 260, left: 70, fontFamily: 'Pop, Emo', fontWeight: 800, fontSize: 58, color: 'white', opacity: k, textShadow: '0 4px 14px rgba(0,0,0,.5)'}}>{texto}</div>
</>;
