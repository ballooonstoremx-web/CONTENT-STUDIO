// Fuentes libres (OFL) que descarga engine/reels/motor/setup.sh.
// render.sh las enlaza en la carpeta public del proyecto.
import React from 'react';
import {staticFile} from 'remotion';

export const Fuentes: React.FC = () => (
  <style>{`
@font-face{font-family:Baloo;src:url(${staticFile('fuentes/baloo-2-latin-800-normal.woff')})}
@font-face{font-family:Pop;font-weight:800;src:url(${staticFile('fuentes/poppins-latin-800-normal.woff')})}
@font-face{font-family:Pop;font-weight:700;src:url(${staticFile('fuentes/poppins-latin-700-normal.woff')})}
@font-face{font-family:Pop;font-weight:600;src:url(${staticFile('fuentes/poppins-latin-600-normal.woff')})}
@font-face{font-family:Paci;src:url(${staticFile('fuentes/pacifico-latin-400-normal.woff')})}
@font-face{font-family:Emo;src:url(${staticFile('fuentes/NotoColorEmoji.ttf')})}`}</style>
);
