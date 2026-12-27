/**
 * Turns a message into features for the small on-device model.
 *
 * Roman Nepali has no fixed spelling ("chha", "cha", "xa"), and the same word may arrive in
 * Devanagari ("छ"). Both are reduced to one rough sound form first, so a word learned in one
 * script or spelling also counts in the others.
 */
const CONSONANTS: Record<string, string> = {
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n',
  त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'w',
  श: 'sh', ष: 'sh', स: 's', ह: 'h',
};
const VOWELS: Record<string, string> = { अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au' };
const SIGNS: Record<string, string> = { 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', '्': '' };

function roman(word: string): string {
  let out = '';
  for (let i = 0; i < word.length; i++) {
    const c = word[i];
    if (CONSONANTS[c]) {
      out += CONSONANTS[c];
      const next = word[i + 1];
      if (next && !(next in SIGNS)) out += 'a'; // The vowel that is spoken but not written.
    } else out += VOWELS[c] ?? SIGNS[c] ?? (/[a-z\d]/.test(c) ? c : '');
  }
  return out;
}

/** One rough form per word: "chha", "cha", "xa" and "छ" meet, and so do "vane", "bhane" and "भने". */
export function sound(word: string): string {
  const w = /[\u0900-\u097f]/.test(word) ? roman(word) : word.replace(/'/g, '');
  return w
    .replace(/x/g, 'ch')
    .replace(/ph/g, 'f')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/([bcdgjkst])h/g, '$1')
    .replace(/v/g, 'b')
    .replace(/w/g, 'b')
    .replace(/z/g, 'j')
    .replace(/ks|q/g, 'k')
    .replace(/y(?=[aeiou])/g, '')
    .replace(/(.)\1+/g, '$1');
}
