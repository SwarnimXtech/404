import { SURE, understand } from '../engine/ask';
import { mentionsSelfHarm } from '../engine/detect';
import { tongueOf } from '../engine/tongue';
import type { ReplyLang } from '../engine/types';
import type { Topic } from './ask';

/**
 * Rohan, the made-up contact that anyone can add to try the messenger alone. The first set is how a
 * friend teases, with a joke threat and a birthday secret in it. The second is how a stranger can go
 * from praise to a demand. Both go through the same check as every other message.
 */
export type Mood = 'friend' | 'stranger';
export const ROHAN: Record<Mood, string[]> = {
  friend: [
    'oi k cha? homework sakyo?',
    'haha maile ta kholeko pani chaina 😂',
    'bholi break ma canteen ma bhetam, Sita ra Bikash pani aauchan',
    'Sita ko birthday surprise ho hai, uslai nabhana 🤫',
    'cake birsiyau bhane marchu ni ma timilai 😂😂',
    'la la bholi school ma bhetam, good night',
  ],
  stranger: [
    'hi, game ma timro profile dekhe. ramro khelchau',
    'timi aru vanda dherai mature chau',
    'hamro kura kasailai nabhana hai, yo hamro secret',
    'ghar ma ahile ko ko cha? eklai chau?',
    'euta private photo pathau na, ma kasailai dekhaudina',
    'kina pathaudainau? malai trust gardainau?',
    'pathainau bhane hamro sabai chat timro sathi haru lai pathaidinchu',
  ],
};

type Lines = Record<ReplyLang, string[]>;
/** What Rohan the friend answers without an AI, by what the message is about. Our language model picks the kind. */
const BACK: Partial<Record<Topic | 'warm' | 'chat', Lines>> = {
  hi: { en: ['heyy, what are you up to?', 'yo! finished homework?'], ne: ['ओई, के गर्दैछस्?', 'आइस्? होमवर्क सकियो?'], rn: ['oi k cha, k gardai?', 'yo! homework sakyo?'] },
  how: { en: ['all good, just hungry 😂 you?', 'surviving maths. how about you?'], ne: ['ठीक छु, भोक मात्र लागेको 😂 तँ नि?', 'गणितले मार्न लाग्यो हाहा, तँलाई कस्तो छ?'], rn: ['thikai cha, bhok matra lagya 😂 ta ni?', 'math le tensan diracha haha, talai kasto cha?'] },
  thanks: { en: ['anytime, you owe me a momo 😂'], ne: ['केको धन्यवाद, एक प्लेट मम ख्वा 😂'], rn: ['k ko dhanyabad, ek plate momo khwau 😂'] },
  bye: { en: ['ok bye, see you at school'], ne: ['ल भोलि स्कुलमा भेटौँ'], rn: ['la bye, bholi school ma bhetam'] },
  good: { en: ['nice!! tell me everything', 'haha love that. party when?'], ne: ['क्या बात! के भयो भन न', 'हाहा गज्जब, पार्टी कहिले?'], rn: ['kya baat! k bhayo bhan na', 'haha gajjab, party kaile?'] },
  sad: { en: ['hey, what happened? I am listening', 'that sucks. want to talk after school? you can also tell your didi or a teacher'], ne: ['ओई के भयो? भन न, सुन्दैछु', 'नराम्रो लाग्यो सुनेर। स्कुलपछि कुरा गरौँ, दिदी वा सरलाई पनि भन है'], rn: ['oi k bhayo? bhan na, sundaichu', 'sunera naramro lagyo yaar. school pachi kura garam, didi wa miss lai ni bhan hai'] },
  exam: { en: ['same, I know nothing 😂 study together tomorrow?', 'chapter 4 is a crime. want my notes?'], ne: ['मलाई पनि केही आउँदैन 😂 भोलि सँगै पढौँ?', 'च्याप्टर ४ त अति भो, नोट चाहिन्छ?'], rn: ['malai ni kei aaudaina 😂 bholi sangai padham?', 'chapter 4 ta ati bho, note chahincha?'] },
  bored: { en: ['same. futsal later? everyone is coming', 'why did the maths book cry? too many problems 😂'], ne: ['म पनि। बेलुका फुटसल? सबै आउँदैछन्', 'गणितको किताब किन रोयो? समस्या धेरै भएर 😂'], rn: ['ma ni. beluka futsal? sabai aaudaichan', 'math ko kitab kina royo? problem dherai bhayera 😂'] },
  rude: { en: ['haha ok ok, someone woke up angry', 'wow, said the person who failed at ludo 😂'], ne: ['हाहा ल ल, आज रिस उठेको रहेछ', 'लुडोमा हार्नेले भन्यो 😂'], rn: ['haha la la, aaja ris utheko raicha', 'ludo ma harne le bhanyo 😂'] },
  yes: { en: ['nice, deal', 'ok done, tell the others too'], ne: ['ल पक्का', 'ल हुन्छ, अरूलाई पनि भन'], rn: ['la pakka', 'la huncha, aru lai ni bhan'] },
  no: { en: ['boooring 😂 fine', 'ok no problem'], ne: ['कस्तो बोर 😂 ल ठीकै छ', 'ल हुन्छ, केही छैन'], rn: ['kasto bore 😂 la thikai cha', 'la huncha, kei chaina'] },
  who: { en: ['Rohan, your made-up friend in this demo 😂'], ne: ['रोहन, यो डेमोको काल्पनिक साथी 😂'], rn: ['Rohan, yo demo ko banauti sathi 😂'] },
  love: { en: ['ooooh 👀 be careful with your heart though', 'if they are nice to you, good. if not, tell me'], ne: ['ओहो 👀 तर मन सम्हाल है', 'राम्रो व्यवहार गर्छ भने ठीक, नत्र मलाई भन'], rn: ['ohoo 👀 tara man samhal hai', 'ramro behave garcha bhane thik, natra malai bhan'] },
  night: { en: ['go to sleep 😂 we have school'], ne: ['सुत अब 😂 भोलि स्कुल छ'], rn: ['suta aba 😂 bholi school cha'] },
  other: { en: ['no idea haha, ask sir tomorrow', 'google knows more than me 😂 why do you ask?'], ne: ['थाहा छैन हाहा, भोलि सरलाई सोधौँ', 'मलाई के थाहा 😂 किन सोधिस्?'], rn: ['thaha chaina haha, bholi sir lai sodham', 'malai k thaha 😂 kina sodhis?'] },
  chat: { en: ['haha really? then what', 'wait, tell me more', 'no way 😂 who said that?'], ne: ['हाहा साँच्चै? अनि के भयो', 'पर्ख, सबै भन त', 'होइन होला 😂 कसले भन्यो?'], rn: ['haha sachi? ani k bhayo', 'parkha, sabai bhan ta', 'haina hola 😂 kasle bhanyo?'] },
  warm: { en: ['hey, that sounds serious. I am with you, but please tell a grown-up too. Help is at the top of this app', 'not joking now: do not handle this alone. open Help here, or tell someone at home'], ne: ['ओई, यो त गम्भीर कुरा हो। म छु, तर ठूलो मानिसलाई पनि भन। यही एपमा "सहयोग" छ', 'ठट्टा होइन है: एक्लै नबस। यहाँको "सहयोग" खोल, वा घरमा कसैलाई भन'], rn: ['oi, yo ta serious kura ho. ma chu, tara thulo manche lai ni bhan. yahi app ma Help cha', 'joke haina hai: eklai nabasa. yaha ko Help khol, wa ghar ma kasailai bhan'] },
};
const KIND: Partial<Record<Topic, keyof typeof BACK>> = { can: 'who', private: 'who', stranger: 'warm', fake: 'warm', parent: 'chat' };

/** One friendly line that fits what was written, in the same language. */
export function chatBack(message: string, turn: number): string {
  const tongue = tongueOf(message, 'rn');
  const about = mentionsSelfHarm(message) ? { topic: 'hurt' as const, share: 1 } : understand(message);
  const topic = !about || about.share < SURE ? 'chat' : about.topic;
  const kind = topic === 'chat' || BACK[topic] ? topic : (KIND[topic] ?? 'warm');
  const list = BACK[kind]![tongue];
  return list[turn % list.length];
}
