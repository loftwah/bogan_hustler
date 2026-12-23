export const confidence = 70
export const tiers = [
  'Spot prices',
  'Price guide',
  'Market depth',
  'Local tips',
] as const

export function intel(points: number) {
  const level = points >= 45 ? 3 : points >= 30 ? 2 : points >= 15 ? 1 : 0
  return {
    title: tiers[level],
    guide: level >= 1,
    depth: level >= 2,
    tips: level >= 3,
  }
}

export function relativePrice(quote: number, base: number) {
  const diff = Math.round((quote / base - 1) * 100)
  return diff === 0
    ? 'At base price'
    : diff < 0
      ? `↓ ${-diff}% below base`
      : `↑ ${diff}% above base`
}

export function nextStop(
  points: number,
  roll: number,
  chance = confidence
): 'festival' | 'quiet' | null {
  if (!intel(points).tips) return null
  return roll * 100 < chance ? 'festival' : 'quiet'
}
