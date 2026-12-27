"""Turns the NepSA dataset (YouTube comments in Nepali, MIT licence) into plain lines for the language model.

  python scripts/nepsa.py total.conll train/real/comments.txt

People's names are marked in the dataset and become [name] here, so no name reaches the model.
"""
import re, sys

SUFFIX = set('ले लाई को का की मा हरू हरु बाट सँग संग देखि सम्म द्वारा कै लाइ हरूले हरूको हरूलाई'.split())
lines, words, named = [], [], False
for row in open(sys.argv[1], encoding='utf8').read().split('\n') + ['']:
    part = row.split('\t')
    if len(part) < 4:
        if words: lines.append(' '.join(words))
        words, named = [], False
        continue
    word, person = part[0], 'PER' in part[3]
    if person:
        if not named: words.append('[name]')
    elif word in SUFFIX and words and not named: words[-1] += word
    else: words.append(word)
    named = person
keep = sorted({l[:400] for l in lines if 3 <= len(l.split()) <= 60 and re.search('[\u0900-\u097f]', l) and not re.search(r'\d{6,}|@|http|www', l)})
open(sys.argv[2], 'w', encoding='utf8').write('\n'.join(keep) + '\n')
print(len(keep), 'comments', sum(len(l.split()) for l in keep), 'words')
