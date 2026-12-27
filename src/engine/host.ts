type Line = { role: 'user' | 'assistant'; content: string };
export interface Sample {
  (input: string | Line[], options?: { signal?: AbortSignal; cache?: boolean; onText?: (now: { text: string; delta: string }) => void }): Promise<{ text: string; truncated: boolean }>;
  json(input: string, options?: { signal?: AbortSignal }): Promise<unknown>;
}
interface Snap { exists: boolean; data(): unknown }
interface Doc { get(): Promise<Snap>; set(value: unknown): Promise<unknown>; delete(): Promise<unknown>; onSnapshot(on: (s: Snap) => void, failed?: (e: unknown) => void): () => void }
/** What the page can use when it is opened inside Claude, such as in the project preview. Absent on the public site. */
interface ClaudeHost {
  use(name: 'sample'): Promise<Sample | null>;
  use(name: 'db'): Promise<{ doc(path: string): Doc } | null>;
  use(name: 'user'): Promise<{ id(): Promise<string | null> } | null>;
  use(name: 'downloads'): Promise<{ save(file: { filename: string; data: Blob }): Promise<unknown> } | null>;
}
export const claude = (globalThis as { claude?: ClaudeHost }).claude;
