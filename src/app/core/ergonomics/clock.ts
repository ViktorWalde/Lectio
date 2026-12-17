/** Duração da pausa ocular da regra 20-20-20 (olhar a 20 pés por 20 segundos). */
export const EYE_PAUSE_SECONDS = 20;

/** 125 → "02:05". */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
