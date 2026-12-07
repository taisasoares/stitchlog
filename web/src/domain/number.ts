export function integerIn(value: string, minimum: number, maximum: number): number | null {
  const number = Number(value)
  return Number.isInteger(number) && number >= minimum && number <= maximum ? number : null
}
