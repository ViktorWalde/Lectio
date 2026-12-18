import { Affine, compose, invert, rotateTo, scale, translate } from '../../../core/geometry/affine';
import { Fold, FoldDims, outerEdge } from './page-fold';

/**
 * Luz e sombra que fazem a dobra parecer papel curvado, e não um recorte reto:
 * - no verso, junto à dobra: vinco escuro, faixa de brilho onde o papel curva para o
 *   leitor e um sombreado suave até achatar;
 * - na página que vai aparecendo: sombra projetada pela curva, forte junto à dobra.
 *
 * Os gradientes são fixos no CSS (faixas `.curl` e `.cast-strip`); por quadro só mudam a
 * posição (transform) e a intensidade (opacity), que o compositor resolve sem repintar.
 * Tudo some nos extremos (folha deitada), então começo e fim emendam sem salto.
 */

/** "Raio" visual da curva no meio da virada, em fração da largura da folha. */
const CURL_RADIUS = 0.13;
/** Faixas em múltiplos do raio (as paradas do gradiente no CSS usam a mesma escala). */
const CURL_STRIP_RADII = 3.2;
const CAST_STRIP_RADII = 1.8;
/**
 * As faixas passam um pouco da dobra, para o lado onde o recorte as esconde. Se
 * terminassem exatamente nela, a borda suavizada da faixa e a do recorte deixariam o papel
 * claro aparecer entre elas: um fio claro e tracejado ao longo da dobra.
 */
export const SEAM_OVERLAP_PX = 2;

export interface StripSizes {
  readonly curl: number;
  readonly cast: number;
}

export interface Strip {
  readonly transform: Affine;
  readonly opacity: number;
}

/** Intensidade: zero com a folha deitada, máxima no meio da virada. */
export const foldIntensity = (fold: Fold): number => Math.sin(Math.PI * fold.t);

/** A curva fica mais aberta no meio da virada, quando a folha está mais levantada. */
const radiusScale = (fold: Fold): number => 0.45 + 0.55 * foldIntensity(fold);

/** Largura das faixas no raio máximo; dimensionadas uma vez por virada. */
export function stripSizes(d: FoldDims): StripSizes {
  const r = outerEdge(d) * CURL_RADIUS;
  return { curl: CURL_STRIP_RADII * r, cast: CAST_STRIP_RADII * r };
}

/**
 * Faixa da curvatura, filha do verso (que a recorta). Vai da dobra (com a sobreposição)
 * para o lado da lombada; altura 2·halfHeight, centrada no ponto da dobra.
 */
export function curlStrip(fold: Fold, d: FoldDims, halfHeight: number): Strip {
  const width = stripSizes(d).curl;
  const inSpace = compose(
    compose(rotateTo(fold.normal, fold.point), translate(SEAM_OVERLAP_PX, 0)),
    compose(scale(radiusScale(fold), 1), translate(-width, -halfHeight)),
  );
  return {
    transform: compose(invert(fold.flapInSpace), inSpace),
    opacity: foldIntensity(fold),
  };
}

/**
 * Faixa da sombra projetada, filha da caixa da página revelada (que a recorta). Começa
 * na dobra (com a sobreposição acima) e avança para fora; altura 2·halfHeight, centrada
 * no ponto da dobra.
 */
export function castStrip(fold: Fold, d: FoldDims, halfHeight: number): Strip {
  const inSpace = compose(
    compose(rotateTo(fold.normal, fold.point), translate(-SEAM_OVERLAP_PX, 0)),
    compose(scale(radiusScale(fold), 1), translate(0, -halfHeight)),
  );
  return { transform: compose(translate(-d.inset, 0), inSpace), opacity: foldIntensity(fold) };
}
