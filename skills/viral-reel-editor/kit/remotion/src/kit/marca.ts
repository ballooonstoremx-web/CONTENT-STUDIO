// La marca NO se escribe aquí: llega como inputProps desde brand/profile.json
// (scripts/marca_props.py). Así no hay una segunda copia de los datos de marca.
import {getInputProps} from 'remotion';

export type Marca = {
  nombre: string;
  colores: Record<string, string>; // p. ej. navy, pink, yellow, green, blue, orange
};

const NEUTRA: Marca = {nombre: '', colores: {}};

export const marca = (): Marca => {
  const p = getInputProps() as {marca?: Marca};
  return p.marca ?? NEUTRA;
};

/** Color de la marca por nombre; si falta, usa el respaldo (blanco/negro), nunca un color inventado. */
export const color = (nombre: string, respaldo = '#FFFFFF') => marca().colores[nombre] ?? respaldo;
