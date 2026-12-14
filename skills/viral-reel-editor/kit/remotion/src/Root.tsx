// Registra cada reel. Para un video nuevo: crea src/reels/<Nombre>.tsx con el kit y agrégalo aquí.
import React from 'react';
import {Composition} from 'remotion';
import {FPS, W, H} from './kit';
import {ArbolNavidadV3, ARBOL_V3} from './reels/ArbolNavidadV3';
import {Demo, DEMO} from './reels/Demo';

export const Root: React.FC = () => (
  <>
    <Composition id={ARBOL_V3.id} component={ArbolNavidadV3} durationInFrames={ARBOL_V3.frames} fps={FPS} width={W} height={H} />
    <Composition id={DEMO.id} component={Demo} durationInFrames={DEMO.frames} fps={FPS} width={W} height={H} />
  </>
);
