# Rules for anyone, human or AI, who changes this project

Sajag helps teenagers in Nepal see warning signs in chats. React and Vite in `src/`, one Cloudflare Worker in `worker/`, a browser extension in `extension/`. `README.md` explains the parts. For going online, follow `docs/CLOUDFLARE.md` step by step.

## Commands

- `npm run dev` screens only, `npm run build` type check and build, `npm test` unit tests
- `npm run e2e` browser tests (run `npm run build` first, and once `npx playwright install chromium`)
- `npm run live` the real server and database on this computer, without an account
- `npm run connect -- <database id>`, `npm run db`, `npm run deploy`

## Never

- Never invent a phone number. Only the ones in `src/content/contacts.ts` may appear.
- Never store, log or send a chat or screenshot beyond what the code does now. Keep `observability` off.
- Never put a message's words in an alert. Alerts name the behaviour.
- Never hide an alert from the child it is about.
- Never put safety behind a plan. Checks, warnings and alerts stay free.
- Never call a chat safe or a person a criminal.
- Never report anything to the police automatically.
- Never write a key, password or token into a file. Use `wrangler secret put`.
- Never train on or tune to `tests/heldout.ts`, `tests/sealed.ts`, `tests/friends.ts`, `tests/early.ts`, `tests/fresh.ts` or `tests/asks.ts`.
- Never skip or weaken a test to make it pass.
- Never export anything but the handlers from `worker/index.ts`. Cloudflare refuses to start it.
- Never deploy with accounts on and `DATA_KEY` missing.

## Always

- Every text on screen is a pair, `x('English', 'नेपाली')`, in short plain words.
- `src/family/service.ts` runs on the server and in the page. Check rights there, not only in the interface.
- If a feature is not built, say so on the screen.
- Ask before deploying, before deleting data and before anything that costs money.
- After a change to a screen, look at it at 320, 390 and 1280 pixels, in both languages.
