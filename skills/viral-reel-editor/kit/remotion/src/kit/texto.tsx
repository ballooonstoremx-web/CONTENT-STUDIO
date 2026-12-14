// Estilos de texto animado. Regla: no repetir el mismo estilo dos veces seguidas
// y no usar todos en un mismo reel (ver references/direccion-creativa.md).
import React from 'react';
import {interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {clamp, ease} from './tiempo';
import {color} from './marca';

/** Contorno grueso + sombra: legible sobre cualquier toma. */
export const contorno = (c: string, w = 5) => `${w}px ${w}px 0 ${c}, -${w}px ${w}px 0 ${c}, ${w}px -${w}px 0 ${c}, -${w}px -${w}px 0 ${c}, 0 ${w + 3}px 0 ${c}, 0 14px 30px rgba(0,0,0,.35)`;

/** Entrada «golpe»: llega grande y cae a su tamaño con rebote. */
export const Slam: React.FC<{at: number; children: React.ReactNode; style?: React.CSSProperties; rot?: number}> = ({at, children, style, rot = 0}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  const s = spring({frame: f - at, fps, config: {damping: 13, stiffness: 260, mass: 0.7}});
  if (f < at) return null;
  return <div style={{transform: `scale(${2.2 - 1.2 * s}) rotate(${rot * s}deg)`, opacity: Math.min(1, s * 2), display: 'inline-block', ...style}}>{children}</div>;
};

/** Salida con zoom y desenfoque en 6 cuadros. */
export const Salida: React.FC<{at: number; children: React.ReactNode}> = ({at, children}) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [at, at + 6], [0, 1], clamp);
  if (k >= 1) return null;
  return <div style={{opacity: 1 - k, transform: `scale(${1 + 0.25 * k})`, filter: `blur(${k * 14}px)`}}>{children}</div>;
};

/** Texto con contorno (bloque de hook). */
export const Contorneado: React.FC<{children: React.ReactNode; size: number; fondo?: string; colorTexto?: string}> = ({children, size, fondo, colorTexto = 'white'}) =>
  fondo
    ? <span style={{display: 'inline-block', fontSize: size, color: colorTexto, background: fondo, padding: `${size * 0.11}px ${size * 0.27}px 0`, borderRadius: size * 0.18, boxShadow: '0 16px 40px rgba(0,0,0,.4)'}}>{children}</span>
    : <span style={{display: 'inline-block', fontSize: size, color: colorTexto, textShadow: contorno(color('navy', '#000000'))}}>{children}</span>;

/** Palabra gigante, letra por letra (momentos de «número» o idea clave). */
export const PalabraGigante: React.FC<{word: string; from: number; to: number; y: number; size: number; colorTexto?: string; sub?: string}> =
({word, from, to, y, size, colorTexto = 'white', sub}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const navy = color('navy', '#000000');
  const out = interpolate(f, [to - 5, to], [1, 0], clamp);
  return <div style={{position: 'absolute', top: y, left: 0, right: 0, textAlign: 'center', opacity: out, transform: `translateY(${(1 - out) * -40}px)`}}>
    <div style={{fontFamily: 'Baloo', fontSize: size, lineHeight: 1, letterSpacing: interpolate(f - from, [0, 30], [24, 4], clamp)}}>
      {word.split('').map((ch, i) => {
        const s = spring({frame: f - from - i * 1.6, fps, config: {damping: 11, stiffness: 240}});
        return <span key={i} style={{display: 'inline-block', color: colorTexto, textShadow: contorno(navy, 6), transform: `translateY(${(1 - s) * 120}px) rotate(${(1 - s) * (i % 2 ? 12 : -12)}deg)`, opacity: s}}>{ch === ' ' ? ' ' : ch}</span>;
      })}
    </div>
    {sub && <div style={{marginTop: 6, opacity: interpolate(f - from, [8, 14], [0, 1], clamp)}}>
      <span style={{fontFamily: 'Pop, Emo', fontWeight: 800, fontSize: 46, color: navy, background: 'white', padding: '8px 26px', borderRadius: 30, boxShadow: '0 8px 20px rgba(0,0,0,.25)'}}>{sub}</span></div>}
  </div>;
};

/** Globo de diálogo con máquina de escribir (voz interior / paso). */
export const Burbuja: React.FC<{text: string; from: number; to: number; y: number; x?: number}> = ({text, from, to, y, x = 90}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const navy = color('navy', '#000000');
  const s = spring({frame: f - from, fps, config: {damping: 12, stiffness: 200}});
  const n = Math.floor(interpolate(f - from, [3, 15], [0, text.length], clamp));
  const out = interpolate(f, [to - 4, to], [1, 0], clamp);
  return <div style={{position: 'absolute', top: y, left: x, transform: `scale(${s * out}) rotate(-4deg)`, transformOrigin: '10% 100%'}}>
    <div style={{background: navy, color: 'white', fontFamily: 'Pop, Emo', fontWeight: 800, fontSize: 78, padding: '22px 46px', borderRadius: 48, boxShadow: '0 14px 34px rgba(0,0,0,.35)', whiteSpace: 'nowrap'}}>
      {text.slice(0, n)}<span style={{opacity: (f >> 2) % 2 ? 1 : 0, color: color('yellow', '#FFFFFF')}}>|</span></div>
    <div style={{width: 0, height: 0, borderLeft: '26px solid transparent', borderRight: '26px solid transparent', borderTop: `34px solid ${navy}`, marginLeft: 70}} />
  </div>;
};

/** Letra manuscrita con brillo y estallido de puntos (momento emocional / detalle). */
export const Manuscrita: React.FC<{text: string; from: number; to: number; y: number; colorTexto: string; size: number; puntos?: string}> = ({text, from, to, y, colorTexto, size, puntos}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const s = spring({frame: f - from, fps, config: {damping: 10, stiffness: 150}});
  const wipe = interpolate(f - from, [0, 14], [0, 100], {...clamp, easing: ease});
  const out = interpolate(f, [to - 5, to], [1, 0], clamp);
  return <div style={{position: 'absolute', top: y, left: 0, right: 0, textAlign: 'center', opacity: out}}>
    {puntos && Array.from({length: 12}).map((_, i) => {
      const a = (i / 12) * Math.PI * 2, d = interpolate(f - from, [0, 16], [0, 330 + 60 * random(i)], {...clamp, easing: ease});
      const o = interpolate(f - from, [0, 4, 16, 22], [0, 1, 1, 0], clamp);
      return <div key={i} style={{position: 'absolute', left: 540 + Math.cos(a) * d * 1.3 - 16, top: size * 0.6 + Math.sin(a) * d * 0.55 - 16, width: 32 + 14 * random(i + 9), height: 32 + 14 * random(i + 9), borderRadius: '50%', background: puntos, opacity: o, boxShadow: '0 4px 10px rgba(0,0,0,.2)'}} />;
    })}
    <div style={{display: 'inline-block', transform: `scale(${0.7 + 0.3 * s}) rotate(-6deg)`, clipPath: `inset(-40% ${100 - wipe}% -40% -10%)`,
      fontFamily: 'Paci, Emo', fontSize: size, color: colorTexto, lineHeight: 1.25, textShadow: `0 0 26px rgba(255,255,255,.85), ${contorno('white', 4)}`, padding: '0 30px'}}>{text}</div>
  </div>;
};

/** Etiqueta cinética corta (una por sección; cambia color y giro entre secciones). */
export const Etiqueta: React.FC<{text: string; from: number; to: number; y: number; fondo: string; colorTexto: string; rot: number; size?: number}> = ({text, from, to, y, fondo, colorTexto, rot, size = 98}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const s = spring({frame: f - from, fps, config: {damping: 10, stiffness: 260, mass: 0.6}});
  const out = interpolate(f, [to - 4, to], [1, 0], clamp);
  return <div style={{position: 'absolute', top: y, left: 0, right: 0, textAlign: 'center', opacity: out}}>
    <span style={{display: 'inline-block', transform: `scale(${s}) rotate(${rot}deg)`, fontFamily: 'Baloo, Emo', fontSize: size, lineHeight: 1, color: colorTexto, background: fondo,
      padding: '18px 40px 4px', borderRadius: 28, boxShadow: '0 12px 30px rgba(0,0,0,.35)'}}>{text}</span></div>;
};

/** Medida o cantidad CONFIRMADA por la dueña, con flecha hacia la parte del producto (estilo referencia C).
 *  Si el dato no está confirmado, no se usa este componente. */
export const Medida: React.FC<{text: string; from: number; to: number; x: number; y: number; flecha?: 'izq' | 'der'}> = ({text, from, to, x, y, flecha = 'izq'}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const s = spring({frame: f - from, fps, config: {damping: 12, stiffness: 240}});
  const out = interpolate(f, [to - 4, to], [1, 0], clamp);
  const largo = interpolate(f - from, [2, 10], [0, 90], {...clamp, easing: ease});
  const linea = <div style={{width: largo, height: 6, background: 'white', borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,.4)'}} />;
  return <div style={{position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'center', gap: 10, opacity: out, transform: `scale(${s})`, transformOrigin: flecha === 'izq' ? '0% 50%' : '100% 50%', flexDirection: flecha === 'izq' ? 'row' : 'row-reverse'}}>
    <div style={{width: 22, height: 22, borderRadius: '50%', background: 'white', boxShadow: '0 2px 8px rgba(0,0,0,.4)'}} />
    {linea}
    <span style={{fontFamily: 'Pop, Emo', fontWeight: 800, fontSize: 54, color: color('navy', '#000000'), background: 'white', padding: '10px 26px', borderRadius: 22, boxShadow: '0 8px 22px rgba(0,0,0,.35)', whiteSpace: 'nowrap'}}>{text}</span>
  </div>;
};

/** Marca discreta (p. ej. «Látex Sensacional»): pequeña, semitransparente, abajo a la izquierda. */
export const MarcaDiscreta: React.FC<{text: string; from: number; to: number; y?: number}> = ({text, from, to, y = 1440}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const o = interpolate(f, [from, from + 8, to - 8, to], [0, 1, 1, 0], clamp);
  return <div style={{position: 'absolute', top: y, left: 56, opacity: o * 0.92, transform: `translateX(${(1 - o) * -30}px)`}}>
    <span style={{fontFamily: 'Pop', fontWeight: 700, fontSize: 34, color: 'white', background: 'rgba(18,45,80,.55)', padding: '8px 20px', borderRadius: 18, letterSpacing: 0.5,
      border: '2px solid rgba(255,255,255,.35)'}}>{text}</span></div>;
};

/** Pregunta tipo encuesta con dos botones (cierre que pide comentario). */
export const Encuesta: React.FC<{pregunta: string; a: string; colorA: string; enlace: string; b: string; colorB: string; from: number; to: number; beat: number; y?: number}> =
({pregunta, a, colorA, enlace, b, colorB, from, to, beat, y = 1060}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const navy = color('navy', '#000000');
  const s = spring({frame: f - from, fps, config: {damping: 12, stiffness: 200}});
  const sA = spring({frame: f - from - beat, fps, config: {damping: 8, stiffness: 260}});
  const sB = spring({frame: f - from - 2 * beat, fps, config: {damping: 8, stiffness: 260}});
  const out = interpolate(f, [to - 5, to], [1, 0], clamp);
  const wob = (k: number) => Math.sin((f - from) / 4 + k) * 2;
  const btn = (txt: string, bg: string, sc: number, k: number) => <span style={{display: 'inline-block', transform: `scale(${sc}) rotate(${wob(k)}deg)`, fontFamily: 'Baloo, Emo', fontSize: 104, color: 'white', background: bg,
    padding: '20px 46px 4px', borderRadius: 999, boxShadow: '0 12px 30px rgba(0,0,0,.4)', border: '6px solid white', whiteSpace: 'nowrap'}}>{txt}</span>;
  return <div style={{position: 'absolute', top: y, left: 0, right: 0, textAlign: 'center', opacity: out}}>
    <div style={{transform: `translateY(${(1 - s) * 80}px)`, opacity: s, fontFamily: 'Baloo, Emo', fontSize: 92, color: 'white', textShadow: contorno(navy), lineHeight: 1}}>{pregunta}</div>
    <div style={{marginTop: 30, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 22}}>
      {btn(a, colorA, sA, 0)}
      <span style={{fontFamily: 'Baloo', fontSize: 74, color: 'white', textShadow: contorno(navy, 4), opacity: sB, whiteSpace: 'nowrap'}}>{enlace}</span>
      {btn(b, colorB, sB, 2)}
    </div>
  </div>;
};

const Marcador: React.FC<{fill: number; relleno: string}> = ({fill, relleno}) => (
  <svg width="92" height="112" viewBox="0 0 24 30"><path d="M3 2 h18 v26 l-9 -7 l-9 7 Z" fill={fill > 0 ? relleno : 'none'} stroke="white" strokeWidth="2.6" strokeLinejoin="round"
    style={{clipPath: `inset(${100 - fill * 100}% 0 0 0)`}} /><path d="M3 2 h18 v26 l-9 -7 l-9 7 Z" fill="none" stroke="white" strokeWidth="2.6" strokeLinejoin="round" /></svg>
);

/** CTA «Guarda…» con marcador que se rellena (V2). */
export const Guardar: React.FC<{from: number; linea1: string; linea2: string; y?: number}> = ({from, linea1, linea2, y = 1080}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  if (f < from) return null;
  const navy = color('navy', '#000000'), amarillo = color('yellow', '#FFFFFF');
  const s = spring({frame: f - from, fps, config: {damping: 12, stiffness: 190}});
  const drop = spring({frame: f - from - 8, fps, config: {damping: 8, stiffness: 200}});
  const fill = interpolate(f - from, [16, 26], [0, 1], clamp);
  const pulse = 1 + 0.04 * Math.sin((f - from) / 5) * (f - from > 30 ? 1 : 0);
  return <div style={{position: 'absolute', top: y, left: 60, right: 60, display: 'flex', justifyContent: 'center', transform: `translateY(${(1 - s) * 220}px) scale(${pulse})`, opacity: Math.min(1, s * 1.6)}}>
    <div style={{background: navy, borderRadius: 44, padding: '34px 48px 30px', display: 'flex', alignItems: 'center', gap: 34, boxShadow: '0 18px 44px rgba(0,0,0,.45)', border: `5px solid ${amarillo}`}}>
      <div style={{transform: `translateY(${(1 - drop) * -120}px) scale(${0.6 + 0.4 * drop})`}}><Marcador fill={fill} relleno={amarillo} /></div>
      <div style={{fontFamily: 'Baloo', color: 'white', fontSize: 84, lineHeight: 0.98, textAlign: 'left'}}>
        {linea1}<br /><span style={{color: amarillo}}>{linea2}</span></div>
    </div>
  </div>;
};
