/** Replaces typewriter quotes with proper ones in every string of a piece of content. */
export function tidy<T>(value: T): T {
  if (typeof value === 'string') return value.replace(/"([^"]*)"/g, '“$1”').replace(/'/g, '’') as T;
  if (Array.isArray(value)) return value.map(tidy) as T;
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, tidy(v)])) as T;
  return value;
}
