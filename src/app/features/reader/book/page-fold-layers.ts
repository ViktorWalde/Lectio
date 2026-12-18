import { Affine, Point, toCssMatrix } from '../../../core/geometry/affine';
import { toCssPolygon } from '../../../core/geometry/polygon';
import { Fold, FoldDims, foldClips } from './page-fold';
import { Strip, castStrip, curlStrip, foldIntensity, stripSizes } from './page-fold-shading';

/** Calha entre as páginas (`.book-base-grid` em book-reader.css: 1fr 10px 1fr). */
const GUTTER_PX = 10;

const LAYERS = ['stage', 'clock', 'front', 'flap', 'flapShadow', 'curl', 'cast'] as const;
type Layer = (typeof LAYERS)[number];

/** Mede o palco (mesmas contas do CSS): duas páginas com a calha no meio, ou uma só. */
export function measureFoldDims(stage: HTMLElement, twoPage: boolean): FoldDims {
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  if (!twoPage) return { pageWidth: width, inset: 0, height };
  return { pageWidth: (width - GUTTER_PX) / 2, inset: GUTTER_PX / 2, height };
}

/**
 * As camadas da dobra no DOM. Dimensiona uma vez por virada; por quadro escreve
 * `transform` e `opacity` (compositor) e o `clip-path` de cada face. Nem o texto das
 * páginas nem os gradientes de luz são repintados durante a virada.
 */
export class FoldLayers {
  private constructor(
    readonly el: Readonly<Record<Layer, HTMLElement>>,
    /** Meia-altura das faixas de luz: cobre o livro inteiro a partir da dobra. */
    readonly reach: number,
  ) {}

  static find(root: HTMLElement): FoldLayers {
    const el = Object.fromEntries(
      LAYERS.map((layer) => [layer, root.querySelector<HTMLElement>(`[data-part="${layer}"]`)]),
    ) as Record<Layer, HTMLElement>;
    // Do ponto da dobra até qualquer canto do livro (ou do verso) cabe numa diagonal; folga de 10%.
    const reach = Math.ceil(1.1 * Math.hypot(el.stage.clientWidth, el.stage.clientHeight));
    return new FoldLayers(el, reach);
  }

  /** Faces e caixa da sombra já têm o tamanho da página pelo CSS; faltam as faixas. */
  layout(dims: FoldDims): void {
    const strips = stripSizes(dims);
    size(this.el.curl, strips.curl, 2 * this.reach);
    size(this.el.cast, strips.cast, 2 * this.reach);
  }

  render(fold: Fold, dims: FoldDims): void {
    const { front, flap, flapShadow, curl, cast } = this.el;
    const clips = foldClips(fold, dims);
    clip(front, clips.front);
    move(flap, fold.flapInSpace);
    clip(flap, clips.flap);
    move(flapShadow, fold.flapInSpace);
    clip(flapShadow, clips.flapShadow);
    flapShadow.style.opacity = foldIntensity(fold).toFixed(3);
    paintStrip(curl, curlStrip(fold, dims, this.reach));
    paintStrip(cast, castStrip(fold, dims, this.reach));
  }
}

function size(el: HTMLElement, width: number, height: number): void {
  el.style.width = `${width}px`;
  el.style.height = `${height}px`;
}

function move(el: HTMLElement, m: Affine): void {
  el.style.transform = toCssMatrix(m);
}

function clip(el: HTMLElement, poly: readonly Point[]): void {
  el.style.clipPath = toCssPolygon(poly);
}

function paintStrip(el: HTMLElement, strip: Strip): void {
  move(el, strip.transform);
  el.style.opacity = strip.opacity.toFixed(3);
}
