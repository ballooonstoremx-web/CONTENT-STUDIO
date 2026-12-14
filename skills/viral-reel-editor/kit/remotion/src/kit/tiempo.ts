// Rejilla musical: todo (cortes, golpes de zoom, textos, efectos) cae en beats.
import {Easing} from 'remotion';

export const FPS = 30;
export const W = 1080;
export const H = 1920;

/** Devuelve F(b): el número de cuadro del beat b (admite 0.5, 0.25…). */
export const rejilla = (bpm: number, fps = FPS) => {
  const beat = (60 / bpm) * fps;
  return (b: number) => Math.round(b * beat);
};

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
/** Curva «expo out»: entra rápido y frena suave. Es la de casi todas las animaciones. */
export const ease = Easing.bezier(0.16, 1, 0.3, 1);
