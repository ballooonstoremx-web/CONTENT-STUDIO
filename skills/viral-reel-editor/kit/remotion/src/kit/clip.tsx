// Tomas de video y foto: zoom continuo, golpe de zoom al beat, whip in/out, velocidad.
import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, interpolate, staticFile, useCurrentFrame, Easing, random} from 'remotion';
import {clamp} from './tiempo';

export type ClipP = {
  /** Archivo en public/clips/<name>.mp4 (lo crea scripts/cortar.py). */
  name: string;
  dur: number;
  /** Cuadro de inicio dentro del clip y velocidad extra (speed ramp). */
  start?: number;
  rate?: number;
  /** Zoom inicial y final (1 = cuadro completo). Úsalo para quitar espacio vacío. */
  z0?: number;
  z1?: number;
  /** Punto de anclaje del zoom en % (dónde está la acción). */
  ox?: number;
  oy?: number;
  /** Golpe de zoom al entrar (0.08–0.14 sincroniza con el beat). */
  punch?: number;
  whipIn?: boolean;
  whipOut?: boolean;
};

export const Clip: React.FC<ClipP> = ({name, start = 0, rate = 1, z0 = 1, z1 = 1.06, ox = 50, oy = 50, punch = 0, whipIn, whipOut, dur}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, dur], [0, 1], clamp);
  let z = z0 + (z1 - z0) * Easing.inOut(Easing.quad)(p);
  z *= 1 + punch * Math.exp(-f / 3.5);
  let ty = 0, blur = 0;
  if (whipIn && f < 5) { const k = 1 - f / 5; ty += 260 * k * k; blur = Math.max(blur, 22 * k); }
  if (whipOut && f > dur - 5) { const k = (f - (dur - 5)) / 5; ty -= 260 * k * k; blur = Math.max(blur, 22 * k); }
  return <AbsoluteFill style={{overflow: 'hidden', background: 'black'}}>
    <OffthreadVideo src={staticFile(`clips/${name}.mp4`)} muted startFrom={start} playbackRate={rate}
      style={{width: '100%', height: '100%', transform: `translateY(${ty}px) scale(${z})`, transformOrigin: `${ox}% ${oy}%`, filter: blur ? `blur(${blur}px)` : undefined}} />
  </AbsoluteFill>;
};

/** Foto real del producto/resultado (public/<src>). Nunca una imagen generada. */
export const Foto: React.FC<{src: string; z: number; origen?: string; posicion?: string; sx?: number; sy?: number}> =
({src, z, origen = '50% 50%', posicion = '50% 50%', sx = 0, sy = 0}) => (
  <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: posicion,
    transform: `translate(${sx}px, ${sy}px) scale(${z})`, transformOrigin: origen}} />
);

/** Temblor corto para impactos: devuelve [dx, dy] que se apaga en `n` cuadros. */
export const temblor = (f: number, n = 9, fuerza = 1.8): [number, number] => {
  const s = f < n ? (n - f) * fuerza : 0;
  return [(random(f) - 0.5) * s, (random(f + 7) - 0.5) * s];
};

/** Empuje hacia adelante con desenfoque y blanco: transición a la revelación. */
export const Empuje: React.FC<{name: string; dur: number; oy?: number; rate?: number}> = ({name, dur, oy = 20, rate = 1.3}) => {
  const f = useCurrentFrame(); const k = f / dur;
  return <AbsoluteFill>
    <AbsoluteFill style={{filter: `blur(${k * k * 18}px)`}}><Clip name={name} dur={dur} z0={1.0} z1={2.4} oy={oy} rate={rate} /></AbsoluteFill>
    <AbsoluteFill style={{background: 'white', opacity: interpolate(k, [0.5, 1], [0, 1], clamp)}} />
  </AbsoluteFill>;
};
