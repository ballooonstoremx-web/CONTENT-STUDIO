// Año Nuevo «inspiración IA» (Meta Ads, dic 2026): decoraciones completas (guirnalda, bouquet, columna,
// centro de mesa) generadas como inspiración digital con la autorización de la dueña. Sobre cada globo
// metálico se colocó el recorte oficial del catálogo (escala uniforme + giro, sin recolor ni deformación).
// Aquí solo hay movimiento de cámara y luz encima: nada toca los píxeles de los globos.
// Hook «Así de espectacular puede ser tu Año Nuevo», cierre «Créalo con Balloon Store». 104 BPM, 24 beats.
import React from 'react';
import {AbsoluteFill, Img, Sequence, interpolate, random, staticFile, useCurrentFrame} from 'remotion';
import {Aparece, ConfetiOro, DestelloOro, Destellos, Fuentes, TextoOro, Vineta, clamp, ease, rejilla} from '../kit';

const F = rejilla(104);
export const ANO_NUEVO_IA = {id: 'AnoNuevoIA', frames: F(24)}; // 24 beats = 6 compases ≈ 13.85 s
const ENTRA = 8; // encadenado entre escenas (frames)
const FINAL = 12; // regreso al encuadre del hook para el bucle

type Camara = {z: [number, number]; x?: [number, number]; y?: [number, number]; origen?: string; foco?: boolean; fundidoArriba?: boolean};

/** Escena fotográfica con movimiento de cámara (Ken Burns), entrada encadenada y luz cinematográfica. */
const Toma: React.FC<{src: string; dur: number; cam: Camara; entra?: boolean; children?: React.ReactNode; oscuro?: number; bucle?: Camara}> =
({src, dur, cam, entra = true, children, oscuro = 0.55, bucle}) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [0, dur], [0, 1], {...clamp, easing: (k) => k * (2 - k) * 0.6 + k * 0.4});
  // Transformación efectiva con origen 0 0, para poder mezclar dos encuadres (bucle al final).
  const efectiva = (c: Camara, k: number) => {
    const z = c.z[0] + (c.z[1] - c.z[0]) * k;
    const [ox, oy] = (c.origen ?? '50% 50%').split(' ').map((v, i) => parseFloat(v) / 100 * (i ? 1920 : 1080));
    return {z, x: ox * (1 - z) + (c.x ? c.x[0] + (c.x[1] - c.x[0]) * k : 0), y: oy * (1 - z) + (c.y ? c.y[0] + (c.y[1] - c.y[0]) * k : 0)};
  };
  const a = efectiva(cam, t);
  const m = bucle ? interpolate(f, [dur - FINAL, dur - 1], [0, 1], {...clamp, easing: ease}) : 0;
  const b = bucle ? efectiva(bucle, 0) : a;
  const z = a.z + (b.z - a.z) * m, x = a.x + (b.x - a.x) * m, y = a.y + (b.y - a.y) * m;
  const o = entra ? interpolate(f, [0, ENTRA], [0, 1], {...clamp, easing: ease}) : 1;
  const desenfoque = cam.foco ? interpolate(f, [0, 14], [7, 0], {...clamp, easing: ease}) : 0;
  return <AbsoluteFill style={{opacity: o, overflow: 'hidden'}}>
    <Img src={staticFile(src)} style={{width: 1080, height: 1920, transform: `translate(${x}px, ${y}px) scale(${z})`, transformOrigin: '0 0', filter: desenfoque ? `blur(${desenfoque}px)` : undefined,
      ...(cam.fundidoArriba ? {WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, black 20%)', maskImage: 'linear-gradient(180deg, transparent 0%, black 20%)'} : {})}} />
    <AbsoluteFill style={{background: `linear-gradient(180deg, rgba(0,0,0,${oscuro}) 0%, rgba(0,0,0,.12) 30%, rgba(0,0,0,0) 55%, rgba(0,0,0,.3) 100%)`}} />
    <Barrido dur={dur} />
    <Bokeh />
    <Vineta fuerza={0.4} />
    {children}
  </AbsoluteFill>;
};

/** Barrido de luz diagonal suave (encima de la foto, modo pantalla). */
const Barrido: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [dur * 0.15, dur * 0.85], [-40, 140], clamp);
  return <AbsoluteFill style={{mixBlendMode: 'screen', opacity: 0.32,
    background: `linear-gradient(115deg, transparent ${p - 14}%, rgba(255,232,170,.55) ${p}%, transparent ${p + 14}%)`}} />;
};

/** Bokeh dorado en primer plano: se mueve más rápido que la foto y da profundidad (paralaje). */
const Bokeh: React.FC = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{mixBlendMode: 'screen', pointerEvents: 'none'}}>
    {Array.from({length: 9}).map((_, i) => {
      const sz = 70 + random(i + 31) * 150, x0 = random(i + 32) * 1080, y0 = random(i + 33) * 1920;
      const x = x0 + f * (1.2 + random(i + 34) * 1.6) * (random(i + 35) > 0.5 ? 1 : -1);
      const y = y0 - f * (0.8 + random(i + 36) * 1.2);
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: sz, height: sz, borderRadius: '50%', filter: `blur(${sz / 4}px)`,
        background: random(i + 37) > 0.6 ? 'rgba(230,235,245,.22)' : 'rgba(240,200,110,.26)'}} />;
    })}
  </AbsoluteFill>;
};

/** Etiqueta discreta obligatoria en cada escena generada. */
const Etiqueta: React.FC = () => <div style={{position: 'absolute', top: 1500, left: 0, right: 0, textAlign: 'center'}}>
  <span style={{fontFamily: 'Pop', fontWeight: 500, fontSize: 24, letterSpacing: 1.5, color: 'rgba(245,238,220,.82)', padding: '6px 18px', borderRadius: 999,
    background: 'rgba(0,0,0,.38)'}}>Inspiración digital (IA) · globos de nuestro catálogo</span></div>;

/** Rótulo mínimo de cada tipo de decoración. */
const Rotulo: React.FC<{texto: string}> = ({texto}) => <div style={{position: 'absolute', top: 270, left: 0, right: 0, textAlign: 'center'}}>
  <Aparece at={ENTRA - 2}><span style={{fontFamily: 'Pop', fontWeight: 600, fontSize: 46, letterSpacing: 14, color: '#f3e7c6', textShadow: '0 3px 14px rgba(0,0,0,.85)'}}>{texto}</span></Aparece>
</div>;

const CAM_HOOK: Camara = {z: [1.36, 1.24], x: [-40, -10], y: [70, 60], origen: '62% 0%', fundidoArriba: true};

const Hook: React.FC<{dur: number}> = ({dur}) => <Toma src="escenas/guirnalda_fiel.png" dur={dur} entra={false} oscuro={0.8}
  cam={CAM_HOOK}>
  <div style={{position: 'absolute', top: 200, left: 0, right: 0, textAlign: 'center'}}>
    <Aparece at={0} visibleDesde0 dur={10}><TextoOro size={84} peso={800}>Así de espectacular</TextoOro></Aparece>
    <Aparece at={F(1)}><span style={{fontFamily: 'Pop', fontWeight: 600, fontSize: 56, color: 'white', textShadow: '0 4px 16px rgba(0,0,0,.85)'}}>puede ser tu</span></Aparece>
    <Aparece at={F(2)} dur={12}><TextoOro size={170} fuente="Paci" peso={400} brillo={F(2.5)}>Año Nuevo</TextoOro></Aparece>
  </div>
  <Sequence from={F(2)}><Destellos n={10} zona={[140, 300, 800, 260]} /></Sequence>
  <Etiqueta />
</Toma>;

const Cierre: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const fuera = interpolate(f, [dur - FINAL - 4, dur - 3], [1, 0], clamp);
  const oscuro = interpolate(f, [dur - FINAL, dur - 1], [0.85, 0.8], clamp);
  return <Toma src="escenas/guirnalda_fiel.png" dur={dur} oscuro={oscuro} bucle={CAM_HOOK}
  cam={{z: [1.1, 1.0], y: [300, 290], origen: '50% 0%', fundidoArriba: true}}>
  <AbsoluteFill style={{opacity: fuera}}>
  <ConfetiOro start={F(1)} n={40} />
  <div style={{position: 'absolute', top: 250, left: 0, right: 0, textAlign: 'center'}}>
    <Aparece at={ENTRA}><span style={{fontFamily: 'Pop', fontWeight: 600, fontSize: 64, color: 'white', textShadow: '0 4px 16px rgba(0,0,0,.85)'}}>Créalo con</span></Aparece>
    <Aparece at={ENTRA + F(1)} dur={12}><TextoOro size={150} fuente="Paci" peso={400} brillo={ENTRA + F(1.5)}>Balloon Store</TextoOro></Aparece>
    <div style={{height: 18}} />
    <Aparece at={ENTRA + F(2.5)}><span style={{display: 'inline-block', fontFamily: 'Pop', fontWeight: 700, fontSize: 52, color: 'white', padding: '10px 40px', borderRadius: 999,
      border: '4px solid #d9b25c', background: 'rgba(0,0,0,.55)', boxShadow: '0 0 30px rgba(217,178,92,.55)'}}>balloonstoreco.com</span></Aparece>
  </div>
  </AbsoluteFill>
  <Etiqueta />
</Toma>;
};

const CORTES = [5, 9, 13, 17];

export const AnoNuevoIA: React.FC = () => <AbsoluteFill style={{background: 'black'}}>
  <Fuentes />
  <Sequence durationInFrames={F(5)}><Hook dur={F(5)} /></Sequence>
  <Sequence from={F(5) - ENTRA} durationInFrames={F(4) + ENTRA}>
    <Toma src="escenas/bouquet_fiel.png" dur={F(4) + ENTRA} cam={{z: [1.06, 1.15], x: [25, -25], origen: '50% 32%'}}><Rotulo texto="BOUQUETS" /><Etiqueta /></Toma></Sequence>
  <Sequence from={F(9) - ENTRA} durationInFrames={F(4) + ENTRA}>
    <Toma src="escenas/stack_fiel.png" dur={F(4) + ENTRA} cam={{z: [1.2, 1.2], y: [-150, 150], origen: '50% 50%'}}><Rotulo texto="COLUMNAS" /><Etiqueta /></Toma></Sequence>
  <Sequence from={F(13) - ENTRA} durationInFrames={F(4) + ENTRA}>
    <Toma src="escenas/centro_fiel.png" dur={F(4) + ENTRA} cam={{z: [1.04, 1.2], origen: '52% 22%', foco: true}}><Rotulo texto="CENTROS DE MESA" /><Etiqueta /></Toma></Sequence>
  <Sequence from={F(17) - ENTRA} durationInFrames={F(7) + ENTRA}><Cierre dur={F(7) + ENTRA} /></Sequence>
  {CORTES.map(b => <Sequence key={b} from={F(b) - 4} durationInFrames={14}><DestelloOro dur={11} /></Sequence>)}
</AbsoluteFill>;
