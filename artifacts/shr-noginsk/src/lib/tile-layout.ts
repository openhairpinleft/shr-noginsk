interface Artwork {
  id: string;
  title: string;
  imageUrl: string;
  year: number | null;
  technique: string;
  dimensions: string;
}

export function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return (s >>> 0) / 4294967296;
  };
}

export function slugToSeed(slug: string): number {
  return slug.split('').reduce((acc, c) => (Math.imul(acc, 31) + c.charCodeAt(0)) | 0, 0) >>> 0;
}

const TILE_SIZES: [number, number][] = [
  [1, 1], // small square
  [2, 1], // wide landscape
  [1, 2], // tall portrait
  [2, 2], // large square
  [3, 1], // panoramic strip
  [1, 3], // tall portrait
  [3, 2], // large wide
];

const WEIGHTS = [5, 3, 3, 2, 1, 2, 1];

export function assignTileSizes(artworks: Artwork[], slug: string): [number, number][] {
  const rand = seededRand(slugToSeed(slug));
  const totalWeight = WEIGHTS.reduce((a, b) => a + b, 0);
  return artworks.map(() => {
    let r = rand() * totalWeight;
    for (let i = 0; i < TILE_SIZES.length; i++) {
      r -= WEIGHTS[i];
      if (r <= 0) return TILE_SIZES[i];
    }
    return [1, 1];
  });
}