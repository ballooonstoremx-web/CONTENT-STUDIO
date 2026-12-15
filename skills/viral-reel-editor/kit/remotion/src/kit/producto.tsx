// Piezas para Reels de venta: foto REAL del catálogo (Shopify, solo lectura) sin filtros,
// sin recortes forzados y sin deformar (objectFit: contain). Nunca uses aquí imágenes generadas.
import React from 'react';
import {Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {clamp} from './tiempo';
import {color} from './marca';

/** Tarjeta emergente con la foto oficial del producto, su nombre y su medida (de catalog/Shopify). */
export const FichaProducto: React.FC<{src: string; nombre: string; medida?: string; from: number; to: number;
  x: number; y: number; w?: number; rot?: number; acento?: string}> =
({src, nombre, medida, from, to, x, y, w = 380, rot = -3, acento}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const navy = color('navy', '#000000');
  const s = spring({frame: f - from, fps, config: {damping: 11, stiffness: 230, mass: 0.7}});
  const out = interpolate(f, [to - 4, to], [1, 0], clamp);
  const flota = Math.sin((f - from) / 7) * 6;
  return <div style={{position: 'absolute', left: x, top: y, width: w, transform: `translateY(${flota}px) scale(${s * (0.85 + 0.15 * out)}) rotate(${rot * s}deg)`,
    opacity: out, transformOrigin: '50% 100%'}}>
    <div style={{background: 'white', borderRadius: 34, padding: 18, boxShadow: '0 18px 44px rgba(0,0,0,.45)', border: `6px solid ${acento ?? color('yellow', '#FFFFFF')}`}}>
      <div style={{width: '100%', height: w * 0.82, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <Img src={staticFile(src)} style={{maxWidth: '100%', maxHeight: '100%', objectFit: 'contain'}} />
      </div>
      <div style={{marginTop: 10, fontFamily: 'Pop, Emo', fontWeight: 800, fontSize: w * 0.095, color: navy, textAlign: 'center', lineHeight: 1.1}}>{nombre}</div>
      {medida && <div style={{textAlign: 'center', marginTop: 8}}><span style={{fontFamily: 'Baloo', fontSize: w * 0.11, color: 'white', background: color('pink', '#000000'),
        padding: '6px 22px 0', borderRadius: 999}}>{medida}</span></div>}
    </div>
  </div>;
};

/** Muro de catálogo: fotos reales que entran una por una en la rejilla de beats. */
export const MuroCatalogo: React.FC<{fotos: string[]; from: number; paso: number; cols?: number; y?: number; lado?: number; gap?: number}> =
({fotos, from, paso, cols = 4, y = 470, lado = 228, gap = 20}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  const ancho = cols * lado + (cols - 1) * gap, x0 = (1080 - ancho) / 2;
  return <>{fotos.map((src, i) => {
    const s = spring({frame: f - from - i * paso, fps, config: {damping: 10, stiffness: 260, mass: 0.6}});
    if (f < from + i * paso) return null;
    const cx = x0 + (i % cols) * (lado + gap), cy = y + Math.floor(i / cols) * (lado + gap);
    return <div key={src} style={{position: 'absolute', left: cx, top: cy, width: lado, height: lado, background: 'white', borderRadius: 26, padding: 14,
      boxShadow: '0 10px 26px rgba(0,0,0,.35)', transform: `scale(${s}) rotate(${(1 - s) * (i % 2 ? 14 : -14)}deg)`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <Img src={staticFile(src)} style={{maxWidth: '100%', maxHeight: '100%', objectFit: 'contain'}} />
    </div>;
  })}</>;
};

/** Botón de compra con «toque» de dedo y pulso (CTA de venta aprobado por la dueña). */
export const BotonCompra: React.FC<{linea1: string; linea2: string; from: number; to: number; y?: number; toque?: number}> =
({linea1, linea2, from, to, y = 1080, toque = 20}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const navy = color('navy', '#000000'), amarillo = color('yellow', '#FFFFFF');
  const s = spring({frame: f - from, fps, config: {damping: 12, stiffness: 200}});
  const t = f - from - toque;
  const presion = t >= 0 && t < 8 ? 1 - 0.08 * Math.sin((t / 8) * Math.PI) : 1;
  const pulso = t > 8 ? 1 + 0.035 * Math.sin(t / 4.5) : 1;
  const mano = interpolate(f - from, [toque - 10, toque, toque + 14], [1, 0, 0.15], clamp);
  const out = interpolate(f, [to - 5, to], [1, 0], clamp);
  return <div style={{position: 'absolute', top: y, left: 0, right: 0, textAlign: 'center', opacity: out, transform: `translateY(${(1 - s) * 260}px)`}}>
    <div style={{display: 'inline-block', transform: `scale(${presion * pulso})`, background: color('pink', '#000000'), borderRadius: 999, padding: '26px 64px 20px',
      border: `7px solid ${amarillo}`, boxShadow: '0 20px 50px rgba(0,0,0,.5)'}}>
      <div style={{fontFamily: 'Pop, Emo', fontWeight: 800, fontSize: 50, color: 'white', lineHeight: 1}}>{linea1}</div>
      <div style={{fontFamily: 'Baloo', fontSize: 92, color: 'white', lineHeight: 1.05}}>{linea2}</div>
    </div>
    <div style={{position: 'absolute', left: 700, top: 150 + mano * 160, fontSize: 120, fontFamily: 'Emo', opacity: f - from > toque - 12 ? 1 : 0,
      filter: 'drop-shadow(0 8px 12px rgba(0,0,0,.4))', color: navy}}>👆</div>
  </div>;
};
