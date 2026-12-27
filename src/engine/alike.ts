/** Finds a new contact that looks like someone the person already knows, as fake accounts often do. */
const SWAP: Record<string, string> = { '0': 'o', '1': 'l', i: 'l', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', і: 'l' };
const bare = (s: string) => [...s.normalize('NFKD').toLowerCase()].filter((c) => /[\p{L}\p{M}\p{N}]/u.test(c) && !/[\u0300-\u036f]/.test(c)).map((c) => SWAP[c] ?? c).join('').replace(/rn/g, 'm').replace(/(.)\1+/gu, '$1');

function oneApart(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || a === b) return a === b;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}
interface Person { id: string; name: string; username: string }
export function alike(fresh: Person, known: Person[]): string | null {
  const [name, user] = [bare(fresh.name), bare(fresh.username)];
  const hit = known.find((k) => {
    if (k.id === fresh.id) return false;
    const u = bare(k.username);
    return (name.length > 1 && bare(k.name) === name) || (u.length > 4 && oneApart(u, user)) || (u.length > 4 && user.length > u.length && user.startsWith(u) && user.length - u.length < 5);
  });
  return hit?.name ?? null;
}
