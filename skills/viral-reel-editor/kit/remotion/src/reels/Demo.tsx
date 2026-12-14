// Reel mínimo para la autoprueba (scripts/verificar.sh). Usa clips sintéticos, no producto real.
import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {Clip, Destellos, Etiqueta, Flash, Foto, Fuentes, Guardar, Medida, PalabraGigante, Salida, Slam, Contorneado, color, rejilla} from '../kit';

const F = rejilla(120);
export const DEMO = {id: 'Demo', frames: F(12)}; // 6 s

export const Demo: React.FC = () => (
  <AbsoluteFill style={{background: 'black'}}>
    <Fuentes />
    <Sequence from={0} durationInFrames={F(4)}><Clip name="d0" dur={F(4)} z0={1.2} z1={1.3} punch={0.1} /></Sequence>
    <Sequence from={F(4)} durationInFrames={F(4)}><Clip name="d1" dur={F(4)} rate={1.5} whipIn whipOut /></Sequence>
    <Sequence from={F(8)} durationInFrames={F(4)}><AbsoluteFill><Foto src="foto.jpg" z={1.05} /><Destellos /><Flash /></AbsoluteFill></Sequence>
    <Salida at={F(8)}><AbsoluteFill style={{alignItems: 'center', paddingTop: 1000, fontFamily: 'Baloo, Emo'}}>
      <Slam at={0}><Contorneado size={110} fondo={color('pink', '#000000')}>PRUEBA</Contorneado></Slam>
    </AbsoluteFill></Salida>
    <PalabraGigante word="KIT" from={F(4)} to={F(6)} y={300} size={220} />
    <Etiqueta text="etiqueta ✨" from={F(6)} to={F(8)} y={1180} fondo="white" colorTexto={color('navy', '#000000')} rot={-3} />
    <Medida text="medida confirmada" from={F(6)} to={F(8)} x={120} y={500} />
    <Guardar from={F(9)} linea1="Guarda" linea2="esta prueba" />
  </AbsoluteFill>
);
