import type { ReplyLang } from './types';

/** Small words that only one of the two languages uses. Spelling varies, so common variants are listed. */
const NEPALI = new Set(
  `ma malai maile mero mera timi timro timilai timle timile ta talai tero tapai tapaiko hajur u usle uslai usko uni unle unko yo tyo yesto tyasto yesle tyesle k ke kina kasari kasto kati kaha kahile
  ko kun kasle kasaile kasailai kasai kohi koi kei kehi cha chha chaina chhaina xa xaina chu chhu xu chau chhau xau chan chhan xan ho hoina haina hola huncha hunchha hunxa hudaina hunna huda thiyo thyo thiye bhayo bho bhako bhaeko bhayeko bhaye
  bhane bhanyo bhancha bhanchha bhanxa bhanna bhannu bhanera vane vanyo vancha vanera garcha garchha garxa garne garnu garyo garera gareko gardai garu garum garau gara gar gariracha gariraheko garirako magyo magcha magirako mageko
  pathau pathaye pathayo pathauna pathaidiye diyo diye dinu dinchu deu dinus lagyo lagcha lagxa lagirako lagyo man mann dar ghar ghara aama ama mummy buwa buba bau dai didi bhai bahini sathi keti keta manche manxe
  ra ani tara natra pani ni hai na la aba aile ahile aaja aja hijo bholi raati rati sanga sita bata lai le ma mai garda ramro naramro dherai thorai ali sabai aru arko euta euti ek jana janu jau aau aija jhan matra yaha tyaha huss oi oe
  chahiyo chahincha milcha mildaina sakdina sakchu sakinna thaha dhanyabad dhanyawad namaste namaskar sanchai sutchu gaye auxa aucha aauchan khayau xoro chora chori baccha nachineko chineko bhetna phone padhna khusi dukhi eklo murkha jhur bore joke
  sundar kura gopya paisa runa marna bachna jiuna din rata chupa bekar hau timilaai garna garos hos kaam pugyo laagyo chha.`.split(/\s+/),
);
const ENGLISH = new Set(
  `i im i'm my me is am are was were the a an and or but of to in on for with that this it he she they his her their him them you your what who how why when where should can could would do does did don't dont not no yes
  have has had keep keeps want wants wanted asked asking asks someone somebody something anyone nobody send sent from about if be been being will won't cant can't tell told said says make made get got going feel need help please thanks thank
  hello hey hi bye good friend friends boyfriend girlfriend parents mother father mom mum dad brother sister account money at by as we our us so just really very because after before there then out up never always all more than now`.split(/\s+/),
);
/** Words of both languages, or names of things. They say nothing about which one is written. */
const BOTH = new Set(['ma', 'man', 'me', 'ho', 'la', 'na', 'ni', 'hi', 'ta', 'le', 'phone', 'mummy', 'bore', 'joke', 'k', 'ali', 'a', 'to', 'din', 'help', 'hey', 'hello', 'bye', 'please', 'account', 'dar', 'gar', 'us', 'no']);

/** The language and script a text is written in. When it could be either, the one used before is kept. */
export function tongueOf(text: string, before: ReplyLang): ReplyLang {
  const deva = (text.match(/[\u0900-\u097f]/g) ?? []).length;
  const latin = (text.match(/[a-z]/gi) ?? []).length;
  if (deva > latin / 2 && deva) return 'ne';
  let [ne, en] = [0, 0];
  for (const w of text.toLowerCase().replace(/[’‘]/g, "'").match(/[a-z']+/g) ?? []) {
    const weight = BOTH.has(w) ? 0.4 : 1;
    if (NEPALI.has(w)) ne += weight;
    if (ENGLISH.has(w)) en += weight;
    // Endings that Nepali verbs and nouns carry and English words do not.
    if (!NEPALI.has(w) && !ENGLISH.has(w) && /(?:[cx]ha|chhu|chu|eko|ako|iyo|ayo|lai|haru|dai|daina|dina|nchan|irako|iraheko)$/.test(w)) ne += 1;
  }
  if (ne === en) return before === 'ne' && latin ? (en ? 'en' : 'rn') : en && !ne ? 'en' : before;
  return ne > en ? 'rn' : 'en';
}
