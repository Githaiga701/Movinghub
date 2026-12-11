/** Bayesian average used for ranking: pulls movers with few reviews toward the prior (docs/06). */
export const bayesianRating = (avg: number, count: number, prior = 4.5, weight = 5) =>
  (prior * weight + avg * count) / (weight + count);
