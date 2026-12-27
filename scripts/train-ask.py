"""Trains the word model that helps to understand questions (src/engine/ask.json). Needs scikit-learn.
  python scripts/train-ask.py cv ask-data.json cv.json      shares for questions that each run did not learn from
  python scripts/train-ask.py pack ask-data.json out.json   writes the file the app reads
"""
import base64, json, sys
import numpy as np, scipy.sparse as sp
from sklearn.linear_model import LogisticRegression

mode, source, out = sys.argv[1:4]
data = json.load(open(source))
TOPICS, KEEP, STRENGTH, CHAT = data['topics'], 9000, 5, .25

def matrix(rows, at):
    r, c, v = [], [], []
    for i, row in enumerate(rows):
        for f in row['x']:
            if f in at: r.append(i); c.append(at[f]); v.append(1 / max(1, len(row['x'])) ** .5)
    return sp.csr_matrix((v, (r, c)), (len(rows), len(at)))

def fit(rows, at):
    y = np.array([TOPICS.index(r['topic']) for r in rows]); n = np.bincount(y, minlength=len(TOPICS))
    mean = n[:-1].mean(); w = (mean / n[y]) ** .5; w[y == len(TOPICS) - 1] = CHAT * (len(TOPICS) - 1) * mean / n[-1] / 4
    return LogisticRegression(C=STRENGTH, max_iter=300).fit(matrix(rows, at), y, sample_weight=w)

def train(rows):
    """Learns twice: the first run shows which features matter, and the second uses only those."""
    at = {f: i for i, f in enumerate(dict.fromkeys(f for r in rows for f in r['x']))}
    first = np.abs(fit(rows, at).coef_).max(0); names = list(at)
    at = {names[j]: i for i, j in enumerate(np.argsort(-first)[:KEEP])}
    return at, fit(rows, at)

if mode == 'cv':
    result = {}
    for fold in range(4):
        part = lambda rows, held: [r for i, r in enumerate(rows) if (i % 5 == fold) == held]
        at, m = train(part(data['asks'], False) + part(data['chat'], False))
        for kind in ('asks', 'chat'): result[f'{kind}{fold}'] = m.predict_proba(matrix(part(data[kind], True), at)).round(5).tolist()
    json.dump(result, open(out, 'w'))
else:
    at, m = train(data['asks'] + data['chat'])
    scale = np.abs(m.coef_).max() / 127
    json.dump({'topics': TOPICS, 'meanings': data['meanings'], 'features': list(at), 'scale': float(scale), 'bias': m.intercept_.round(4).tolist(),
        'weights': base64.b64encode(np.round(m.coef_.T / scale).astype(np.int8).tobytes()).decode()}, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
