// Año Nuevo «gala» (Meta Ads, dic 2026): aspiracional, negro/dorado/plateado. Cartas distintas al anuncio
// de catálogo: hook pregunta a decoradoras, estructura inspiración ↔ producto real, 104 BPM con cámara lenta,
// textos dorados con brillo, transición destello dorado, revelación «arco» lenta, cierre «Haz tu pedido».
// Las escenas de inspiración se arman SOLO con fotos reales del catálogo (sin IA, sin alterar diseños).
import React from 'react';
import {AbsoluteFill, Sequence, interpolate, useCurrentFrame} from 'remotion';
import {Clip, Destellos, Fuentes, Vineta, clamp, rejilla, Arreglo, Aparece, ConfetiOro, DestelloOro, FondoGala, TextoOro, GloboArreglo} from '../kit';

const F = rejilla(104);
export const ANO_NUEVO_GALA = {id: 'AnoNuevoGala', frames: F(28)}; // 28 beats = 7 compases ≈ 16.15 s

const g = (n: string, aspecto: number, pulgadas: number, x: number, y: number, rot = 0): GloboArreglo => ({src: `catalogo/${n}.png`, aspecto, pulgadas, x, y, rot});
const ASP = {disco30: 1.379, toasts32: 0.962, toasts17: 0.979, sombrero24: 0.893, copa38: 0.339, festive18: 0.98, satin_blast18: 0.98};

const Oscuro: React.FC<{arriba?: number}> = ({arriba = 0.75}) => <AbsoluteFill style={{background: `linear-gradient(180deg, rgba(0,0,0,${arriba}) 0%, rgba(0,0,0,.25) 38%, rgba(0,0,0,0) 60%, rgba(0,0,0,.35) 100%)`}} />;

const Titulo: React.FC<{pre: string; titulo: string; y?: number}> = ({pre, titulo, y = 250}) =>
  <div style={{position: 'absolute', top: y, left: 0, right: 0, textAlign: 'center'}}>
    <Aparece at={0}><span style={{fontFamily: 'Pop', fontWeight: 600, fontSize: 36, letterSpacing: 10, color: '#e9edf2'}}>{pre}</span></Aparece>
    <Aparece at={4}><TextoOro size={120} fuente="Paci" peso={400}>{titulo}</TextoOro></Aparece>
  </div>;

const Nota: React.FC = () => <div style={{position: 'absolute', top: 1462, left: 0, right: 0, textAlign: 'center', fontFamily: 'Pop', fontWeight: 600, fontSize: 28, letterSpacing: 2, color: 'rgba(235,225,200,.75)'}}>
  Idea armada con fotos de nuestro catálogo</div>;

const Escena: React.FC<{children: React.ReactNode; dur: number}> = ({children, dur}) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, dur], [1, 1.05], clamp);
  return <AbsoluteFill><FondoGala /><AbsoluteFill style={{transform: `scale(${z})`}}>{children}</AbsoluteFill><Vineta fuerza={0.5} /></AbsoluteFill>;
};

const Hook: React.FC = () => <AbsoluteFill>
  <Clip name="hook" dur={F(4)} z0={1.0} z1={1.05} oy={86} />
  <Oscuro arriba={0.85} />
  <div style={{position: 'absolute', top: 245, left: 0, right: 0, textAlign: 'center'}}>
    <Aparece at={0} visibleDesde0 dur={10}><TextoOro size={118} fuente="Paci" peso={400}>Decoradoras,</TextoOro></Aparece>
    <Aparece at={F(1)}><span style={{fontFamily: 'Pop', fontWeight: 600, fontSize: 64, color: 'white', textShadow: '0 4px 16px rgba(0,0,0,.8)'}}>¿listas para recibir el</span></Aparece>
    <Aparece at={F(2)} dur={10}><TextoOro size={250} peso={800} brillo={F(2.5)}>2027?</TextoOro></Aparece>
  </div>
  <Sequence from={F(2)}><Destellos n={14} zona={[180, 520, 720, 300]} /></Sequence>
</AbsoluteFill>;

const ClipReal: React.FC<{name: string; dur: number; z?: number; oy?: number; children?: React.ReactNode}> = ({name, dur, z = 1.15, oy = 58, children}) =>
  <AbsoluteFill><Clip name={name} dur={dur} z0={z} z1={z * 1.06} oy={oy} /><Oscuro arriba={0.7} /><Vineta fuerza={0.35} />{children}</AbsoluteFill>;

const Sello: React.FC<{linea1: string; linea2: string}> = ({linea1, linea2}) =>
  <div style={{position: 'absolute', top: 260, left: 0, right: 0, textAlign: 'center'}}>
    <Aparece at={2}><span style={{fontFamily: 'Pop', fontWeight: 600, fontSize: 40, letterSpacing: 14, color: '#eef1f5', textShadow: '0 3px 12px rgba(0,0,0,.8)'}}>{linea1}</span></Aparece>
    <Aparece at={6}><TextoOro size={112} peso={800} espacio={6}>{linea2}</TextoOro></Aparece>
  </div>;

const Arco: React.FC<{dur: number}> = ({dur}) => <Escena dur={dur}>
  <Arreglo ppp={11} ancla={[540, 1400]} hilos={false} paso={3} globos={[
    g('disco30', ASP.disco30, 30, 540, 560), g('festive18', ASP.festive18, 18, 285, 680, -4), g('toasts32', ASP.toasts32, 32, 805, 700, 3),
    g('copa38', ASP.copa38, 38, 120, 980, -6), g('satin_blast18', ASP.satin_blast18, 18, 955, 990, 5), g('toasts17', ASP.toasts17, 17, 330, 1060),
    g('sombrero24', ASP.sombrero24, 24, 640, 1040)]} />
  <Destellos start={4} n={20} zona={[60, 380, 960, 900]} />
  <div style={{position: 'absolute', top: 1270, left: 0, right: 0, textAlign: 'center'}}>
    <Aparece at={F(1)}><span style={{fontFamily: 'Pop', fontWeight: 600, fontSize: 44, letterSpacing: 8, color: '#f1e6c4'}}>NEGRO · DORADO · PLATEADO</span></Aparece>
  </div>
  <div style={{position: 'absolute', top: 250, left: 0, right: 0, textAlign: 'center'}}>
    <Aparece at={4}><TextoOro size={96} fuente="Paci" peso={400}>Brilla en Año Nuevo</TextoOro></Aparece></div>
</Escena>;

const Cierre: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const fuera = interpolate(f, [dur - 9, dur], [1, 0], clamp);
  return <AbsoluteFill>
    <Clip name="cierre" dur={dur} z0={1.1} z1={1.0} oy={86} />
    <Oscuro arriba={0.85} />
    <AbsoluteFill style={{opacity: fuera}}>
      <ConfetiOro start={2} n={55} />
      <div style={{position: 'absolute', top: 250, left: 0, right: 0, textAlign: 'center'}}>
        <Aparece at={3}><TextoOro size={92} peso={800}>¡Haz tu pedido</TextoOro></Aparece>
        <Aparece at={F(1)}><TextoOro size={92} peso={800} brillo={F(1.5)}>para Año Nuevo!</TextoOro></Aparece>
        <div style={{height: 22}} />
        <Aparece at={F(2)}><span style={{display: 'inline-block', fontFamily: 'Pop', fontWeight: 700, fontSize: 56, color: 'white', padding: '10px 42px', borderRadius: 999,
          border: '4px solid #d9b25c', background: 'rgba(0,0,0,.55)', boxShadow: '0 0 30px rgba(217,178,92,.55)'}}>balloonstoreco.com</span></Aparece>
        <div style={{height: 10}} />
        <Aparece at={F(3)}><span style={{fontFamily: 'Pop', fontWeight: 600, fontSize: 32, letterSpacing: 8, color: '#e9edf2', textShadow: '0 3px 10px rgba(0,0,0,.9)'}}>GLOBOS ANAGRAM</span></Aparece>
      </div>
    </AbsoluteFill>
  </AbsoluteFill>;
};

const CORTES = [4, 7, 9, 12, 14, 17, 19, 22];

export const AnoNuevoGala: React.FC = () => <AbsoluteFill style={{background: 'black'}}>
  <Fuentes />
  <Sequence durationInFrames={F(4)}><Hook /></Sequence>
  <Sequence from={F(4)} durationInFrames={F(3)}><Escena dur={F(3)}>
    <Arreglo ppp={17} ancla={[540, 1430]} globos={[g('disco30', ASP.disco30, 30, 540, 720), g('festive18', ASP.festive18, 18, 300, 1000, -5), g('toasts17', ASP.toasts17, 17, 790, 990, 5)]} />
    <Titulo pre="IDEA DE" titulo="Bouquet" /><Nota /></Escena></Sequence>
  <Sequence from={F(7)} durationInFrames={F(2)}><ClipReal name="disco" dur={F(2)}><Sello linea1="CALIDAD" linea2="ANAGRAM" /></ClipReal></Sequence>
  <Sequence from={F(9)} durationInFrames={F(3)}><Escena dur={F(3)}>
    <Arreglo ppp={15} ancla={[540, 1430]} globos={[g('toasts32', ASP.toasts32, 32, 600, 790), g('copa38', ASP.copa38, 38, 250, 880, -6), g('festive18', ASP.festive18, 18, 835, 1100, 6)]} />
    <Titulo pre="ARREGLO DE" titulo="Brindis" /><Nota /></Escena></Sequence>
  <Sequence from={F(12)} durationInFrames={F(1)}><ClipReal name="copa" dur={F(1)} oy={62}><Sello linea1="DISEÑOS DE" linea2="AÑO NUEVO" /></ClipReal></Sequence>
  <Sequence from={F(13)} durationInFrames={F(1)}><ClipReal name="brindis" dur={F(1)}><Sello linea1="DISEÑOS DE" linea2="AÑO NUEVO" /></ClipReal></Sequence>
  <Sequence from={F(14)} durationInFrames={F(3)}><Escena dur={F(3)}>
    <Arreglo ppp={17} ancla={[540, 1040]} globos={[g('festive18', ASP.festive18, 18, 320, 640, -6), g('satin_blast18', ASP.satin_blast18, 18, 765, 610, 6)]} />
    <Arreglo ppp={17} ancla={[540, 1300]} hilos={false} globos={[g('sombrero24', ASP.sombrero24, 24, 540, 1110)]} />
    <Titulo pre="IDEA DE" titulo="Centro de mesa" /><Nota /></Escena></Sequence>
  <Sequence from={F(17)} durationInFrames={F(1)}><ClipReal name="r_festive" dur={F(1)} z={1.8} oy={56}><Sello linea1="REDONDOS" linea2="17″ Y 18″" /></ClipReal></Sequence>
  <Sequence from={F(18)} durationInFrames={F(1)}><ClipReal name="r_brindis" dur={F(1)} z={1.8} oy={56}><Sello linea1="REDONDOS" linea2="17″ Y 18″" /></ClipReal></Sequence>
  <Sequence from={F(19)} durationInFrames={F(3)}><Arco dur={F(3)} /></Sequence>
  <Sequence from={F(22)} durationInFrames={F(6)}><Cierre dur={F(6)} /></Sequence>
  {CORTES.map(b => <Sequence key={b} from={F(b) - 3} durationInFrames={14}><DestelloOro dur={10} /></Sequence>)}
</AbsoluteFill>;
