# Paso 6: música, efectos y mezcla

## Música
- `mezclar.py` usa `engine/reels/motor/audio.py` sin cambios. Todo está sintetizado y la melodía es original, así que permite uso comercial sin licencias.
  - `navidad`: re mayor, con cascabeles. Para temporada navideña.
  - `pop`: do mayor, hi-hat, sin cascabeles. Para todo el año.
  - `suave`: sin palmas, bombo solo en el 1. Para piezas emocionales, premium o ASMR.
  - `pista`: un WAV o MP3 que la dueña aporte **con licencia comercial confirmada**. Si la red lo pide, declara el BPM real en el plan.
- **Sonidos en tendencia de Instagram o TikTok:** no se incrustan en el MP4. Si la dueña quiere uno, se agrega en la app al publicar. Entrega también la versión sin música si lo pide.
- **Duración** en compases completos: beats múltiplo de 4. A 128 BPM, 40 beats son 18.75 s y 48 beats son 22.5 s.

## Efectos (cada uno pegado a algo que se ve)
| Efecto | Cuándo |
|---|---|
| `pop` | Aparece un globo o racimo, entra un texto, hay un corte de 1 beat (gain 0.5–0.9, pan alterno ±0.15) |
| `whoosh` | Movimiento de cámara o whip. Empieza 0.1–0.2 s antes del corte (`seg` negativo) |
| `whoosh_rev` + `sparkle_rev` | Rebobinado |
| `riser` | Los 0.95 s previos a la revelación |
| `impact` | La revelación (beat exacto) o la palabra clave del hook |
| `sparkle` | Brillo, estrella, destellos o el CTA |
| `foil` | Globos metálicos que se mueven o se colocan |

- **Silencio antes del impacto:** `silencios: [[b-0.65, b]]`. Es el «drop» que hace explotar la revelación.
- **Frenado de cinta:** `cinta: [[b0, b1]]`, junto con el rebobinado visual.
- **Voz:** si la dueña habla, la música va en `musica: 0.35`, con subtítulos y sin efectos encima de la voz.

## Masterizado (`masterizar.sh`)
El objetivo es -14 a -15 LUFS integrados y un pico real ≤ -1 dBTP después del AAC. No subas el limitador: empeora el pico (lección de V2). La receta está en el script.
