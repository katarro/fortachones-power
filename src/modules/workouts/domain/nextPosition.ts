/** Siguiente posicion (1-based): maximo existente + 1. Con huecos (series borradas) no reutiliza posiciones. */
export function nextPosition(positions: readonly number[]): number {
  return positions.length === 0 ? 1 : Math.max(...positions) + 1;
}
