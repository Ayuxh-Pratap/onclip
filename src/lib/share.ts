/**
 * A pixel size as a percentage of a container, for layouts kept as shares. Browsers lay out in
 * 1/64ths of a pixel and round a percentage down, so an exact share can land a 64th short and
 * move everything after it by a pixel. Half a 64th is added so it lands on the pixel asked for.
 */
const LAYOUT_UNIT = 1 / 64;

export function toShare(pixels: number, container: number): number {
  return ((pixels + LAYOUT_UNIT / 2) / container) * 100;
}
