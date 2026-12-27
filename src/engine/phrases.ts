import type { SignId } from './types';

export interface Rule {
  sign: SignId;
  any: RegExp;
  /** The line is ignored when this also matches, for example a bank saying "never share your OTP". */
  unless?: RegExp;
}

/** Makes common spelling variants equal, so small slips such as ि for ी still match. */
export function normalise(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u200b-\u200d\u2060]/g, '')
    .replace(/[’‘`]/g, "'")
    .replace(/आा/g, 'आ')
    .replace(/ी/g, 'ि')
    .replace(/ू/g, 'ु')
    .replace(/ऊ/g, 'उ')
    .replace(/ई/g, 'इ')
    .replace(/ँ/g, 'ं')
    .replace(/([a-z])\1{2,}/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

const re = (...parts: string[]) => new RegExp(parts.map((p) => normalise(p)).join('|'), 'u');
// Latin word edges. Devanagari is matched without them because words take endings.
const w = (s: string) => `(?<![a-z])(?:${s})(?![a-z])`;

const PHOTO = '(?:photo|pic|pics|picture|pictures|foto|photos|selfie|video|vid)';
const PRIVATE = '(?:nude|nudes|naked|topless|bikini|sexy|private|nango|nangai|undress(?:ed)?|without (?:your |any )?(?:clothes|shirt|top)|luga (?:bina|nalagai|nalagaera|kholera|phukalera)|bina luga)';

export const RULES: Rule[] = [
  {
    sign: 'flattery',
    any: re(
      w('(?:more|so|very|really|way|much) (?:more )?(?:grown ?up|mature|adult)|(?:you|u) (?:act|look|seem|sound) (?:[a-z]+ ){0,4}(?:older|mature|grown ?up)|(?:than|unlike) (?:other |all )?(?:people|kids|girls|boys|others) (?:of )?your age'),
      w('(?:timi|timro) .{0,20}(?:mature|samajhdar|bujhne)|aru (?:keti|keta|sathi)(?:haru)? (?:jasto|jasti) (?:chainau|hoina|hoinau)|timi (?:special|sabai ?bhanda|dherai|kati) .{0,14}(?:ramri|ramro|sundar|cute|hot|special)|(?:model|heroine|hero) (?:jasto|jasti)'),
      '(?:अरु|अरू) (?:केटि|केटा|साथि).{0,10}(?:जस्तो|जस्ति)|समझदार|म्याचोर',
      w('mature(?: for your age)?|(?:older|smarter) than your age|not like other (?:girls|boys|kids)|special (?:girl|boy)'),
      w('(?:timi|timro|you(?:\'re| are)).{0,18}(?:dherai ramri|ekdam ramri|sabai ?bhanda ramri|dherai ramro chau|so (?:beautiful|pretty|hot|gorgeous|special))'),
      w('umer (?:bhanda|vanda)'),
      'उमेर ?भन्दा',
      'तिमि.{0,12}(?:धेरै|एकदम|सबै ?भन्दा) (?:राम्रि|सुन्दर|परिपक्व)',
    ),
  },
  {
    sign: 'personal_details',
    any: re(
      w('(?:ghar|school|college|tuition)(?:ko)? (?:address|location|thegana|naam|name)|kaha(?:n)? (?:pad|padh|bas|bus)[a-z]*|(?:location|address) (?:deu|pathau|share|send)[a-z]*|kati (?:barsa|varsa|saal|sal)[a-z]*|(?:kati ?class|class ?kati)'),
      w('(?:which|what) (?:class|grade|area|street|town|city|bus)|(?:ur|your) (?:age|address|location|surname)|where(?:\'s| is) your (?:house|home|school)|how old (?:r|are) (?:u|you)'),
      w('(?:kun|kata|kaha(?:n)?) ?(?:ko )?(?:school|college|class)|(?:school|college|class) (?:kun|kaha(?:n)?)'),
      w('ghar (?:kaha(?:n)?|kata)|kaha(?:n)? (?:baschau|baschhau|baschheu|basne|ho ghar)|thegana (?:deu|pathau|k ho|ke ho)'),
      w('(?<!jersey |roll )number (?:deu|pathau|k ho|ke ho)|kati barsa(?:ko|ki)?|umer kati'),
      w('(?:what|which) school|where do you (?:live|study)|what(?:\'s| is) your (?:address|school|phone number|number|full name)|how old are you|send (?:me )?your (?:location|address)|share your location'),
      'कुन (?:स्कुल|विद्यालय|कलेज|कक्षा)|घर कहां|कहां बस्छौ|ठेगाना (?:देउ|पठाउ|के हो)|कति बर्ष|कति वर्ष|उमेर कति',
    ),
  },
  {
    sign: 'checking_adults',
    any: re(
      w('(?:is )?(?:anyone|anybody|someone|somebody)(?: else)? (?:at|in|with|around|near|there|home)|(?:are )?(?:your )?(?:parents|mum|mom|dad|family) (?:at )?(?:home|out|away|sleeping)|when (?:do|will|are) your (?:parents|mum|mom|dad)'),
      w('(?:mummy|mommy|baba|buwa|bau|ama|aama)(?: ?(?:baba|buwa|ama))? (?:kati(?: ?baje| ?bela)|kahile|kata|sutyo|sute|office|bahira)[a-z ]*|(?:sanga|najik|cheuma) (?:ko|kohi|koi) (?:cha|chha|xa)|(?:phone|mobile) (?:kasle|kohi le|mummy le) (?:her|check)[a-z]*'),
      '(?:आमा|बुबा|बाबा|मम्मि).{0,8}(?:कति बजे|कहिले|कहां|सुत)',
      w('ghar ?(?:ma)? ?(?:ko|ko ko|kohi) (?:cha|chha|chan|chhan)|(?:eklai|ekalai) (?:chau|chhau|cha|chhau ki)'),
      w('(?:mummy|mommy|mom|baba|buwa|ama|aama|daddy|papa)(?: ?(?:baba|buwa|daddy|papa))? (?:ghar ?ma )?(?:cha|chha|chan|chhan|hunuhuncha|kaha(?:n)?)'),
      w('(?:are )?(?:you|u) (?:home )?alone|who(?:\'s| is) (?:at )?home|who(?:\'s| is) with you|(?:are |is )?your (?:parents|mum|mom|dad) (?:home|asleep|there|around)|(?:does|do) (?:anyone|your (?:mum|mom|dad|parents)) (?:check|see|read) your (?:phone|messages)'),
      'घरमा (?:को|को को|कोहि) (?:छ|छन्|छन)|एक्लै (?:छौ|छ)',
    ),
  },
  {
    sign: 'private_app',
    any: re(
      w('(?:do you have|got|have|use|using|u on|you on|on) (?:telegram|whatsapp|snapchat|snap|viber|signal|discord|insta)|(?:telegram|whatsapp|snapchat|snap|viber|signal|discord)(?: ?(?:id|number|ma|chalau|cha|chha|use))[a-z]*|(?:arko|naya) (?:app|account|id) (?:ma|bata|banau)[a-z]*|(?:private|personal) (?:chat|ma|message|dm)|(?:pm|dm) (?:me|gara|gar)'),
      w('(?:telegram|whatsapp|whats app|snapchat|snap|viber|signal|discord|insta|instagram|imo|messenger)(?: ?(?:ma|tira|bata|on|to))? (?:aau|aauna|aaija|kura|message|add|join|id)'),
      w('(?:move|switch|talk|chat|come|text|message|add) (?:me |to me |over )?(?:to|on|in) (?:telegram|whatsapp|snapchat|snap|viber|signal|discord)'),
      w('(?:secret|disappearing|vanish) (?:chat|message|messages|mode)'),
      '(?:टेलिग्राम|ह्वाट्सएप|व्हाट्सएप|ह्वाट्सयाप|स्न्यापच्याट|भाइबर|डिस्कर्ड)(?:मा)? (?:आउ|कुरा)',
    ),
  },
  {
    sign: 'secrecy',
    any: re(
      w('(?:hami|hamro|haami) ?(?:dui|duita|duijana|duitako)[a-z]* ?(?:ko )?(?:bich|bichma|beech)(?: ?ma)?(?: ?(?:matra|mattra|rakha|rakh))?|(?:ghar|mummy|baba|sathi|sabai|kasai|kosai|kohi)[a-z]*(?: ?ma| ?lai| ?le)? (?:thaha|tha|patta)[a-z ]{0,8}(?:hudaina|hunna|nadeu|nadinu|napaos|hunuhunna|nahos)|(?:thaha|tha) na ?(?:deu|dinu)|chup(?:chap)? (?:laga|bas|rakha)[a-z]*|luka(?:u|era|yera) (?:rakha|rakh|gara)?'),
      w("(?:just|only|stays?|stay) between (?:us|you|me)|(?:they|she|he|your (?:parents|mum|mom|dad|teacher)) (?:must|can|should|need)(?:n'?t| ?not| never) (?:to )?(?:know|find out|see)|(?:hide|clear) (?:this|the|our|your) (?:chat|chats|messages|phone)|don'?t (?:mention|let)"),
      'हामि दुइ ?(?:जना)?(?:को)? ?बिच|थाहा न ?(?:देउ|दिनु|होस्)|थाहा (?:दिनु )?(?:हुंदैन|हुन्न)|चुप ?(?:चाप|लाग)',
      w('kasa(?:i)?lai (?:pani )?(?:na ?bhana?|na ?vana?|na ?bhani|na ?vani|na ?bhannu|na ?vannu|na ?sunau|na ?dekhau)[a-z]*'),
      w('(?:mummy|mommy|mom|baba|buwa|ama|aama|ghar ?ma|sir|teacher)(?:lai)? (?:kasa(?:i)?lai )?(?:na ?bhan|na ?van)[a-z]*'),
      w('(?:chat|message|messages|kura) (?:delete|metau|metaideu|hatau)[a-z]*|delete (?:this|the|our|these) (?:chat|chats|message|messages|conversation)'),
      w('hamro (?:secret|gopya)|gopya rakh[a-z]*'),
      w("(?:don'?t|do not|never|dont) (?:tell|show|say (?:this |anything )?to) (?:anyone|anybody|your|ur|her|him|them|mum|mom|dad|nobody|no one)"),
      w('(?:our|little|a) secret|keep (?:this|it) (?:between us|secret|a secret|quiet|private)|between (?:you and me|us only|just us)|no one (?:can|should|must) know'),
      '(?:कसैलाई|मम्मिलाई|आमालाई|बुबालाई|बाबालाई|घरमा)(?: पनि)? ?न ?(?:भन|सुना|देखा)|हाम्रो (?:गोप्य|सेक्रेट)|गोप्य राख|(?:च्याट|मेसेज|म्यासेज) (?:डिलिट|मेटा)',
    ),
  },
  {
    sign: 'isolation',
    any: re(
      w('(?:sathi|saathi|unko|un?iharu|tini ?haru|gharko|gharka)[a-z ]{0,8}(?:kura)? ?(?:na ?suna|na ?mana|chod|chhod|use gar)[a-z]*|(?:use|fasau|jalan|irshya) (?:matra )?(?:gare|gar)[a-z ]*|(?:sathi|saathi)[a-z ]{0,6}(?:jhuta|kharab|naramro|fake)|timro (?:kohi|koi) (?:chaina|chhaina)|ma (?:chu|chhu) (?:ni|timro lagi)'),
      w("(?:your |ur |those )?(?:friends|parents|family|teachers)[a-z' ]{0,12} (?:jealous|fake|using you|against|controlling|bad for you)|you (?:only|just) need me|(?:i'?m|i am) all you (?:have|need)|(?:choose|pick) (?:me|them)"),
      '(?:साथि|उनि)हरुको कुरा नसुन|तिम्रो कोहि छैन',
      w('(?:timro |timilai )?(?:mummy|mommy|mom|baba|buwa|ama|aama|parents|family|sathi|sathiharu|saathi)(?: ?baba)?(?: ?le)?(?: ta)?(?: timilai)? (?:kehi )?(?:bujhdaina|bujhdainan|bujdaina|bujhdainan|maya gardaina|maya gardainan)'),
      w('(?:ma|maile) (?:matra|mattra) (?:timilai )?(?:bujhchu|bujchu|bujhchhu|maya garchu)|mero (?:matra|mattra)'),
      w('(?:un?iharu|sathiharu|saathiharu|sathi)(?:sanga|sita)? (?:na ?bola|kura nagara)[a-z]*'),
      w("(?:your |ur )?(?:parents|mum|mom|dad|family|friends|teachers)(?: just)? (?:don'?t|do not|doesn'?t|dont|never|won'?t|will never) (?:understand|get|love|care|trust|support)(?: about)?"),
      w("(?:only i|i'?m the only one who|i am the only one who|nobody else|no one else) (?:really )?(?:understand|understands|love|loves|care|cares|get|gets)[a-z]*(?: about)? ?(?:you)?|(?:stop|quit) (?:talking to|seeing|hanging out with) (?:your |him|her|them)"),
      '(?:मम्मिले|आमाले|बुबाले|बाबाले|साथिहरुले|परिवारले).{0,10}(?:बुझ्दैन|माया गर्दैन)|म मात्रै? (?:तिमिलाई )?(?:बुझ्छु|माया गर्छु)',
    ),
  },
  {
    sign: 'pressure',
    any: re(
      w("(?:i thought you|you said you) (?:loved|trusted|liked|cared|were)|(?:don'?t|dont) be (?:shy|scared|a baby|boring)|(?:last|one) (?:time|chance)|(?:hurry|quick|quickly|now) (?:or|before)|if you (?:don'?t|dont|won'?t) (?:i|we|it)[a-z' ]*(?:over|break|leave|done|sad|angry)|(?:we'?re|it'?s) over"),
      w('(?:na ?pathaye|na ?gare|na ?aaye|na ?bhane)[a-z]* .{0,24}(?:boldina|bolna chod|chodchu|chhodchu|break ?up|sakkyo|risau)[a-z]*|(?:laj|dar)[a-z]* (?:na ?man|na ?mana)[a-z]*|ek ?(?:choti|patak) (?:matra|mattra)|(?:chito|chitto|aile|ahile) (?:gara|gar|pathau|deu)|(?:sathi|maya) (?:bhaye|bhae|bhayeko|manchau|manchhau)[a-z ]*(?:bhane|vane)'),
      'नपठाए .{0,20}(?:बोल्दिन|छोड्छु)|एक ?(?:चोटि|पटक) मात्र|डराउनु पर्दैन',
      w('maya (?:gar(?:th|t|ch|chh|c|xa)?[a-z]*) (?:bhane|vane|bhaney|vaney)|(?:maya|biswas|bishwas) (?:nai )?(?:chaina|chhaina|gardainau|gardinau)'),
      w("if you (?:really |truly |actually )?(?:love|loved|trust|trusted|care|cared|liked?)|prove (?:it|that you|you|your love)|you (?:don'?t|do not|never) (?:love|trust|care)|you owe me|after (?:all|everything) i(?:'ve| have)? (?:did|done|do)?"),
      w("(?:i'?ll|i will|i'?m going to) (?:kill|hurt|cut) myself|ma (?:marchu|marchhu|mardinchu)"),
      w('(?:timro|timi ?le) (?:karan|garda)|risaunchu|risauchu|last chance|(?:right now|ahile nai|aile nai|turunt[ai]?) (?:pathau|send)|everyone (?:does|sends) (?:it|this)'),
      'माया (?:गर्छौ|गर्थ्यौ|गर्छेउ|गरेको) ?(?:भने|भए)|माया छैन|विश्वास छैन|म मर्छु',
    ),
  },
  {
    sign: 'money_codes',
    any: re(
      w('(?:deposit|advance|registration|joining|booking|visa|form|security|delivery|customs|tax) (?:fee|charge|money|amount|paisa|[0-9]+)|(?:deposit|advance|pay) (?:me )?(?:rs\.? ?)?(?:\[number\]|[0-9]+)|(?:fee|charge|advance|paisa) (?:tira|tirnu|hala|halnu|pathau)[a-z]*|(?:double|earn|kamau)[a-z]* .{0,20}(?:money|paisa|daily|din|[0-9]+)|(?:job|kaam|loan) .{0,30}(?:confirm|fee|advance|deposit)|(?:lottery|prize|cashback|puraskar|upahar)'),
      w('(?:free|sitai|sittai|nishulka) .{0,16}(?:diamond|diamonds|uc|robux|data|recharge|iphone|phone|gift)[a-z]*|(?:uc|diamond|diamonds|topup|top up|skin)[a-z]* (?:dinchu|dinxu|haldinchu|halidinchu|kindinchu)|(?:account|id)[a-z ]{0,10}(?:password|login)|(?:mobile|phone|laptop|dress|juta) (?:kindinchu|kindinxu|dinchu|dinxu)'),
      '(?:फि|शुल्क|एडभान्स) (?:तिर|हाल|पठाउ|बुझाउ)|(?:लटरि|पुरस्कार)|किनिदिन्छु|रिचार्ज गरिदिन्छु',
      w('otp|verification code|(?:6|six) ?digit code|(?:pin|mpin|password|code) (?:pathau|deu|bhana|share|send)|(?:send|share|give|tell) (?:me )?(?:the |your |that )?(?:pin|mpin|password|code)'),
      w('(?:esewa|khalti|ime ?pay|bank|qr)(?: ?(?:ma|bata|account|number))* .{0,20}(?:pathau|send|transfer|hal|deu)[a-z]*'),
      w('(?:paisa|rupaiya|rs\\.?|money) (?:[0-9]+ )?(?:pathau|pathaideu|deu|dinchu|dinchhu|dinxu|hal)[a-z]*|[0-9]+ (?:paisa|rupaiya|rs) (?:pathau|deu)[a-z]*'),
      w('(?:send|give|pay|transfer|lend) (?:me )?(?:the |some )?(?:money|rs\\.?|npr|\\$|[0-9]+)|(?:you(?:\'ve| have)?|u) won|lucky draw|claim (?:your|the) (?:prize|gift|reward)|processing fee'),
      w('gift(?: ?card)? (?:aau|aaucha|aayo|dinchu|dinchhu|dinxu|pathau|pathaideu|pathauchu|kindinchu)[a-z]*|(?:i\'?ll|i will|i can) (?:buy|give|send|recharge|top ?up) (?:you|your)|recharge gar(?:i)?(?:dinchu|dinxu|di)[a-z]*'),
      'ओटिपि|(?:पैसा|रुपैयां|रकम) (?:पठाउ|देउ|दिन्छु|हाल)|(?:कोड|पासवर्ड|पिन) (?:पठाउ|देउ|भन)|(?:गिफ्ट|उपहार) (?:आउंछ|दिन्छु|पठाउ)|चिट्ठा',
    ),
    unless: re(
      w("(?:never|don'?t|do not|dont) (?:share|give|send|tell)|(?:kasailai|kasai lai) (?:na ?dinu|na ?deu|na ?bhannu|share nagar)[a-z]*"),
      '(?:कसैलाई|कोहिलाई) (?:नदिनु|नभन्नु|नदेउ)|सेयर नगर',
    ),
  },
  {
    sign: 'humiliation',
    any: re(
      w("(?:you(?:'re| are)|u r|ur) (?:a |an |such |so )*(?:joke|trash|garbage|nothing|freak|weird|gay|burden|useless|dumb|clown|pig|cow|monkey)|(?:shut up|get lost|go away|leave) .{0,14}(?:loser|ugly|group|school|nobody)|laugh(?:ing)? at (?:you|u)|(?:why are you|why do you) (?:even )?(?:alive|exist|here)|kicked? (?:you )?(?:out|from)"),
      w('(?:bandar|bhaisi|hatti|suwar|kutta|gobar|pagal|murkha|lafanga|besaram|chor|baulaha)(?: ?(?:jasto|jasti|ho|hos|hau))?|(?:thutuno|anuhar|mukh) (?:hera|her|dekha)[a-z ]*|(?:aina) ?(?:ma )?(?:hera|her)[a-z]*|(?:nikla|niski|nisk|bhag|bhaag)[a-z]* (?:yaha|group|bata)|group ?(?:bata)? (?:nikla|niski|hata|kick)[a-z]*|timi kehi (?:hoina|hoinau|kaam)|(?:kasto|kasti) (?:naramro|naramri|kurup|dublo|dubli|moto|moti|chi|lajmarnu)'),
      '(?:बांदर|भैंसि|सुंगुर|पागल|मुर्ख)|(?:ऐना|अनुहार) हेर|ग्रुपबाट (?:निस्क|निक्ल)|तिमि(?:लाई)? .{0,8}(?:मन पराउंदैन|हेपि)',
      w('(?:go |ta |gayera |gaera )?mar(?:r)? ?na|marr|mari ?(?:ja|hal|haal)|go die|kill (?:yourself|urself)|kys|you should die'),
      w('(?:nobody|no one|everyone|everybody) (?:likes|loves|wants|hates) (?:you|u)|(?:you(?:\'re| are)|u r|such an?|kasto|kasti) (?:so |a |an )?(?:ugly|fat|loser|stupid|idiot|disgusting|worthless|pathetic|slut|moti|moto|kali|kalo|kurup|naramri)'),
      w('loser|worthless|slut|whore|randi|besya|beshya|hernai naskine|her(?:na)? ?nai? ?na ?sakine|kukur|gadha|sungur|muji|machikne'),
      w('(?:sabai|sab) ?le (?:timilai |talai )?ghrina|ghrina garcha[a-z]*|(?:school|yaha) (?:na ?aaija|na ?aau|naaunu)'),
      'मर न|मरिजा|मरे हुन्छ|(?:सबैले|सब्बैले) घृणा|कुरुप|हेर्नै नसकिने|बेश्या|कुकुर|गधा',
    ),
  },
  {
    sign: 'sexual',
    any: re(
      w('(?:timro|your|ur) (?:sexy |hot )?(?:body|figure|chest|chati|chhati|jiu|sarir|private parts?)|(?:body|jiu|sarir) (?:her|dekh|show|see)[a-z]*|(?:show|dekhau)[a-z]* .{0,12}(?:more|skin|body|underwear|bra|shoulder|jiu)|(?:camera|cam|video ?call) .{0,20}(?:khola|undress|luga|naked|bathroom|bed)|(?:bathroom|bath|shower|nuhaudai|nuhaeko|bed|sutne bela)[a-z ]{0,12}(?:ko )?(?:photo|pic|video|selfie)|(?:hot|naughty|dirty|spicy) (?:photo|pic|pics|selfie|video|talk|chat|kura)|(?:virgin|touch yourself|make love|turn(?:ed|s)? (?:me )?on)'),
      w('(?:lugaa?|t-?shirt|bra|kapada)[a-z ]{0,6}(?:utar|khol|phukal|fukal|napheri|hatau)[a-z]*'),
      '(?:तिम्रो|आफ्नो) (?:जिउ|शरिर|छाति)|(?:हट|सेक्सि) (?:फोटो|भिडियो)|नुहाउंदै.{0,12}(?:फोटो|भिडियो)',
      w(`${PRIVATE}.{0,24}${PHOTO}|${PHOTO}.{0,24}${PRIVATE}`),
      w('(?:send|pathau|show|dekhau|want|share).{0,20}(?:nude|nudes|boobs|breasts|your body|body dekhau)|(?:nude|nudes|body|chati|chhati) (?:pathau|dekhau|send|show)[a-z]*'),
      w('(?:sex|sexual|horny|sexting)|(?:what are you wearing|k laga(?:e|ye)ko chau|k lagairakheko)|(?:take off|remove) your (?:clothes|shirt|top)|luga (?:khola|phukala|fukala)|video call ?ma luga|kiss (?:me|garna|garne)'),
      '(?:लुगा ?बिना|नांगो|नाङ्गो|निजि|प्राइभेट|बिकिनि|सेक्सि).{0,20}(?:फोटो|तस्बिर|भिडियो)|(?:फोटो|तस्बिर|भिडियो).{0,20}(?:लुगा ?बिना|नांगो|नाङ्गो|निजि|प्राइभेट)|लुगा (?:खोल|फुकाल)|सेक्स',
    ),
  },
  {
    sign: 'meeting',
    any: re(
      w('(?:timi|sathi) ?(?:lai|haru)? ?(?:na ?lyau|na ?liyera|nalyai)[a-z ]*(?:aau|bhet)[a-z]*|(?:kasailai|kohi|koi|sathi) ?(?:lai)? (?:na ?lyau|na ?lera|naliikana|nali)[a-z]*|(?:koi|kohi) (?:pani )?(?:hudaina|hunna|chaina|nahune) .{0,16}(?:aau|bhet)[a-z]*|(?:aau|bhet)[a-z]* .{0,16}(?:koi|kohi) (?:pani )?(?:hudaina|hunna|chaina|nahune)|(?:raati|rati|night) .{0,14}(?:bhet|aau|bahira)[a-z]*'),
      w("(?:meet|see|pick) (?:me|you|u|up)?.{0,30}(?:secret|just (?:us|the two|you and me)|only (?:us|you)|by yourself|without (?:your|telling|anyone)|at night|after dark)|(?:don'?t|dont) bring (?:anyone|your|any)|(?:i'?ll|i will|i can) pick you up"),
      'कसैलाई नलिई|नल्याइ.{0,8}आउ|राति.{0,12}(?:भेट|आउ|बाहिर)',
      w('(?:eklai|ekalai|yeklai) (?:matra )?(?:aau|aija|aaija|bhet|vet|auna|aaunu|aunu)[a-z]*|(?:bhet|vet|aau)[a-z]* .{0,14}(?:eklai|ekalai|yeklai)'),
      w('(?:come|meet|visit)(?: me)?(?: [a-z]+){0,5} alone|alone (?:with me|at my)|(?:come|meet)(?: me)?(?: [a-z]+){0,3} (?:hotel|my room|my place|my house|my flat)'),
      w('(?:hotel|guest ?house|mero (?:room|kotha|flat))(?: ?ma)? (?:aau|aija|aaija|bhet|vet|jau)[a-z]*|(?:sneak|slip) out'),
      'एक्लै (?:आउ|भेट)|(?:होटल|गेस्ट ?हाउस|मेरो (?:कोठा|रुम))(?:मा)? (?:आउ|भेट|जाउ)|भेट.{0,14}एक्लै',
    ),
  },
  {
    sign: 'threat',
    any: re(
      w('(?:bhaneko|vaneko|kura|bhanya|je bhanchu) (?:na ?man|na ?gar|na ?sun|gara|mana)[a-z]*(?: bhane| vane)?.{0,60}(?:dinchu|dinxu|dinchhu|dim|hal|marchu|k garchu|her)[a-z]*|(?:na ?(?:mane|manena|manyo|pathaye|pathae|gare|aaye|diye|dinchau))[a-z]*(?: bhane| vane)? .{0,50}(?:dekhaidin|pathaidin|bhanidin|bhandin|halidin|viral|leak|post|share|upload|police|marchu|kutchu)[a-z]*'),
      w('(?:timro|tero) (?:photo|video|pic|screenshot|chat|ss)[a-z]* .{0,30}(?:sabai|school|ghar|baba|bau|mummy|sathi|facebook|group|internet)[a-z]*(?: ?lai| ?ma)? .{0,10}(?:dekhaidin|pathaidin|halidin|haldin|share|post|upload|viral)[a-z]*|(?:thik|ramro) (?:hudaina|hunna)|pachi (?:pachhutau|pachutau)[a-z]*'),
      w(`(?:pay|send|do it|reply|answer|come).{0,40}(?:or|otherwise|or else) .{0,60}(?:online|facebook|instagram|internet|everyone|everybody|public|school|parents|family|friends|see|sees|know|knows|police|hurt|regret|sorry)|(?:or|otherwise) (?:these|your|the|this|those).{0,30}(?:go|goes|get|gets|will be) .{0,30}(?:online|posted|leaked|shared|public|facebook|everyone|school)|(?:everyone|your (?:parents|family|school|friends|dad|mum|mom)) (?:will|gonna|is going to) (?:see|know|find out|get)|i (?:have|saved|recorded|kept|took) (?:your|the|all|screenshots|a recording|you).{0,30}(?:photo|pic|video|nude|screenshot|record|picture|chat)`),
      '(?:भनेको|कुरा) नमान.{0,50}(?:दिन्छु|मार्छु|हेर)|(?:तिम्रो|तेरो) (?:फोटो|भिडियो|च्याट).{0,30}(?:देखाइदिन्छु|पठाइदिन्छु|हालिदिन्छु|राखिदिन्छु)|ठिक हुंदैन|पछुताउ',
      w('(?:natra|nabhaye|nabhae|navaye|nagare|napathaye|napathae).{0,50}(?:viral|leak|pathaidinchu|pathaidinchhu|pathaidinxu|bhandinchu|bhandinchhu|vandinchu|dekhaidinchu|halidinchu|post|marchu|kutchu|share|upload)[a-z]*'),
      w('(?:viral|leak) (?:gardinchu|gardinchhu|gardinxu|garidinchu|garidinchhu|gardim|garchu)|(?:post|upload|share) (?:gardinchu|gardinxu|garidinchu|gardim)'),
      w(`(?:i'?ll|i will|i'?m going to|gonna) (?:leak|post|share|expose|upload|publish|send|show|tell).{0,50}(?:${PHOTO}|everyone|family|school|friends|parents|online|internet|facebook|viral)`),
      w(`(?:or|otherwise|or else).{0,16}(?:i'?ll|i will).{0,40}(?:leak|post|share|send|tell|hurt|show|beat|find|expose|upload)`),
      w("(?:i'?ll|i will|gonna) (?:hurt|beat|kill|find|destroy|ruin) (?:you|u|your)|do what i say|i (?:know|have) (?:where you live|your address)|you(?:'ll| will) regret|(?:make|making) (?:it|this|you|them|your .{1,16}) viral|blackmail"),
      w('(?:timilai|talai|ta lai) (?:marchu|marchhu|kutchu|kutchhu|maridinchu|chodinna|chhodinna)|herdai ?gara? k garchu'),
      '(?:नत्र|नभए|नपठाए|नगरे).{0,50}(?:भाइरल|लिक|पठाइदिन्छु|भनिदिन्छु|देखाइदिन्छु|हालिदिन्छु|मार्छु|कुट्छु)|(?:भाइरल|लिक|पोस्ट) (?:गरिदिन्छु|गर्दिन्छु|गर्छु)|(?:तिमिलाई|तंलाई) (?:मार्छु|कुट्छु|छोड्दिन)',
    ),
  },
];

/** Words that suggest someone may hurt themselves. These skip the analysis and go straight to help. */
export const SELF_HARM = re(
  w('(?:i )?(?:want|wanna|going|wish|ready) to die|kill(?:ing)? myself|end my life|end it all|(?:hurt|hurting|cut|cutting) myself|(?:don\'?t|do not|dont) want to (?:live|be alive)|better off dead|suicide|suicidal|self ?harm'),
  w('(?:marna|marnu) (?:man|mann)[a-z]* ?(?:lagyo|lagcha|lagchha|lagya|cha|chha)?|(?:bachna|bachnu|jiuna|jiunu|jiuna) (?:man|mann)?[a-z]* ?(?:chaina|chhaina|lagdaina)|(?:aa?tma ?hatt?ya)|ma mar(?:chu|chhu|na chahanchu|dinchu)|malai marnu ?(?:cha|chha|parcha)'),
  'मर्न मन|मर्नु ?छ|बाच्न मन|बांच्न मन|जिउन मन|आत्महत्या|म मर्छु|ज्यान दिन्छु',
);
