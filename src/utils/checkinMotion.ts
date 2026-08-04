export function checkinSlideTransform(direction: number, reducedMotion: boolean) {
  return reducedMotion ? 'none' : `translateX(${12 * direction}px)`;
}
