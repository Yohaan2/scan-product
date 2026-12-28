interface Box {
  boundingBox: { x: number; y: number; width: number; height: number };
}

/** With several barcodes in view, the one people mean is the one inside the guide frame. */
export function pickClosestToCenter<T extends Box>(
  items: readonly T[],
  width: number,
  height: number,
): T | undefined {
  const distance = ({ boundingBox: box }: T): number =>
    Math.hypot(box.x + box.width / 2 - width / 2, box.y + box.height / 2 - height / 2);
  return items.toSorted((a, b) => distance(a) - distance(b))[0];
}
