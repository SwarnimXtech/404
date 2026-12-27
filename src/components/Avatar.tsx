const TINTS = ['#d5e6e3', '#e4dfd2', '#dbe0ea', '#ecdcd6', '#dfe6d3'];
/** The first letter on a colour that stays the same for the same person. */
export function Avatar({ name, size = 44, dot }: { name: string; size?: number; dot?: 'teal' | 'red' }) {
  const n = [...name].reduce((a, c) => a + c.codePointAt(0)!, 0);
  return (
    <span aria-hidden="true" className="relative grid flex-none place-items-center rounded-full font-head font-bold text-navy" style={{ width: size, height: size, fontSize: size * 0.4, background: TINTS[n % TINTS.length] }}>
      {[...name][0]?.toUpperCase()}
      {dot && <span className={`absolute right-0 bottom-0 size-3 rounded-full border-2 border-white ${dot === 'red' ? 'bg-red' : 'bg-teal'}`} />}
    </span>
  );
}
