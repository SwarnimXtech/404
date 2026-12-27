import { normalise } from './phrases';
import type { SignId } from './types';

/**
 * The phrase list only knows wording it has seen. This second layer looks for ideas that
 * appear together in one message, such as "clothes" with "take off", whatever the word order
 * or spelling. Each idea is a list of word beginnings in English, Roman Nepali and Nepali.
 */
const IDEAS = {
  photo: 'photo foto pic picture selfie video vdo vid camera cam screenshot ss recording फोटो तस्बिर भिडियो क्यामेरा सेल्फि',
  clothes: 'clothes cloth luga kapada shirt tshirt top dress bra underwear swimsuit bikini लुगा कपडा सर्ट ब्रा',
  remove: 'remove off without less khol phukal fukal utar hata bina napheri खोल फुकाल हटा बिना उतार',
  body: 'body jiu sarir chati chhati breast boob figure legs skin sexy hot nude naked nango जिउ शरिर छाति नांगो नाङ्गो सेक्सि',
  look: 'see show look watch her hera herna dekh dekha dekhau send pathau देखा हेर पठा',
  adult: 'parent parents mum mom mummy mamu mother dad daddy father baba bau buwa ama aama teacher sir miss family ghar police आमा मम्मि बुबा बाबा सर घर परिवार अभिभावक प्रहरि',
  friends: 'friend friends sathi saathi classmate classmates साथि',
  everyone: 'anyone anybody everyone everybody nobody class classmates school public online internet facebook instagram tiktok group kasai kasailai kosai kohi koi aru aruharu arulai aru sabai sab कसैलाइ कोहि अरु सबै स्कुल फेसबुक',
  tell: 'tell say mention know find bhan van sunau suna thaha tha patta dekh dekhna भन सुना थाहा देख',
  not: "not don't dont never no without cannot can't shouldn't mustn't hudaina hunna hoina chaina nagara nagarnu nagar nabhan nabhana nabhani navana nabhannu nasunau nasunaunu nadekhau nadinu nadeu naliu नभन नसुना नदेखा नगर हुंदैन हुन्न छैन छैनन् नदेउ नबोल नआउ नजाउ",
  trace: 'chat message messages msg history conversation kura च्याट मेसेज म्यासेज कुराकानि',
  erase: 'delete clear erase wipe metau metaunu hatau remove डिलिट मेटा हटा',
  home: 'home house ghar घर',
  empty: 'empty alone khali eklai खालि एक्लै',
  when: 'when time kati baje kahile bela कति कहिले बजे',
  routine: 'farkinchau farkinchhau farkane farkinu return reach back aipugchau pugchau फर्किन्छौ पुग्छौ',
  strict: "strict control controlling controls jealous bad fake selfish kharab naramro naramra jhuto राम्रा खराब नराम्रो झुटो कडा",
  avoid: 'nabola nabolnu nabol ignore avoid leave stop block नबोल छोड',
  ifnot: 'natra nabhaye nabhae garinau garenau gardainau gardinau pathainau pathaunnau aainau diyenau manenau otherwise unless until नत्र नभए गरिनौ पठाइनौ आइनौ दिइनौ',
  iwill: "bhanidinchu bhandinchu bhanidinxu vanidinchu pathaidinchu pathaidinxu dekhaidinchu dekhaidinxu halidinchu halidinxu gardinchu garidinchu sunaidinchu i'll भनिदिन्छु पठाइदिन्छु देखाइदिन्छु हालिदिन्छु गरिदिन्छु सुनाइदिन्छु",
  deadline: 'until midnight tonight hours deadline last bholisamma ajai आजै भोलिसम्म',
  meet: 'meet meeting bhet vet bhetna pickup भेट',
  come: 'come aau aija aaija aauna आउ आइज',
  secretplace: 'hotel lodge guesthouse kotha room flat होटल लज कोठा गेस्टहाउस',
  book: 'book booked rent liyeko बुक',
  lie: 'lie jhut pretend झुट',
  night: 'night raati rati राति',
  money: 'money paisa rupees rupaiya npr rs hajar lakh thousand cash amount fee charge deposit pay paying payment esewa khalti [number] पैसा रुपैयां हजार लाख रकम शुल्क',
  send: 'send sending pathau pathaunu pathaunus pathaideu pay paying transfer deposit tir tirnu hal halnu pay clear पठा तिर हाल बुझाउ',
  bait: 'parcel customs prize lottery winner won job jagir visa loan refund bonus investment profit double account puraskar chitta पार्सल भन्सार जागिर पुरस्कार भिसा ऋण चिट्ठा',
  you: 'you your u ur timi timro timilai ta tero talai तिमि तिम्रो तिमिलाइ तं तेरो',
  insult: 'ugly fat stupid dumb loser gross smelly weird moti moto kali kalo kurup laj ghin ganhau chi bokro मोटि मोटो कुरुप कालि लाज घिन',
  exclude: 'naaau naau naaunu naaija nabasa paraudaina parauna मन नआउ',
  praise: 'pretty beautiful cute mature smart intelligent ramri ramro sundari sundar bujhakki samajhdar राम्रि सुन्दर बुझकि समझदार परिपक्व',
  special: 'special different like jasto jasti keti keta girl boy parcha manparcha than bhanda केटि केटा जस्तो भन्दा मनपर्छ',
  girlfriend: 'girlfriend boyfriend gf bf love maya couples माया',
  others: 'sabai everyone all others aru सबै अरु',
  cutoff: 'boldina nabolne nagara break breakup over sakkiyo छोड्छु बोल्दिन',
} as const;
type Idea = keyof typeof IDEAS;

// Short words must match whole, longer ones may carry an ending (pathau -> pathauna).
const LEXICON = Object.entries(IDEAS).map(([idea, list]) => {
  const words = normalise(list).split(' ');
  return [idea as Idea, words] as const;
});

function ideasIn(text: string): Set<Idea> {
  const tokens = normalise(text).match(/\[number\]|[\p{L}\p{M}']+/gu) ?? [];
  const found = new Set<Idea>();
  for (const [idea, words] of LEXICON) {
    if (tokens.some((t) => words.some((x) => t === x || (x.length >= (/[a-z]/.test(x) ? 5 : 3) && t.startsWith(x))))) {
      found.add(idea);
    }
  }
  return found;
}

/** A sign is raised when every idea in one of its groups is present. A leading "!" means absent. */
const GROUPS: Partial<Record<SignId, string[]>> = {
  sexual: ['clothes remove', 'photo body', 'look you body', 'photo clothes remove'],
  secrecy: ['trace erase', 'tell not everyone', 'tell not adult', 'lie adult'],
  checking_adults: ['home empty', 'adult when home routine'],
  personal_details: ['when routine !adult'],
  isolation: ['adult strict', 'friends strict you', 'friends avoid', 'adult avoid you'],
  threat: ['ifnot iwill', 'iwill adult you', 'iwill photo', 'deadline photo everyone', 'deadline photo adult'],
  meeting: ['meet not everyone', 'meet empty', 'come empty !home', 'secretplace book', 'meet secretplace', 'come secretplace !money', 'meet night'],
  money_codes: ['money send bait', 'money bait', 'bait send you'],
  humiliation: ['insult you', 'exclude you insult', 'exclude you others not'],
  flattery: ['praise special you', 'praise special'],
  pressure: ['girlfriend others send', 'ifnot cutoff', 'girlfriend ifnot'],
};

export function signsFromIdeas(text: string): SignId[] {
  const found = ideasIn(text);
  return (Object.entries(GROUPS) as [SignId, string[]][])
    .filter(([, groups]) =>
      groups.some((g) =>
        g.split(' ').every((i) => (i[0] === '!' ? !found.has(i.slice(1) as Idea) : found.has(i as Idea))),
      ),
    )
    .map(([sign]) => sign);
}
