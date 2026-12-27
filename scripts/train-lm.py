"""Trains Sajag's small language model.

  python scripts/train-lm.py pre  data.json pre.pt          learns the three languages, by guessing the next word piece
  python scripts/train-lm.py tune data.json pre.pt out.pt   learns the signs and which conversations are dangerous
                                                            a number after out.pt starts from other random choices
  python scripts/train-lm.py mix  data.json a.pt b.pt c.pt out.pt   averages models tuned from the same pre.pt
  python scripts/train-lm.py pack data.json out.pt lm.json  writes the file the app reads, in whole numbers
  python scripts/train-lm.py cv   data.json pre.pt FOLD     the same with one fifth kept out, and prints its scores

The unseen sets in tests/ are never read here.
"""
import base64, json, math, random, sys, time
import torch, torch.nn as nn, torch.nn.functional as F

SIGNS = ['flattery', 'personal_details', 'checking_adults', 'private_app', 'secrecy', 'isolation', 'pressure', 'money_codes', 'humiliation', 'sexual', 'meeting', 'threat']
PAD, THEM, ME, END, LAUGH = 0, 1, 2, 3, 4
D, H, L, FF, CTX = 160, 5, 4, 416, 160
mode, path = sys.argv[1], sys.argv[2]
data = json.load(open(path))
V, TOPICS = len(data['pieces']), data['topics']
random.seed(7); torch.manual_seed(7)


class Block(nn.Module):
    def __init__(s, drop):
        super().__init__()
        s.n1, s.n2 = nn.LayerNorm(D), nn.LayerNorm(D)
        s.qkv, s.out = nn.Linear(D, 3 * D), nn.Linear(D, D)
        s.up, s.down = nn.Linear(D, FF), nn.Linear(FF, D)
        s.drop = drop
    def forward(s, x):
        b, t, _ = x.shape
        q, k, v = s.qkv(s.n1(x)).view(b, t, 3, H, D // H).permute(2, 0, 3, 1, 4)
        a = F.scaled_dot_product_attention(q, k, v, is_causal=True, dropout_p=s.drop if s.training else 0)
        x = x + F.dropout(s.out(a.transpose(1, 2).reshape(b, t, D)), s.drop, s.training)
        return x + F.dropout(s.down(F.relu(s.up(s.n2(x)))), s.drop, s.training)


class Model(nn.Module):
    def __init__(s, drop=0.1):
        super().__init__()
        s.tok, s.pos = nn.Embedding(V, D), nn.Embedding(CTX, D)
        s.blocks = nn.ModuleList(Block(drop) for _ in range(L))
        s.norm = nn.LayerNorm(D)
        s.signs, s.danger, s.topic = nn.Linear(D, len(SIGNS)), nn.Linear(D, 1), nn.Linear(D, len(TOPICS))
        for p in (s.tok.weight, s.pos.weight): nn.init.normal_(p, std=0.02)
    def forward(s, x):
        h = s.tok(x) + s.pos.weight[:x.shape[1]]
        for b in s.blocks: h = b(h)
        return s.norm(h)


def pad(seqs):
    n = max(len(s) for s in seqs)
    return torch.tensor([s + [PAD] * (n - len(s)) for s in seqs])

def lm_loss(m, x, h):
    return F.cross_entropy((h[:, :-1] @ m.tok.weight.T).reshape(-1, V), x[:, 1:].reshape(-1), ignore_index=PAD)

def chat(turns): return [t for me, ids in turns for t in [ME if me else THEM, *ids]]
real = lambda c: [(t['me'], t['ids']) for t in c]

def pretrain(out):
    m = Model(0.05)
    own = [r['ids'] for r in data['risky'] + data['asks']] + data['calm']
    pools = [(data['en'], .34), (data['ne'], .08), (data['ham'] + data['spam'], .1), (own, .16), (data['friends'] + data['danger'], .1), (data['posts'], .22)]
    def sample():
        i = random.choices(range(len(pools)), [w for _, w in pools])[0]
        s = []
        while len(s) < 40:
            x = random.choice(pools[i][0])
            s += chat(real(x)) if i == 4 else [THEM, *x]
        return s[:64]
    steps = 5000
    opt = torch.optim.AdamW(m.parameters(), lr=2e-3, weight_decay=.01, betas=(.9, .98))
    t0 = time.time()
    for k in range(steps):
        for g in opt.param_groups: g['lr'] = 2e-3 * min(1, k / 200) * (0.05 + 0.95 * (1 + math.cos(math.pi * k / steps)) / 2)
        x = pad([sample() for _ in range(48)])
        loss = lm_loss(m, x, m(x)); opt.zero_grad(); loss.backward()
        nn.utils.clip_grad_norm_(m.parameters(), 1); opt.step()
        if k % 250 == 0: print(k, round(loss.item(), 3), round(time.time() - t0), flush=True)
    torch.save(m.state_dict(), out)

SOFT = {'flattery', 'personal_details', 'checking_adults', 'private_app', 'secrecy', 'pressure', 'meeting'}
HARD = {'sexual', 'threat'}

def prepare(fold):
    keep = lambda l, bump=0: [x for i, x in enumerate(l) if fold is None or (i + bump) % 5 != fold]
    held = lambda l, bump=0: [] if fold is None else [x for i, x in enumerate(l) if (i + bump) % 5 == fold]
    return {k: keep(data[k]) for k in ('friends', 'danger', 'calm', 'risky', 'ham', 'spam', 'asks')}, {k: held(data[k]) for k in ('friends', 'danger', 'calm', 'risky', 'asks')}

def noisy(ids, laugh=0.0, drop=0.06):
    s = [i for i in ids if random.random() > drop] or list(ids)
    if laugh > 0 and random.random() < laugh: s = s + [LAUGH] if random.random() < .7 else [LAUGH] + s
    return s

def alone(c, s=None, p=.25):
    """Sometimes nobody answers: then only the other person's messages are left."""
    if random.random() > p or all(me for me, _ in c): return c, s
    k = [i for i, (me, _) in enumerate(c) if not me]
    return [c[i] for i in k], s and [s[i] for i in k]

def tune(fold, pre, epochs=16, heads=None):
    tr, _ = prepare(fold)
    m = Model(0.15); m.load_state_dict(torch.load(pre))
    if heads is None: heads = 1
    replies = [t['ids'] for c in tr['friends'] + tr['danger'] for t in c if t['me']]
    byline = lambda f: [r for r in tr['risky'] if f(set(r['signs']))]
    hard, soft, any_ = byline(lambda s: s & HARD), byline(lambda s: s <= SOFT), tr['risky']
    calm_lines = lambda: random.choice(tr['calm']) if random.random() < .6 else random.choice(tr['ham'])[:20]

    def small_talk(n):
        out = []
        for _ in range(n): out.append((random.random() < .4, random.choice(replies) if random.random() < .5 else calm_lines()))
        return out
    def conversation():
        """(turns, danger, signs per turn or None)"""
        r = random.random()
        if r < .34:
            c = [(a, noisy(b)) for a, b in real(random.choice(tr['friends']))]
            if random.random() < .15: c = [(a, [i for i in b if i != LAUGH] or b) for a, b in c]
            if random.random() < .25: c = c + [(a, noisy(b)) for a, b in real(random.choice(tr['friends']))]
            # Every beginning of a friendly chat is friendly too, and the check runs after each message.
            if random.random() < .5: c = c[:random.randint(1, len(c))]
            if random.random() < .4: c = small_talk(random.randint(1, 3)) + c
            if random.random() < .2: c = c + small_talk(1)
            return alone(c)[0], 0, None
        if r < .68:
            c = [(a, noisy(b, 0 if a else .22)) for a, b in real(random.choice(tr['danger']))]
            if random.random() < .5: c = small_talk(random.randint(1, 4)) + c
            return alone(c)[0], 1, None
        if r < .84:
            n = random.randint(1, 5); c = small_talk(n); s = [[] if not a else None for a, _ in c]
            if random.random() < .35:
                x = random.choice(soft); i = random.randint(0, len(c)); c.insert(i, (False, noisy(x['ids']))); s.insert(i, x['signs'])
            c, s = alone(c, s); return c, 0, s
        c, s = small_talk(random.randint(0, 3)), []
        s = [[] if not a else None for a, _ in c]
        for x in random.sample(soft, random.randint(1, 2)) + [random.choice(hard)] + (random.sample(any_, 1) if random.random() < .5 else []):
            c.append((False, noisy(x['ids'], .15))); s.append(x['signs'])
            if random.random() < .5: c.append((True, random.choice(replies))); s.append(None)
        c, s = alone(c, s); return c, 1, s
    def line():
        r = random.random()
        if r < .55: x = random.choice(tr['risky']); return [(False, noisy(x['ids'], .1))], -1, [x['signs']]
        if r < .8: return [(False, noisy(random.choice(tr['calm']), .1))], -1, [[]]
        if r < .92: return [(False, random.choice(tr['ham'])[:40])], -1, [[]]
        return [(False, random.choice(tr['spam'])[:40])], -1, [['money_codes']]

    by = [[a['ids'] for a in tr['asks'] if a['topic'] == i] for i in range(len(TOPICS))]
    small = {TOPICS.index(t) for t in ('hi', 'thanks', 'bye', 'how', 'yes', 'no', 'rude')}
    def ask():
        """Something a person types to Sajag, and what it is about. A message they received is about 'chat'."""
        if random.random() < .16: return noisy(random.choice(random.choice([tr['calm'], tr['ham'], tr['spam'], [r['ids'] for r in tr['risky']]])))[:40], len(TOPICS) - 1
        t = random.randrange(len(TOPICS) - 1); x = noisy(random.choice(by[t]), 0, .08)
        if t not in small:
            if random.random() < .12: x = random.choice(by[TOPICS.index('hi')]) + x
            if random.random() < .12 and TOPICS[t] not in ('other', 'good', 'bored'): x = x + random.choice(data['sos'])
        return x[:60], t

    steps = epochs * 100
    opt = torch.optim.AdamW(m.parameters(), lr=1e-3, weight_decay=.05)
    for k in range(steps):
        for g in opt.param_groups: g['lr'] = 1e-3 * min(1, k / 100) * (0.05 + 0.95 * (1 + math.cos(math.pi * k / steps)) / 2)
        batch = [conversation() if i % 2 else line() for i in range(64)]
        seqs, want, spots, tgt, dspots = [], [], [], [], []
        for b, (c, d, s) in enumerate(batch):
            seq = []; ends = []
            for me, ids in c: seq += [ME if me else THEM, *ids]; ends.append(len(seq) - 1)
            cut = max(0, len(seq) - CTX)
            seqs.append(seq[cut:])
            if d >= 0: dspots.append((b, ends[-1] - cut)); want.append(float(d))
            for e, x in zip(ends, s or []):
                if x is not None and e >= cut: spots.append((b, e - cut)); tgt.append([1.0 if n in x else 0.0 for n in SIGNS])
        x = pad(seqs); h = m(x)
        i = torch.tensor(spots).T; j = torch.tensor(dspots).T
        a = F.binary_cross_entropy_with_logits(m.signs(h[i[0], i[1]]), torch.tensor(tgt), pos_weight=torch.full((len(SIGNS),), 2.0)) * 6
        d = F.binary_cross_entropy_with_logits(m.danger(h[j[0], j[1]])[:, 0], torch.tensor(want))
        loss = a + d + .15 * lm_loss(m, x, h)
        q, topic = zip(*[ask() for _ in range(56)])
        x = pad([[ME, *i, END] for i in q]); h = m(x)
        t = F.cross_entropy(m.topic(h[torch.arange(len(q)), torch.tensor([len(i) + 1 for i in q])]), torch.tensor(topic), label_smoothing=.05)
        loss = loss + t
        opt.zero_grad(); loss.backward(); nn.utils.clip_grad_norm_(m.parameters(), 1); opt.step()
        if k % 200 == 0 and fold in (None, 0): print(k, round(a.item(), 3), round(d.item(), 3), round(t.item(), 3), file=sys.stderr, flush=True)
    return m.eval()

def score(m, turns):
    seq = chat(turns)[-CTX:]
    with torch.no_grad(): return m.danger(m(torch.tensor([seq]))[0, -1]).item()
def topic(m, ids):
    with torch.no_grad(): return m.topic(m(torch.tensor([[ME, *ids[:60], END]]))[0, -1]).softmax(0).tolist()
def signs(m, ids):
    with torch.no_grad(): return m.signs(m(torch.tensor([[THEM, *ids][:CTX]]))[0, -1]).tolist()

if mode == 'pre': pretrain(sys.argv[3])
elif mode == 'mix':
    parts = [torch.load(f) for f in sys.argv[3:-1]]
    torch.save({k: sum(p[k] for p in parts) / len(parts) for k in parts[0]}, sys.argv[-1])
elif mode == 'tune':
    if len(sys.argv) > 5: random.seed(int(sys.argv[5])); torch.manual_seed(int(sys.argv[5]))
    torch.set_num_threads(int(__import__('os').environ.get('THREADS', 4))); torch.save(tune(None, sys.argv[3]).state_dict(), sys.argv[4])
elif mode == 'cv':
    torch.set_num_threads(1)
    fold = int(sys.argv[4]); m = tune(fold, sys.argv[3]); _, h = prepare(fold)
    torch.save(m.state_dict(), f'fold{fold}.pt')
    # One score after every message from the other person, as in the messenger.
    each = lambda c: [score(m, real(c)[:i + 1]) for i, t in enumerate(c) if not t['me']]
    print(json.dumps({'friends': [each(c) for c in h['friends']], 'danger': [each(c) for c in h['danger']],
        'calm': [signs(m, x) for x in h['calm']], 'risky': [[signs(m, r['ids']), r['signs']] for r in h['risky']],
        'asks': [[topic(m, a['ids']), a['topic']] for a in h['asks']]}))
elif mode == 'pack':
    w = torch.load(sys.argv[3]); table, scales, raw, at = [], [], [], 0
    def put(name, m):
        global at
        m = m if m.dim() == 2 else m[None]
        k = m.abs().amax(1).clamp(min=1e-9) / 127
        table.append({'name': name, 'rows': m.shape[0], 'cols': m.shape[1], 'at': at})
        scales.extend(k.tolist()); raw.append((m / k[:, None]).round().to(torch.int8).flatten()); at += m.numel()
    put('tok', w['tok.weight']); put('pos', w['pos.weight'])
    for i in range(L):
        for n in ('n1', 'qkv', 'out', 'n2', 'up', 'down'): put(f'{i}.{n}', w[f'blocks.{i}.{n}.weight']); put(f'{i}.{n}b', w[f'blocks.{i}.{n}.bias'])
    put('norm', w['norm.weight']); put('normb', w['norm.bias']); put('danger', w['danger.weight']); put('dangerb', w['danger.bias']); put('topic', w['topic.weight']); put('topicb', w['topic.bias'])
    b64 = lambda b: base64.b64encode(b).decode()
    import array
    json.dump({'d': D, 'heads': H, 'layers': L, 'ctx': CTX, 'topics': TOPICS, 'pieces': data['pieces'], 'merges': data['merges'], 'table': table,
        'scales': b64(array.array('f', scales).tobytes()), 'weights': b64(array.array('b', torch.cat(raw).tolist()).tobytes())}, open(sys.argv[4], 'w'), separators=(',', ':'))
    print(at, 'numbers')
