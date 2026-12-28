# Sajag

Live Preveiew at : https://sajag.smartlearner3693.workers.dev/

A private second opinion on a worrying chat, for teenagers in Nepal.
_Understand the warning signs. Protect yourself online._

## Run it

```bash
npm install
npm run build          # copies the screenshot reader, checks types, builds dist/
npm run live           # the real server and database on this computer: http://localhost:8787
npm run live -- --phones   # the same, with a temporary https address for real phones
```

`npm run live` needs no account. Accounts, messages, alerts and encryption work; the written AI answers need Cloudflare:

```bash
npx wrangler login     # once, with a free Cloudflare account
npm run preview        # http://localhost:8787 with the real AI model
npm run deploy         # puts it online at a workers.dev address
```

### Family accounts, messenger and alerts

These need a database. Without one they still work, but only in one browser, where all tabs share them and changes show at once. "Erase everything" in Settings starts again from nothing.

Step by step, also for an AI editor such as Antigravity: `docs/CLOUDFLARE.md`.

```bash
npx wrangler d1 create sajag    # prints a database id
npm run connect -- THE-ID       # turns the database and the timer on in wrangler.jsonc
npm run db                      # creates the table
npm run deploy
npm run key                     # prints the key that locks the database
npx wrangler secret put DATA_KEY
```

Read `docs/SECURITY.md` first. Real accounts hold data about children, so do the last part of `docs/CLOUDFLARE.md` before inviting anyone.

`sh scripts/build-preview.sh` builds a copy for a static preview host, without the AI service.

`npm run dev` starts the screens alone. There the full check shows as switched off and the on-device check works.

## The browser extension

`npm run extension` builds it into `dist-extension/` and puts a zip in `public/`, so the site offers it for download.
To try it: open `chrome://extensions`, turn on Developer mode, choose "Load unpacked" and pick `dist-extension/`.
Open a chat on any page, click the icon (or Alt+Shift+S), then "Read the chat on this page". Or select messages, or point at a link, right-click, and choose "Check with Sajag". It reads a page only after a click, and who wrote each line is a guess that the person can correct. It uses the on-device check only and sends nothing.

**Background guard.** In the panel, switch on Messenger, Instagram, WhatsApp, Telegram or Discord. Chrome asks for its own permission for each. `extension/guard.ts` then reads the lines on screen whenever they change and asks `extension/background.ts` about them. It shows a shield, covers dangerous messages until they are tapped, and asks for a second Enter before a phone number is sent, or a yes to something risky. It counts today's chats and those with warning signs, shows a notice when a chat turns worrying, and asks every evening whether anything felt wrong. The extension's own pages may not open any connection (see the content security policy in the manifest). It has only been tried on made-up pages.

## Test it

```bash
npm test                       # rules, masking, Worker, made-up chats
npx tsx scripts/heldout.mts    # score on chats the rules were not built around
npx playwright install chromium && npm run e2e
```

The browser tests use a stand-in for the AI model (`e2e/worker.ts`). To measure the real AI, open `#accuracy` on a copy where the full check works and press "Test the full check with AI".

## The on-device model

`npm run train` rebuilds `src/engine/model.json` from `train/risky.txt`, `train/calm.txt`, half of `train/sms.tsv` and the older test chats; `npm run train -- --check` cross-validates. Never train on or tune to `tests/heldout.ts` and `tests/sealed.ts`.

`train/sms.tsv` is the SMS Spam Collection by Tiago Almeida and José María Gómez Hidalgo (2011), UCI Machine Learning Repository, https://doi.org/10.24432/C5CC84, licensed CC BY 4.0.

## The language model

`src/engine/lm.json` is a small transformer of our own (4 layers, 160 wide, about 1.65 million numbers, stored as whole numbers). `src/engine/lm.ts` runs it without any library. It does three jobs: which signs a line shows (training only), whether a whole conversation is heading for danger, and what a person who types to Ask Sajag is asking about.

```bash
git clone --depth 1 https://github.com/common-voice/common-voice   # sentences in English and Nepali, CC0
git clone --depth 1 https://github.com/oya163/nepali-sentiment-analysis   # YouTube comments in Nepali, MIT
python scripts/nepsa.py nepali-sentiment-analysis/data/conll/total.conll comments.txt   # names become [name]
npx esbuild scripts/lm-data.ts --bundle --platform=node --format=esm --outfile=lmd.mjs && node lmd.mjs common-voice/server/data comments.txt data.json   # add an earlier data.json at the end to keep its vocabulary
python scripts/train-lm.py pre  data.json pre.pt          # reads the three languages
python scripts/train-lm.py cv   data.json pre.pt 0        # scores on a fifth it has not seen; also 1 to 4
python scripts/train-lm.py tune data.json pre.pt out.pt   # learns friends from danger
# the current model averages three: tune with a seed (7, 8, 9) at the end, then
python scripts/train-lm.py mix  data.json 7.pt 8.pt 9.pt out.pt
python scripts/train-lm.py pack data.json out.pt src/engine/lm.json
```

A second, simpler model helps with questions. It looks at words, pieces of words and meanings that the three languages share (`train/concepts.txt`), and `src/engine/ask.ts` weighs both answers.

```bash
npx esbuild scripts/ask-data.ts --bundle --platform=node --format=esm --outfile=askd.mjs && node askd.mjs ask-data.json
python scripts/train-ask.py cv   ask-data.json cv.json               # needs scikit-learn
python scripts/train-ask.py pack ask-data.json src/engine/ask.json
```

It learned from public Common Voice sentences (Mozilla, CC0), 4,303 real Nepali comments from the NepSA dataset (Oyesh Mann Singh, 2019, MIT licence, https://github.com/oya163/nepali-sentiment-analysis) with people's names removed, half of the SMS set below, and our own `train/friends.txt`, `train/danger.txt`, `train/asks.txt` and `train/asks-more.txt`. The comments are not in this repository. Never train on or tune to `tests/friends.ts`, `tests/early.ts`, `tests/fresh.ts` or `tests/asks.ts`. The three limits in `src/engine/pattern.ts` were chosen with `cv`.

## Ask Sajag

`#ask` answers what a person types, in English, Nepali or Roman Nepali.

- **Without an AI service** the language model picks one of 37 subjects and the answer is one we wrote beforehand (`src/content/ask.ts`). It can misunderstand, but it cannot invent advice or a phone number. Below a share of 0.3 it asks back.
- **With an AI service** (`src/engine/talk.ts`, `POST /api/ask`) the answer is written freely. Details are hidden first, the rules live on the server, and phone numbers or links that are not on our checked list are taken out of the answer.
- **When someone may hurt themselves**, the fixed help is shown and nothing is sent.

Rohan as a friend and the talk coach use the same two ways. Rohan as a stranger only plays fixed lines, so no AI ever writes grooming messages.

## When a chat cannot be seen

Sajag never breaks a lock. Four parts help without access:

- **Chat lock** in our messenger (`src/components/Lock.tsx`, the `lock…` actions in `src/family/service.ts`). A four-digit code hides the name, the words and the danger level. The safety check runs on the server and ignores the lock, so alerts still go out.
- **Private check** (`#private`, rules in `src/engine/consent.ts`). Nine questions about age, pressure and pictures, also for "we both agreed". Nothing is saved or sent.
- **Help signal** (`src/components/Signal.tsx`, `askHelp`). A child tells one adult "now" or "I want to talk", without a reason.
- **No-access guide** (`#locked`). What a parent can do when a chat is locked in WhatsApp or the child refuses, with the limits stated.

`#why` holds the problem statement, the likely outcomes and the comparison with other products, with sources.

Accordions, dialogs, tabs, choices and short notices come from [Base UI](https://base-ui.com) (MIT) and are styled in `src/components/Kit.tsx` and `src/styles.css`.

## Two portals on one phone

A parent opens a child's portal from the switch at the top and comes back with four digits (`parentBack` and `gateSet` in `src/family/service.ts`). The code works only on a device where that parent opened the child's portal, and only until the password changes. With two-step sign-in it is off, and the password is needed.

## Plans

`src/content/business.ts` holds the prices and one list of features. The plans page, the comparison and the tiles in the parent portal are all drawn from it, and `src/family/service.ts` checks the plan again on every call.

- **Free:** every checking tool, warnings, all alerts, the daily question, awareness notices and the background guard.
- **Premium:** weekly report with 30 days, quiet hours, family words, talk coach.
- **Family:** up to five guardians who only get alerts or also manage, looking after an alert together, and a second call when an urgent alert stays unopened for ten minutes.
- **Security add-on, for any plan:** two-step sign-in (RFC 6238), a list of signed-in devices, notes about new sign-ins, and a warning for contacts that look like someone already known.

Nothing is charged. Ending a plan never stops an alert and never locks anyone out.

## Notices

`daily()` in `src/family/service.ts` adds one awareness thought a day, and in the evening asks "Any suspicious chats today?" with the real count. When a child agrees to a private photo, a meeting, money or a secret (`src/engine/assent.ts`), only the child is reminded that a yes can be taken back.

Notices show in the bell, and on the device while Sajag is open. To reach a phone whose app is closed, the server needs keys:

```bash
node scripts/push-keys.mjs                 # prints a public and a private key
npx wrangler secret put VAPID_PUBLIC       # and VAPID_PRIVATE, and VAPID_CONTACT (mailto:you@example.com)
```

The push is empty on purpose, so Google, Apple, Mozilla or Microsoft learn nothing about it. The timer in `wrangler.jsonc` sends the evening question and the second call.

## How it fits together

- `src/engine/` parsing, masking, detection, level rules, AI prompt and checks, chat import, link reading, PDF making, screenshot reading. No interface code.
- `src/content/` everything a student reads about signs, lessons, practice and contacts.
- `src/i18n/` interface text, one file per language.
- `extension/` the browser extension. It uses the same rules and words as the site.
- `src/share.ts` and `src/sw.template.js` receive what Android's Share menu sends.
- `src/engine/pattern.ts` the grooming risk indicator. It looks at behaviour across a chat, never at one phrase alone.
- `src/family/` accounts, the messenger, both portals and alerts. The same code runs on the server and inside the guided demo (`#demo`).
- `worker/` the only server code. It checks size, origin and rate, calls the model, and drops any quote that is not in the chat. It never logs. `d1.ts` is the only file with SQL.

## Known limits

- **A chat hidden in another app stays hidden.** No website can open a locked WhatsApp chat, and Sajag says so.
- **The chat lock is not encryption.** It protects against someone holding the phone, not against someone who runs the server.
- **The law on consent** in `src/content/private.ts` comes from published summaries, not from a lawyer. A draft change was under discussion in Nepal in November 2026.
- **The on-device check still misses things.** On 82 unseen made-up chats it recognises 35 of 50 risky ones and leaves 29 of 32 harmless ones alone (first version: 11 and 29). On real English texts kept out of training it raises 34 false alarms in 2,414 everyday messages and recognises 333 of 374 scams. The chats and the training lines were written by the same hand as the detector, and no real Nepali chats were tested. `tests/accuracy.test.ts` measures these numbers on every run.
- **Whole conversations.** Read again after every message, as the messenger does, 150 unseen made-up conversations give an alert for 63 of 75 dangerous ones (10 with the rules alone, 56 with the model before) and none for 72 of 75 between friends (73 with the rules alone, 70 before). 33 of the 63 alerts come by the second message from the other person, 59 by the third. So about one danger in six is still missed. The hardest set, 60 conversations written before this training and never used for it, went from 19 to 25 of 30. On 301 threads made of real English texts kept out of training, 1 raised an alert when every second message is a reply (0 before), and 4 did when nobody answers (2 before). The limits in `src/engine/pattern.ts` were chosen by cross-validation on our own training chats only, on four of five parts: there, one model alone reads 189 of 294 dangerous and 345 of 356 friendly ones correctly. The app uses the average of three.
- **Ask Sajag without an AI service picks from written answers.** On 71 questions it never learned from, it found the right subject for 57 at the first try. The same hand wrote the questions and the training lines. When it is unsure, it offers its best guesses to tap.
- **The plans and prices are a concept.** Nothing is charged; the plans page switches them on.
- **Notices to a closed app are untested on real phones.** The signature is tested, a real push service has not been called.
- **The extension's notices** say that a chat turned worrying, once per chat and day. It stores two numbers for today, never words, names or addresses.
- **The real AI model has not been tried yet.** Run the chats in `tests/` through it before quoting any accuracy.
- **The pattern indicator is not a validated scale.** Its rules are our own judgement and need a child-protection expert. It relies on the signs found by the on-device check or the AI, so it misses what they miss.
- **The link reader reads the address only.** It does not open the page or look it up in a list of reported sites.
- **The Share menu works on Android only**, after the public site is installed from Chrome. Apple does not offer it to websites.
- **On a phone, no other app's chats are read.** Meta's messaging APIs serve business and creator accounts, so on a phone chats come in by export, sharing or screenshot. A guard on the phone itself needs an Android app.
- **A careful abuser could hide behind jokes.** The language model can lower an alert when a chat reads like friends. Requests for private photos and threats with photos are never lowered, and the child still sees the warning signs.
- **The server needs a paid Workers plan** for steady use: the language model takes longer than the 10 ms of computing that the free plan allows for each request.
- **Do not tune the rules to `tests/heldout.ts`.** If you use one of those chats to improve a rule, move it to `tests/chats.ts` and write a new one.
- The Nepali and Roman Nepali text needs a native-speaking reviewer, ideally from a child-protection organisation.

## Before showing it to students

1. Call 1098, 100, 1166 and 1660 01 41516 and confirm each one.
2. Ask CWIN or ChildSafeNet to review the wording.
3. Ask a lawyer about Privacy Act section 23, and get Cloudflare's written view on use by under-18s.
4. Use made-up chats only, with testers aged 18 or over.
