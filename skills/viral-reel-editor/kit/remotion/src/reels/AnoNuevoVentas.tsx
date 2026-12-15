// Año Nuevo, objetivo VENTAS (Meta Ads, dic 2026). Cartas distintas a V3: hook comercial con producto en
// movimiento, estructura de catálogo (lista), 120 BPM, fichas con foto real de Shopify, transición whip + flash,
// revelación «muro de catálogo», cierre CTA de compra. Medios fuera de Git: public/clips y public/catalogo.
import React from 'react';
import {AbsoluteFill, Sequence, interpolate, useCurrentFrame} from 'remotion';
import {Clip, ClipP, Contorneado, Destellos, Etiqueta, Flash, Fuentes, Manuscrita, Salida, Slam, Vineta,
  FichaProducto, MuroCatalogo, BotonCompra, clamp, color, rejilla, temblor} from '../kit';

const F = rejilla(120);
export const ANO_NUEVO_VENTAS = {id: 'AnoNuevoVentas', frames: F(36)}; // 36 beats = 9 compases = 18 s

const C = (n: string) => `catalogo/${n}.png`;
type Toma = {name: string; a: number; b: number; ficha?: {src: string; nombre: string; medida: string; lado: 'izq' | 'der'}} & Partial<ClipP>;

// Medidas y nombres tal como están en Shopify (solo lectura, 2026-12-15).
const TOMAS: Toma[] = [
  {name: 'disco', a: 4, b: 6, z0: 1.14, z1: 1.22, oy: 58, punch: 0.1, whipIn: true, ficha: {src: C('disco30'), nombre: 'Disco Glamour', medida: '30″ · 76 cm', lado: 'der'}},
  {name: 'brindis', a: 6, b: 8, z0: 1.14, z1: 1.22, oy: 58, punch: 0.1, ficha: {src: C('toasts32'), nombre: 'Radiant Toasts', medida: '32″ · 81 cm', lado: 'izq'}},
  {name: 'copa', a: 8, b: 10, z0: 1.12, z1: 1.2, oy: 60, punch: 0.1, ficha: {src: C('copa38_cheers'), nombre: 'Copa Cheers', medida: '38″ · 96 cm', lado: 'der'}},
  {name: 'confeti', a: 10, b: 12, z0: 1.14, z1: 1.22, oy: 58, punch: 0.1, whipOut: true, ficha: {src: C('satin_confetti36'), nombre: 'Confeti Satinado', medida: '36″ · 91 cm', lado: 'izq'}},
  {name: 'r_letras', a: 12, b: 14, z0: 1.75, z1: 1.85, ox: 50, oy: 56, punch: 0.12, whipIn: true, ficha: {src: C('letters18'), nombre: 'New Year Letters', medida: '18″ · 45 cm', lado: 'der'}},
  {name: 'r_soiree', a: 14, b: 15, z0: 1.8, z1: 1.86, ox: 50, oy: 56, punch: 0.1, ficha: {src: C('golden_soiree17'), nombre: 'Golden Soiree', medida: '17″ · 43 cm', lado: 'izq'}},
  {name: 'r_festive', a: 15, b: 16, z0: 1.8, z1: 1.86, ox: 50, oy: 56, punch: 0.1, ficha: {src: C('festive18'), nombre: 'Festive Sparkle', medida: '18″ · 45 cm', lado: 'der'}},
  {name: 'r_blast', a: 16, b: 17, z0: 1.8, z1: 1.86, ox: 50, oy: 56, punch: 0.1, ficha: {src: C('satin_blast18'), nombre: 'Satin Blast', medida: '18″ · 45 cm', lado: 'izq'}},
  {name: 'r_brindis', a: 17, b: 18, z0: 1.8, z1: 1.86, ox: 50, oy: 56, punch: 0.1, ficha: {src: C('toasts17'), nombre: 'Radiant Toasts', medida: '17″ · 43 cm', lado: 'der'}},
  {name: 'r_celebr', a: 18, b: 19, z0: 1.8, z1: 1.86, ox: 50, oy: 56, punch: 0.1, ficha: {src: C('celebrating18'), nombre: 'Celebrating', medida: '18″ · 45 cm', lado: 'izq'}},
  {name: 'r_confeti', a: 19, b: 20, z0: 1.8, z1: 2.0, ox: 50, oy: 56, punch: 0.1, ficha: {src: C('satin_confetti18'), nombre: 'Confeti Satinado', medida: '18″ · 45 cm', lado: 'der'}},
];

const MURO = ['disco30', 'toasts32', 'copa38_cheers', 'satin_confetti36', 'sombrero24', 'letters18', 'golden_soiree17', 'festive18',
  'satin_blast18', 'toasts17', 'celebrating18', 'satin_confetti18'].map(C);

// Gancho: el sombrero (sin manos) con golpes de zoom en cada beat y el texto comercial desde el cuadro 0.
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const punch = (at: number) => (f >= at ? 0.06 * Math.exp(-(f - at) / 3) : 0);
  const k = 1 + punch(F(1)) + punch(F(2)) + punch(F(3));
  return <AbsoluteFill>
    <AbsoluteFill style={{transform: `scale(${k})`}}><Clip name="hook" dur={F(4)} z0={1.16} z1={1.24} oy={60} /></AbsoluteFill>
    <Vineta y={60} fuerza={0.3} />
    <Salida at={F(3.6)}>
      <AbsoluteFill style={{alignItems: 'center', paddingTop: 255, textAlign: 'center', fontFamily: 'Baloo, Emo', lineHeight: 0.95}}>
        <Slam at={0}><Contorneado size={104}>Globos de</Contorneado></Slam>
        <div style={{height: 14}} />
        <Slam at={F(1)} rot={-3}><Contorneado size={150} fondo={color('pink', '#000000')}>AÑO NUEVO</Contorneado></Slam>
        <div style={{height: 18}} />
        <Slam at={F(2)}><Contorneado size={70} fondo={color('navy', '#000000')}>para decorar y vender 🥂</Contorneado></Slam>
      </AbsoluteFill>
    </Salida>
    <FichaProducto src={C('sombrero24')} nombre="Sombrero de Copa" medida="24″ · 60 cm" from={F(2.5)} to={F(4)} x={690} y={1150} w={300} rot={4} />
  </AbsoluteFill>;
};

const TomaConFicha: React.FC<{t: Toma}> = ({t}) => {
  const d = F(t.b) - F(t.a);
  const larga = t.b - t.a >= 2;
  const fx = t.ficha!.lado === 'izq' ? 50 : 1080 - 50 - (larga ? 390 : 360);
  return <AbsoluteFill>
    <Clip {...t} name={t.name} dur={d} />
    <FichaProducto src={t.ficha!.src} nombre={t.ficha!.nombre} medida={t.ficha!.medida} from={larga ? F(0.5) : 0} to={d}
      x={fx} y={larga ? 240 : 250} w={larga ? 390 : 360} rot={t.ficha!.lado === 'izq' ? -4 : 4} />
  </AbsoluteFill>;
};

// Revelación: muro con las 12 fotos reales del catálogo, una cada medio beat.
const Muro: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const [sx, sy] = temblor(f, 10, 2.2);
  return <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 45%, #1d4677 0%, ${color('navy', '#000000')} 70%)`, transform: `translate(${sx}px, ${sy}px)`}}>
    <Destellos start={2} n={22} zona={[40, 260, 1000, 1300]} />
    <div style={{position: 'absolute', top: 330, left: 0, right: 0, textAlign: 'center', fontFamily: 'Baloo, Emo', lineHeight: 1}}>
      <Slam at={0}><Contorneado size={96} colorTexto={color('yellow', '#FFFFFF')}>Colección</Contorneado></Slam>
    </div>
    <Manuscrita text="Año Nuevo" from={F(0.5)} to={dur + 10} y={435} size={92} colorTexto={color('pink', '#000000')} />
    <MuroCatalogo fotos={MURO} from={F(1)} paso={F(0.5) / 1.3} y={640} />
    <Etiqueta text="+ diseños en la tienda" from={F(6.5)} to={dur + 10} y={1420} fondo={color('yellow', '#FFFFFF')} colorTexto={color('navy', '#000000')} rot={-2} size={70} />
    <Flash dur={8} />
  </AbsoluteFill>;
};

// Cierre: el sombrero otra vez (mismo encuadre del gancho → loop) y el CTA de compra.
const Cierre: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const fuera = interpolate(f, [dur - 8, dur], [1, 0], clamp);
  return <AbsoluteFill>
    <Clip name="cierre" dur={dur} z0={1.3} z1={1.16} oy={60} whipIn />
    <Vineta y={60} fuerza={0.3} />
    <AbsoluteFill style={{opacity: fuera}}>
      <Etiqueta text="¡Brinda con globos! 🎉" from={F(0.5)} to={dur} y={290} fondo={color('navy', '#000000')} colorTexto="white" rot={-3} size={84} />
      <BotonCompra linea1="🛒 Compra en" linea2="balloonstoreco.com" from={F(1)} to={dur} y={470} toque={F(2)} />
    </AbsoluteFill>
  </AbsoluteFill>;
};

export const AnoNuevoVentas: React.FC = () => <AbsoluteFill style={{background: 'black'}}>
  <Fuentes />
  <Sequence durationInFrames={F(4)}><Hook /></Sequence>
  {TOMAS.map(t => <Sequence key={t.name} from={F(t.a)} durationInFrames={F(t.b) - F(t.a)}><TomaConFicha t={t} /></Sequence>)}
  <Sequence from={F(4)} durationInFrames={F(2)}>
    <Etiqueta text="Formas gigantes" from={F(0.25)} to={F(2)} y={1330} fondo={color('yellow', '#FFFFFF')} colorTexto={color('navy', '#000000')} rot={-3} size={82} /></Sequence>
  <Sequence from={F(12)} durationInFrames={F(2)}>
    <Etiqueta text="Redondos 17″ y 18″" from={F(0.25)} to={F(2)} y={1330} fondo={color('blue', '#FFFFFF')} colorTexto={color('navy', '#000000')} rot={2} size={82} /></Sequence>
  <Sequence from={F(20)} durationInFrames={F(8)}><Muro dur={F(8)} /></Sequence>
  <Sequence from={F(28)} durationInFrames={F(8)}><Cierre dur={F(8)} /></Sequence>
</AbsoluteFill>;
