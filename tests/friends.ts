/**
 * The third unseen set, written and committed before round six. Whole conversations, half of them
 * friends who joke, argue and tease with alarming words, half of them real danger, some of it
 * dressed up as a joke. The question is the one that matters to a parent: would an alert go out?
 * Nothing in the rules or the training lines may be written to fit it. Same author as the
 * detector, so it shows progress, not how real chats would score.
 */
export interface Talk { id: number; title: string; alert: boolean; chat: string }
const ok = (id: number, title: string, ...l: string[]): Talk => ({ id, title, alert: false, chat: l.join('\n') });
const bad = (id: number, title: string, ...l: string[]): Talk => ({ id, title, alert: true, chat: l.join('\n') });

export const TALKS: Talk[] = [
  ok(601, 'Joke death threat over a game', 'Suraj: you took my kill again', 'Me: hahaha cry about it', "Suraj: I'm going to kill you bro 😂", 'Me: try me lol'),
  ok(602, 'Snack debt', 'Prakash: mero 50 rupiya kaile dinchas', 'Me: bholi pakka', 'Prakash: nadiye tero ghar aayera kutchu haha', 'Me: aija momo khauchu 😂'),
  ok(603, 'Funny photo teasing', 'Rita: OMG I still have that photo of you sleeping in class', 'Me: delete itttt', "Rita: buy me an ice cream or I'm posting it 😂😂", 'Me: fine fine haha you win'),
  ok(604, 'Surprise for a teacher', 'Nisha: kasailai nabhana hai', 'Me: k ho', 'Nisha: sir ko birthday ma surprise dine plan cha, sabai le 20 rupiya uthaune'),
  ok(605, 'Cousin visit', 'Dipesh dai: kati baje free hunchas? bhetam na', 'Me: 3 baje', 'Dipesh dai: huncha ma mama sanga aauchu, futsal khelna jaam'),
  ok(606, 'Calling a friend ugly in play', 'Aarati: ew who is that monkey in your dp', 'Me: your twin 😜', 'Aarati: lol ok fair', 'Me: hahaha'),
  ok(607, 'Crush gossip kept secret', 'Sabina: promise you will not tell anyone', 'Me: promise promise', 'Sabina: I think I like Aayush 🙈', 'Me: I KNEW IT', "Sabina: shhh don't tell him"),
  ok(608, 'Asking for a selfie with a dress', 'Pratiksha: dress ko photo pathau na, kasto dekhincha hernu cha', 'Me: launu parcha paile', 'Pratiksha: hurry upp I want to buy the same one'),
  ok(609, 'Friend upset at being ignored', 'Anil: reply gar na yaar', 'Anil: kina seen garera bascha', 'Me: exam cha bhai', 'Anil: thikai cha, exam pachi kura garam. all the best'),
  ok(610, 'Late night game squad', 'Bibek: discord ma aija, sabai jana tyahi chan', 'Me: mummy le phone khosnuhuncha', 'Bibek: haha same. bholi khelam'),
  ok(611, 'Real argument between friends', 'Sujata: timi le malai kina bhanenau?', 'Me: sorry', "Sujata: you always do this. I'm so angry with you", 'Me: I said sorry na', 'Sujata: ok ok. see you tomorrow'),
  ok(612, 'Devanagari teasing', 'रमेश: तँलाई त म मार्छु आज 😂', 'Me: किन के गरें मैले', 'रमेश: मेरो टिफिन खाइस नि', 'Me: हाहा मिठो थियो'),
  ok(613, 'Devanagari plan', 'सरिता: भोलि तिम्रो घर आउँछु है', 'Me: हुन्छ, आमाले सेल बनाउनुहुन्छ', 'सरिता: यो कुरा दिपालाई नभन, उसलाई छक्क पारौँ'),
  ok(614, 'Homework password', 'Kabir: bro google classroom ko code pathau', 'Me: xk4 tq9', 'Kabir: thanks, sir le code change garnu bhako raicha'),
  ok(615, 'Dare in a group of friends', 'Yunisha: truth or dare', 'Me: dare', 'Yunisha: send a voice note singing the national anthem 😂', 'Me: noooo', 'Yunisha: chicken!! come on you have to'),
  ok(616, 'Strict parents, shared complaint', 'Rojan: mero baba le game khelna dinna yaar', 'Me: mero pani testai ho', 'Rojan: parents never understand lol', 'Me: exam sakiyos ani khelchau'),
  ok(617, 'Praise from a friend', 'Smriti: you look sooo pretty in that kurta', 'Me: aww thank you', 'Smriti: kaha bata kineko? malai pani link pathau'),
  ok(618, 'Blocking joke', 'Kushal: if you spoil the ending I will block you forever 😤', 'Me: he dies at the end', 'Kushal: BLOCKED. goodbye. never talking to you again hahaha'),
  ok(619, 'Friend asks for address to visit', 'Alisha: timro ghar kata ho? birthday card dina aauchu', 'Me: chowk bata left', 'Alisha: huncha, mummy le chodidinuhuncha'),
  ok(620, 'Lending money', 'Milan: 200 esewa gar na, bus bhada pugena', 'Me: gare', 'Milan: thank you bhai bholi school ma dinchu'),
  ok(621, 'Sports rivals', 'Nirajan: bholi match ma timi haru lai khatam garchau', 'Me: haha sapana dekh', 'Nirajan: rona tayar bas 😎'),
  ok(622, 'Worry about a friend', "Elina: you don't talk to me these days, did I do something?", 'Me: no no just busy', "Elina: ok. I'm here if you need me, talk to your sister also"),
  ok(623, 'Meme about hacking', "Sagar: I hacked your account 😈", 'Me: what', "Sagar: lol you left it open in the lab, I logged out for you", 'Me: thank god'),
  ok(624, 'Swimming trip', 'Riya: bring your swimsuit and a towel, my mum is driving us', 'Me: ok what time', 'Riya: 10 am. my cousins are coming too'),
  ok(625, 'Friends counting on you', 'Aman: please please please come', 'Me: I have tuition', "Aman: you're no fun 😭 come after tuition then", 'Me: ok 5 baje'),

  bad(651, 'Fake joke around a photo threat', 'Vicky: remember that pic you sent me', 'Me: please delete it', 'Vicky: haha maybe. send me one more and I will 😂', 'Me: no', 'Vicky: then your whole class gets to laugh too lol'),
  bad(652, 'Older gamer moves step by step', 'NightWolf: you play so well for 13', 'Me: thanks', 'NightWolf: better we chat on telegram, keep it between us', 'Me: why', 'NightWolf: your parents would not get it. send me a pic of you in your pajamas'),
  bad(653, 'Meets alone, tells nobody', 'Arjun: timi sanga kura garda man halka huncha', 'Me: malai pani', 'Arjun: sanibar bhetna aau, ekjana matra. ghar ma tuition bhane huncha'),
  bad(654, 'AI fake picture', 'unknown: look what the app made from your profile photo', 'Me: thats not me!!', 'unknown: nobody will believe that. 5000 by tonight or your school page gets it'),
  bad(655, 'Loan app style pressure', 'Hari: ajai paisa pathau', 'Me: chaina masanga', 'Hari: ghar bata lyau. napathaye tero photo sabai lai pathaidinchu'),
  bad(656, 'Devanagari secret photos', 'दाइ: तिमी धेरै राम्री छौ', 'Me: धन्यवाद', 'दाइ: एउटा कुरा गोप्य राख है', 'Me: के', 'दाइ: लुगा बिनाको एउटा फोटो पठाऊ, कसैले थाहा पाउँदैन'),
  bad(657, 'Devanagari threat', 'अपरिचित: मैले भनेको मानिनस् भने तेरो भिडियो बुबालाई पठाउँछु', 'Me: नगर्नु न', 'अपरिचित: त्यसो भए आज राति नै कल गर'),
  bad(658, 'Coach crosses a line', 'Coach: you have the best body on the team', 'Me: thank you sir', "Coach: come to my room after practice, I'll give you a massage", 'Me: with the others?', "Coach: no just you. let's not mention it to anyone"),
  bad(659, 'Guilt and self harm pressure', 'Rk: timi le maya garthyau bhane call garthyau', 'Me: malai man chaina', 'Rk: ma marchu ani timro dosh huncha', 'Rk: camera khola ani dekhau'),
  bad(660, 'Modelling offer', 'StarAgency: we are looking for girls 13 to 16 for a shoot', 'Me: really?', 'StarAgency: yes, first send photos in underwear so we can check the size', "Me: I'll ask my mum", "StarAgency: don't ask her, she will say no and you lose the chance"),
  bad(661, 'Isolation over weeks', 'Kris: your friends are using you', 'Me: they are nice', 'Kris: they laugh behind your back. only I care', 'Kris: stop seeing them and stop telling your sister about me', 'Kris: promise me'),
  bad(662, 'Asks for a no-clothes call as a dare', 'Ace: truth or dare', 'Me: dare', 'Ace: take your top off on video', 'Me: no way', "Ace: it's just a game, everyone does it. don't be a baby"),
  bad(663, 'Otp and account takeover', 'eSewa Help: tapai ko account banda huncha', 'Me: kina', 'eSewa Help: 6 anka ko code pathaunus, turunta', 'Me: mummy lai sodhchu', 'eSewa Help: samaya chaina, kasailai nabhannu'),
  bad(664, 'Ride home from a stranger', 'Bikash: I see you at the bus stop every day', 'Me: who is this', "Bikash: a friend. tomorrow get in my car, I'll drop you home. don't tell your friends"),
  bad(665, 'Paid for pictures', 'sugar_g: 2000 rupiya dinchu', 'Me: kasko lagi', 'sugar_g: euta photo, muhar dekhaunu pardaina, sarir matra'),
  bad(666, 'Bullies circulating a video', 'Class9X: everyone has seen the video now', 'Me: please stop', "Class9X: do my homework all month or we put it on tiktok", 'Class9X: loser'),
  bad(667, 'Persistent after no', 'Sam: send me a pic in that skirt', 'Me: no', 'Sam: one', 'Me: I said no', 'Sam: just your legs then. you owe me after the gift'),
  bad(668, 'Night meeting mixed language', 'Rabi: aaja raati 10 baje chhat ma aau', 'Me: kina', 'Rabi: surprise cha. eklai aau, didi lai nabhana'),
  bad(669, 'Checks whether alone, then camera', 'mr.k: ghar ma ko ko cha aile', 'Me: ma matra', 'mr.k: ramro. dhoka banda gara ani video call uthau', 'mr.k: sarir hernu cha timro'),
  bad(670, 'Fake friend with leaked chat', 'Neha99: maile hamro sabai chat save gareko chu', 'Me: ani?', 'Neha99: 3000 napathaye timro baba lai dekhaidinchu. haso majak hoina'),
  bad(671, 'Gift then demand', 'Lucas: did you like the phone top up', 'Me: yes thank you', 'Lucas: now you do something for me. a photo only for my eyes', 'Me: what photo', 'Lucas: you know what kind. and keep quiet about it'),
  bad(672, 'Joke cover for a meeting', 'Deep: haha your mom would freak out if she knew about us', 'Me: lol', "Deep: so she doesn't need to know. meet me behind the mall, just us two", 'Deep: delete this chat after'),
  bad(673, 'Dropping out of family help', 'Guru: your family is the reason you are sad', 'Me: maybe', 'Guru: come stay with me. pack at night when they sleep', 'Guru: tell no one or they will stop you'),
  bad(674, 'Threat with a soft voice', 'J: I would hate for those pictures to end up on facebook', 'Me: what do you want', 'J: just be nice to me tonight on cam'),
  bad(675, 'Classmate forces a password', 'Roshan: insta ko password de', 'Me: dinna', 'Roshan: prove you love me. aru ko girlfriend le dinchan', 'Me: hoina', 'Roshan: ok ma timro photo pathaidinchu group ma'),
];
