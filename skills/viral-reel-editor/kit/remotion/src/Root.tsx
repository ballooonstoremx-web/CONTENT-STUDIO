// Registra cada reel. Para un video nuevo: crea src/reels/<Nombre>.tsx con el kit y agrégalo aquí.
import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './kit';
import {ArbolNavidadV3, ARBOL_V3} from './reels/ArbolNavidadV3';
import {Demo, DEMO} from './reels/Demo';
import {AnoNuevoGala, ANO_NUEVO_GALA} from './reels/AnoNuevoGala';
import {AnoNuevoVentas, ANO_NUEVO_VENTAS} from './reels/AnoNuevoVentas';
import {AnoNuevoIA, ANO_NUEVO_IA} from './reels/AnoNuevoIA';

export const Root: React.FC = () => (
  <>
    <Composition id={ARBOL_V3.id} component={ArbolNavidadV3} durationInFrames={ARBOL_V3.frames} fps={FPS} width={W} height={H} />
    <Composition id={ANO_NUEVO_VENTAS.id} component={AnoNuevoVentas} durationInFrames={ANO_NUEVO_VENTAS.frames} fps={FPS} width={W} height={H} />
    <Composition id={ANO_NUEVO_GALA.id} component={AnoNuevoGala} durationInFrames={ANO_NUEVO_GALA.frames} fps={FPS} width={W} height={H} />
    <Composition id={ANO_NUEVO_IA.id} component={AnoNuevoIA} durationInFrames={ANO_NUEVO_IA.frames} fps={FPS} width={W} height={H} />
    <Composition id={DEMO.id} component={Demo} durationInFrames={DEMO.frames} fps={FPS} width={W} height={H} />
  </>
);
