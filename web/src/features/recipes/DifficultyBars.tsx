import type { RecipeDifficulty } from '../../types/recipe'

export function DifficultyBars({ level }: { level: RecipeDifficulty }) {
  return <span className="difficulty-bars" data-level={level} aria-hidden="true"><i /><i /><i /></span>
}
