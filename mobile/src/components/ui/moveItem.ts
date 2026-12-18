export function moveItem<T>(items: T[], index: number, delta: -1 | 1): T[] {
  const next = [...items];
  [next[index], next[index + delta]] = [next[index + delta], next[index]];
  return next;
}
