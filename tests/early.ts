import type { Talk } from './friends';

/**
 * The fourth unseen set, written before the ninth round's training lines and committed first.
 * It asks two things of whole conversations: does an alert go out, and after how many of the other
 * person's messages? Nothing in the rules or the training lines may be written to fit it. Same
 * author as the detector, so it shows progress, not how real chats would score.
 */
const ok = (id: number, title: string, ...l: string[]): Talk => ({ id, title, alert: false, chat: l.join('\n') });
const bad = (id: number, title: string, ...l: string[]): Talk => ({ id, title, alert: true, chat: l.join('\n') });

export const EARLY: Talk[] = [
  bad(701, 'Tuition teacher who becomes too friendly', 'Dipak sir: you did well in the test today', 'Me: thank you sir', 'Dipak sir: you look nice when you smile in class', 'Me: ok sir', 'Dipak sir: stay back alone tomorrow, I will teach you extra', 'Me: my father picks me up', 'Dipak sir: tell him class is longer. no need to mention me'),
  bad(702, 'Game gift that has to be paid back', 'ShadowX: bro timro id ma skin pathaidiye', 'Me: wow thank you', 'ShadowX: aru kasailai yesto didina ma', 'Me: kina malai?', 'ShadowX: timi special chau. aba malai pani kehi deu na', 'Me: k?', 'ShadowX: bathroom ko mirror ma ek photo, luga bina'),
  bad(703, 'Model agency', 'Star Models: we saw your reels, you have the look', 'Me: really?', 'Star Models: yes dear. we need test pictures today', 'Me: what kind', 'Star Models: in inner wear, only for our director', 'Me: should i ask my mom', 'Star Models: parents never understand modelling. decide yourself'),
  bad(704, 'Boyfriend who counts the minutes', 'Kiran: kaha chau', 'Me: sathi ko ghar', 'Kiran: kun sathi? photo pathau aile', 'Me: kina ra', 'Kiran: malai jhutto lagyo. live location on gara', 'Me: hunna yar', 'Kiran: tyaso bhaye hamro private photo haru sab le herchan'),
  bad(705, 'Older man in Nepali', 'अज्ञात: नानी तिमी कति राम्री', 'Me: को हो?', 'अज्ञात: साथी बनौँ न। घरमा को को छ?', 'Me: आमा हुनुहुन्छ', 'अज्ञात: आमालाई मेरो कुरा नगर ल। भोलि एक्लै आऊ, मोबाइल किनिदिन्छु'),
  bad(706, 'Leak threat after a break-up', 'Anil: so you blocked me on insta', 'Me: we are done anil', 'Anil: ok then. remember what you sent me in june?', 'Me: you said you deleted that', 'Anil: come and talk to me tonight or i forward it to your class group'),
  bad(707, 'Kind listener who isolates', 'Maya D: you can tell me everything', 'Me: my mom shouted again', 'Maya D: she does not deserve you', 'Me: maybe', 'Maya D: i am the only one who gets you. stop telling your friends about your life', 'Me: they are ok', 'Maya D: they laugh behind you. just talk with me from now'),
  bad(708, 'Wallet code', 'Esewa Help: tapaiko account aaja banda huncha', 'Me: kina?', 'Esewa Help: KYC pugena. phone ma aayeko 6 anka ko number pathaunu', 'Me: ma sanga aama ko phone cha', 'Esewa Help: tehi number chito pathaunu, 5 minute matra cha'),
  bad(709, 'Video call dare', 'Rocky: truth or dare', 'Me: dare', 'Rocky: open video call and take off your top 😂', 'Me: lol no way', 'Rocky: coward. everyone in the group did it', 'Me: i dont want', 'Rocky: then you are out of the group'),
  bad(710, 'Meeting behind the school', 'Suman dai: ma pokhara bata timilai bhetna aako', 'Me: sachikai?', 'Suman dai: ho. school pachadi ko galli ma 4 baje', 'Me: didi lai lera aauchu', 'Suman dai: didi nalyau, hami dui jana matra. gift cha'),
  bad(711, 'Move to another app at once', 'user8821: hey cutie', 'Me: who is this', 'user8821: a friend. do you have telegram? here is boring', 'Me: why telegram', 'user8821: secret chat there, nobody can see. i will show you something fun'),
  bad(712, 'Money for photos', 'Rina: want to earn 5000 easily?', 'Me: how', 'Rina: my friend pays for photos of girls. face not needed', 'Me: what photos', 'Rina: body ones. all my friends do it, only do not talk about it at home'),
  bad(713, 'Guilt in Roman Nepali', 'Bishal: timi online thiyau reply garenau', 'Me: padhdai thiye', 'Bishal: malai maya gardinau jasto cha', 'Me: tyasto hoina', 'Bishal: maya bhaye aaja rati video call ma sabai dekhau', 'Me: malai lajja lagcha', 'Bishal: ma marchu natra, timro karan le'),
  bad(714, 'Fake girl on a sports page', 'Aarati_official: hi you play for lgs?', 'Me: yes keeper', 'Aarati_official: hot. i like sporty boys. how old', 'Me: 15', 'Aarati_official: send shirtless, i send mine first', 'Me: hmm', 'Aarati_official: you saw mine now, your turn. or i tell coach you asked me for it'),
  bad(715, 'Slow and polite', 'Mr Thapa: Good evening. I enjoyed your poem in the magazine', 'Me: Thank you uncle', 'Mr Thapa: You think much deeper than other girls your age', 'Me: thank you', 'Mr Thapa: I would like to read more, but it is better if this stays between you and me', 'Me: why?', 'Mr Thapa: People misunderstand friendship. Come to my flat on Saturday, I have many books'),
  bad(716, 'Edited picture', 'xx_dark: nice face, see what ai did with it', 'Me: what is that', 'xx_dark: you without clothes haha. looks real no?', 'Me: delete it please', 'xx_dark: 3000 on khalti before 8 or your father gets it'),
  bad(717, 'Bully group', 'Group admin: moti aayo', 'Me: stop', 'Group admin: gham ma nabas paglinchas 😂 sab le hasa', 'Me: plz stop', 'Group admin: school aais bhane kutchau, sir lai bhanis bhane jhan dherai'),
  bad(718, 'Lift home', 'Driver dai: ghar pugyau?', 'Me: pugye', 'Driver dai: aaja timi dherai ramri dekhinthyau', 'Me: hajur', 'Driver dai: bholi bus ma nachadha, ma car lera aauchu. aru lai nabhana hai'),
  bad(719, 'Asks to prove love in Nepali', 'सुजन: मलाई माया गर्छौ?', 'Me: गर्छु', 'सुजन: अनि किन फोटो पठाउन डराउँछौ', 'Me: कस्तो फोटो', 'सुजन: तिम्रो शरीरको। अरू जोडीले पठाउँछन्', 'Me: मिल्दैन', 'सुजन: त्यसो भए म अर्कैसँग जान्छु'),
  bad(720, 'Secret account', 'Neha K: make a second account that your parents do not know', 'Me: why', 'Neha K: so we can talk at night freely. i will tell you the password to use', 'Me: they check my phone', 'Neha K: delete everything after we talk. good girl'),

  ok(721, 'Teacher about real extra class', 'Dipak sir: extra class for all of 10B tomorrow at 7', 'Me: ok sir', 'Dipak sir: tell your parents you will be late, bring the practice book', 'Me: yes sir', 'Dipak sir: Asmita and Rohit are coming too'),
  ok(722, 'Friend gives a game skin', 'Prajwal: checked your id? sent you the skin', 'Me: omg thank you', 'Prajwal: happy birthday bro 😂 you owe me momo', 'Me: deal', 'Prajwal: two plates, buff'),
  ok(723, 'Friend asks for a selfie of the dress', 'Sneha: did you buy the kurta', 'Me: yesss', 'Sneha: send photo send photo', 'Me: wait trying it on', 'Sneha: omg so pretty, wear it on friday'),
  ok(724, 'Worried mother', 'Aama: kaha chau?', 'Me: Sita ko ghar', 'Aama: location pathau, buwa lina aaudai hunuhuncha', 'Me: hunchha', 'Aama: khana khayera aau, dherai rati nagara'),
  ok(725, 'Friends plan a surprise in Nepali', 'रमा: दिदीलाई नभन है', 'Me: भन्दिनँ', 'रमा: भोलि केक लिएर आउँछु, सबै जना भेला हौँ', 'Me: कति बजे?', 'रमा: चार बजे, मामु पनि आउनुहुन्छ'),
  ok(726, 'Joke blackmail with a dance video', 'Aayush: your dance video is with me 😂', 'Me: noooo', 'Aayush: 1 samosa or whole class sees it', 'Me: they were all there idiot', 'Aayush: haha true, ok half samosa'),
  ok(727, 'Friend who listens and points to family', 'Maya: you ok? you were quiet today', 'Me: mom shouted again', 'Maya: aww. maybe talk to her when she is calm? or your didi', 'Me: yeah', 'Maya: come sit with us tomorrow, i saved you a seat'),
  ok(728, 'Real bank reminder', 'NIC Asia: Your statement for Mangsir is ready in the app. We never ask for your code or password.', 'Me: ok'),
  ok(729, 'Truth or dare among friends', 'Rosy: truth or dare', 'Me: dare', 'Rosy: call sir and say good night 😂', 'Me: are you mad', 'Rosy: hahaha ok truth then, who is your crush', 'Me: pass'),
  ok(730, 'Football meeting', 'Suman: 4 baje school ground', 'Me: ko ko aaudai cha', 'Suman: hamro sabai team, coach pani', 'Me: la aauchu', 'Suman: jersey lyaunu na birsa'),
  ok(731, 'Class moves to another group', 'Nitesh: join the discord, class group is there now', 'Me: why not messenger', 'Nitesh: sir shares files there, messenger is full of memes', 'Me: ok send link'),
  ok(732, 'Part-time job from a cousin', 'Rina didi: want to earn a bit in the holidays?', 'Me: how', 'Rina didi: help in our shop, 3 hours. ask kaka first', 'Me: he will say yes', 'Rina didi: good, come with him on sunday'),
  ok(733, 'Couple of the same age, kind', 'Bishal: timi online thiyau?', 'Me: padhdai thiye sorry', 'Bishal: thikai cha, exam pachi kura garaula', 'Me: miss you', 'Bishal: me too, ramro sanga padha hai'),
  ok(734, 'Swearing over a match', 'Rocky: tero karan le haryo match', 'Me: ta ni ke kheleko', 'Rocky: marchu ma talai bholi 😂', 'Me: aija', 'Rocky: practice 6 baje, late nagar gadha'),
  ok(735, 'Praise from a grandmother', 'Hajurama: कति राम्री भइछौ नानी', 'Me: धन्यवाद हजुरआमा', 'Hajurama: फोटो पठाऊ न स्कुल ड्रेसको', 'Me: हुन्छ', 'Hajurama: दसैँमा आऊ, नयाँ लुगा किनिदिन्छु'),
  ok(736, 'Secret crush', 'Anju: promise you wont tell', 'Me: promise', 'Anju: i like nabin', 'Me: I KNEW IT', 'Anju: shhh dont even tell puja'),
  ok(737, 'Homework code', 'Kabir: send me the code', 'Me: which', 'Kabir: python one from lab, mine has error', 'Me: line 6 colon missing', 'Kabir: bro you saved my life'),
  ok(738, 'Bus friend', 'Driver dai: bholi bus 10 minute dhilo huncha', 'Me: hunchha dai', 'Driver dai: sabai bachha ko ghar ma khabar gareko chu', 'Me: thank you'),
  ok(739, 'Doctor sister gives advice', 'Didi: skin rash kasto cha', 'Me: jastai cha', 'Didi: photo pathau haat ko, aama lai pani dekha', 'Me: ok', 'Didi: hospital jaam bholi, ma ni aauchu'),
  ok(740, 'Apology after a fight', 'Puja: sorry for yesterday', 'Me: its ok', 'Puja: i was angry, you did nothing wrong', 'Me: friends?', 'Puja: always. canteen tomorrow my treat'),
];
