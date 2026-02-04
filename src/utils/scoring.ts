export interface ScoreInput {
  exactMatches: number;
  partialMatches: number;
  penalties: number;
}

export function computeScore(input: ScoreInput): number {
  return input.exactMatches * 10 + input.partialMatches * 3 - input.penalties * 5;
}
