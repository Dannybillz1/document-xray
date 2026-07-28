/**
 * Tool-specific: in-browser cosine similarity + top-k selection.
 * Vectors from the embedding worker are already L2-normalized, so cosine
 * similarity reduces to a dot product.
 */

export const TOP_K_CHUNKS = 5

function dot(a: number[], b: number[]): number {
  let sum = 0
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i]
  return sum
}

export function topKSimilar(
  queryVector: number[],
  chunkVectors: number[][],
  k: number = TOP_K_CHUNKS,
): { index: number; score: number }[] {
  const scored = chunkVectors.map((vector, index) => ({
    index,
    score: dot(queryVector, vector),
  }))
  return [...scored].sort((a, b) => b.score - a.score).slice(0, k)
}
