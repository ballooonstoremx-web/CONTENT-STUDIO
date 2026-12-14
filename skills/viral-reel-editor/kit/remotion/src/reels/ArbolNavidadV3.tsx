// CASO DE REFERENCIA (dic 2026): V3 del árbol de Navidad con globos. La dueña la eligió como
// nivel de calidad inicial. NO es una plantilla: se estudia y se reinterpreta para cada video.
// Medios (no están en Git): public/clips/*.mp4 (scripts/cortar.py con planes/arbol-v3.cortes.json) y public/foto.jpg.
import React from 'react';
import {AbsoluteFill, Sequence, interpolate, useCurrentFrame, Easing} from 'remotion';
import {Clip, ClipP, Destellos, Empuje, Encuesta, Etiqueta, Flash, Barrido, Foto, Fuentes, Burbuja, MarcaDiscreta,
  Manuscrita, Rebobinado, Salida, Slam, Contorneado, clamp, color, rejilla, temblor} from '../kit';

const F = rejilla(128);
export const ARBOL_V3 = {id: 'ArbolNavidadV3', frames: F(40)}; // 40 beats = 10 compases = 18.75 s (loop exacto)

const FOTO = 'foto.jpg', Z = 1.12, ORIGEN = '53% 42%', POS = '53% 50%';

// Hook: árbol terminado; golpes de zoom en los beats 1-3 y rebobinado al final.
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const punch = (at: number) => (f >= at ? 0.07 * Math.exp(-(f - at) / 3) : 0);
  const z = Z * (1 + punch(F(1)) + punch(F(2)) + punch(F(3)));
  const rw = interpolate(f, [F(3.5), F(4)], [0, 1], clamp);
  return <AbsoluteFill style={{overflow: 'hidden'}}>
    <AbsoluteFill style={{filter: rw ? `blur(${rw * 18}px) saturate(${1 - rw * 0.4})` : undefined, transform: `translateY(${-rw * rw * 300}px)`}}>
      <Foto src={FOTO} z={z} origen={ORIGEN} posicion={POS} /></AbsoluteFill>
    <Rebobinado k={rw} />
  </AbsoluteFill>;
};

const HookTexto: React.FC = () => (
  <Salida at={F(3.5)}>
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'flex-start', paddingTop: 1090, textAlign: 'center', fontFamily: 'Baloo, Emo', lineHeight: 0.98}}>
      <Slam at={0}><Contorneado size={112}>¡Este árbol</Contorneado></Slam>
      <div style={{height: 6}} />
      <Slam at={F(1)}><Contorneado size={112}>está hecho de</Contorneado></Slam>
      <div style={{height: 16}} />
      <Slam at={F(2)} rot={-4}><Contorneado size={190} fondo={color('pink', '#000000')}>GLOBOS!</Contorneado></Slam>
    </AbsoluteFill>
  </Salida>
);

// Revelación + cierre sobre la foto; termina en el encuadre del hook para que el loop no se note.
const Revelacion: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const zin = interpolate(f, [0, 40], [1.9, Z * 0.98], {...clamp, easing: Easing.bezier(0.22, 1, 0.36, 1)});
  const z = f < 40 ? zin : interpolate(f, [40, dur], [Z * 0.98, Z], clamp);
  const [sx, sy] = temblor(f);
  return <AbsoluteFill style={{overflow: 'hidden'}}>
    <Foto src={FOTO} z={z} origen={ORIGEN} posicion={POS} sx={sx} sy={sy} />
    <Barrido desde={30} hasta={58} />
    <AbsoluteFill style={{opacity: interpolate(f, [dur - 10, dur], [1, 0], clamp)}}><Destellos start={3} /></AbsoluteFill>
    <Flash />
  </AbsoluteFill>;
};

type Toma = {name: string; a: number; b: number} & Partial<ClipP>;
// a/b en beats. Racimos: 1 beat por toma con golpe de zoom; acentos verdes: se aceleran a 1/2 beat.
const TOMAS: Toma[] = [
  {name: 'hook', a: 4, b: 6, start: 34, rate: 1.6, z0: 1.95, z1: 2.05, oy: 10, whipIn: true},
  {name: 'b0', a: 6, b: 7, z0: 1.8, z1: 1.86, oy: 26, punch: 0.12},
  {name: 'b1', a: 7, b: 8, z0: 1.82, z1: 1.88, oy: 28, punch: 0.1},
  {name: 'b2', a: 8, b: 9, z0: 1.78, z1: 1.84, oy: 26, punch: 0.1},
  {name: 'b3', a: 9, b: 10, z0: 1.72, z1: 1.78, oy: 26, punch: 0.1},
  {name: 'c0', a: 10, b: 11, z0: 1.62, z1: 1.68, ox: 66, oy: 26, punch: 0.1},
  {name: 'c1', a: 11, b: 12, z0: 1.58, z1: 1.64, oy: 28, punch: 0.1},
  {name: 'c2', a: 12, b: 13, z0: 1.5, z1: 1.56, oy: 28, punch: 0.1, whipOut: true},
  {name: 'd1', a: 13, b: 16, rate: 1.33, z0: 1.12, z1: 1.2, oy: 22, whipIn: true},
  {name: 'e0', a: 16, b: 17, z0: 1.1, z1: 1.16, oy: 40, punch: 0.1},
  {name: 'e1', a: 17, b: 18, z0: 1.1, z1: 1.16, oy: 38, punch: 0.1},
  {name: 'e2', a: 18, b: 18.5, z0: 1.12, z1: 1.16, oy: 48, punch: 0.12},
  {name: 'e3', a: 18.5, b: 19, z0: 1.1, z1: 1.14, oy: 42, punch: 0.12},
  {name: 'd2', a: 19, b: 19.5, z0: 1.15, z1: 1.18, oy: 40, punch: 0.12},
  {name: 'e3', a: 19.5, b: 20, start: 8, z0: 1.18, z1: 1.24, oy: 42, punch: 0.14, whipOut: true},
];

export const ArbolNavidadV3: React.FC = () => {
  const S0 = F(20), R0 = F(26), Q0 = F(34), T = ARBOL_V3.frames;
  const navy = color('navy', '#000000'), amarillo = color('yellow', '#FFFFFF'), verde = color('green', '#FFFFFF'), rosa = color('pink', '#000000');
  return <AbsoluteFill style={{background: 'black'}}>
    <Fuentes />
    <Sequence from={0} durationInFrames={F(4)}><Hook /></Sequence>
    {TOMAS.map((s, i) => { const a = F(s.a), d = F(s.b) - a;
      return <Sequence key={i} from={a} durationInFrames={d}><Clip {...(s as ClipP)} dur={d} /></Sequence>; })}
    <Sequence from={S0} durationInFrames={14}><Clip name="f1" dur={14} start={4} rate={1.4} z0={1.08} z1={1.12} oy={28} whipIn /></Sequence>
    <Sequence from={S0 + 14} durationInFrames={35}><Clip name="f2" dur={35} rate={1.37} z0={1.1} z1={1.24} oy={25} /></Sequence>
    <Sequence from={S0 + 49} durationInFrames={21}><Clip name="f3" dur={21} rate={1.3} z0={1.15} z1={1.08} oy={30} punch={0.08} /></Sequence>
    <Sequence from={S0 + 70} durationInFrames={R0 - S0 - 70}><Empuje name="g" dur={R0 - S0 - 70} /></Sequence>
    <Sequence from={R0} durationInFrames={T - R0}><Revelacion dur={T - R0} /></Sequence>

    <HookTexto />
    <MarcaDiscreta text="Látex Sensacional" from={F(4)} to={F(34)} />
    <Etiqueta text="racimos 🎈" from={F(6)} to={F(10)} y={1180} fondo="white" colorTexto={navy} rot={-3} />
    <Etiqueta text="apila ⬆️" from={F(10)} to={F(13)} y={1180} fondo={amarillo} colorTexto={navy} rot={3} />
    <Burbuja text="piso por piso…" from={F(13) + 2} to={F(16)} y={300} />
    <Manuscrita text="acentos verdes" from={F(16)} to={F(20)} y={300} colorTexto={verde} size={124} puntos={verde} />
    <Manuscrita text="y la estrella ✨" from={F(20) + 4} to={F(25.5)} y={1150} colorTexto="white" size={120} />
    <Etiqueta text="¡Así queda! ✨" from={F(26) + 10} to={F(34)} y={1180} fondo={rosa} colorTexto="white" rot={-3} size={118} />
    <Encuesta pregunta="¿Lo harías en" a="rojo" colorA="#D7263D" enlace="o en" b="verde?" colorB="#3BAA35" from={Q0} to={T + 1} beat={F(1)} />
  </AbsoluteFill>;
};
