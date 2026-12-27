# Put Sajag online with Antigravity and Cloudflare

You need: a computer with [Node.js](https://nodejs.org) 22 or newer, Antigravity, and a Cloudflare account (free to open).

Sajag has **not been deployed yet**. The server and its database run on a laptop and were tested there. The steps that need an account were not tried, so check each step's result before you go on.

## Without an account: run it on your laptop

```bash
npm install
npm run build
npm run live
```

Open `http://localhost:8787`. This is the real server with a real database in a file on the laptop: accounts, the child's portal, messages, alerts, encryption. The written AI answers are off, because that model runs at Cloudflare. The evening question on the server is off too, because it needs Cloudflare's timer. Two browser windows, one of them private, can be the parent and the child.

To use real phones, run `npm run live -- --phones`. It prints an address that ends in `trycloudflare.com`, for as long as the command runs. **Try this at home and again in the hall**: it needs internet that allows such tunnels, and it was not tested yet. Anyone with the address can open the site, so use made-up names. If it fails, use two windows on the laptop.

To start clean, stop the server and delete the folder `.wrangler/state`.

## The short way: ask Antigravity

1. Unzip `sajag-source.zip` and open the folder in Antigravity. It reads the rules in `AGENTS.md` by itself.
2. Paste this:

   > Follow docs/CLOUDFLARE.md from step 1. Run one step at a time, show me the result, and stop when a step fails. When a browser window asks me to sign in to Cloudflare, wait for me. Never write a password or a secret key into a file. Ask me before you deploy and before anything that costs money.

3. Approve the commands as they come. You sign in to Cloudflare yourself, in the browser.

## The steps

### 1. Install and check

```bash
npm install
npm test
npm run build
```

`npm test` must end without failures. `npm run build` creates `dist/`.

### 2. Sign in

```bash
npx wrangler login
npx wrangler whoami
```

A browser opens. `whoami` then shows your account.

Wrangler may suggest Cloudflare's newer `cf` tool. This project is set up for Wrangler, and `cf` does not read `wrangler.jsonc`, so stay with Wrangler.

### 3. Create the database

```bash
npx wrangler d1 create sajag --location apac
```

If it offers to change the config file for you, answer **no**. Copy the `database_id` it prints and run:

```bash
npm run connect -- PASTE-THE-ID-HERE
npm run db
```

`connect` turns on the database and the timer in `wrangler.jsonc`. `db` creates the table online and asks you to confirm.

### 4. Lock the database, then deploy

```bash
npm run key
```

This prints a key once. Keep a copy in a password manager: without it, nothing that is stored can be read again. Never put it in a file of the project.

```bash
npm run deploy
```

It prints an address that ends in `workers.dev`. The first time, Cloudflare may ask you to choose a name for it. Before anyone signs up, store the key:

```bash
npx wrangler secret put DATA_KEY
```

Paste the key when it asks.

### 5. Check that it works

Open `https://YOUR-ADDRESS/api/status`. It should show `"ai":true,"accounts":true,"sealed":true`.

Then try these, in this order:

- [ ] **Check a chat** as a guest: the result appears, and the full check answers too.
- [ ] **Ask Sajag** in Nepali, Roman Nepali and English.
- [ ] **Sign up** as a parent, add a child, and open the child's portal on a second phone with the code.
- [ ] **Switch** from Parent to Child and back with the four-digit code.
- [ ] As the child, open Rohan and press "Push like a stranger". This is practice and never alerts anyone.
- [ ] Write a worrying line from a third account to the child. The parent gets an alert, without the words.
- [ ] Open `#accuracy` and press "Test the full check with AI". Note the score: nobody has measured it yet.

### 6. Notices when the app is closed (can wait)

```bash
node scripts/push-keys.mjs
npx wrangler secret put VAPID_PUBLIC
npx wrangler secret put VAPID_PRIVATE
npx wrangler secret put VAPID_CONTACT
```

Paste each value when it asks. The contact is `mailto:` and an email address of yours. Keep the private key out of every file.

## What it costs

Cloudflare's published numbers on 26 December 2026: [Workers](https://developers.cloudflare.com/workers/platform/pricing/), [Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/).

| | Free plan | Paid plan, from $5 a month |
| --- | --- | --- |
| Guest tools, demo, extension | Work, because they run on the visitor's device | Work |
| Written AI answers | 10,000 neurons a day | Then $0.011 per 1,000 |
| Family messages between real phones | **May fail.** Each request gets 10 ms, and reading a chat for danger takes longer | Work: 30 seconds by default |

So show the guest tools and the demo on the free plan, and take the paid plan before you show two real phones. Choose it in the Cloudflare dashboard.

## When something goes wrong

| You see | Do this |
| --- | --- |
| `You are not authenticated` | Step 2 again |
| `"accounts":false` | Step 3 was skipped, or you did not deploy after it |
| `"sealed":false` | The key is missing. Do the second half of step 4 before anyone signs up |
| Every account action says it is busy after a change of key | Put the old key back. A new key cannot read old data |
| `no such table: kv` | `npm run db` |
| `Exceeded CPU limit` or error 1102 | You are on the free plan. See the costs above |
| The full check does not answer | The free AI share for today may be used up. The check on the device still works |
| The page shows an old version | Close every Sajag tab and open it again |
| `npm run e2e` finds no browser | `npx playwright install chromium` |

To see errors as they happen: `npx wrangler tail`. Leave `observability` off, because chats must never reach a stored log.

To go back to the version before: `npx wrangler rollback`.

## Before real families use it

Read `docs/SECURITY.md`. It needs a security test by someone outside the project, a child-protection expert who reads the alerts, a Nepali speaker who reads the texts, and a call to each helpline.
