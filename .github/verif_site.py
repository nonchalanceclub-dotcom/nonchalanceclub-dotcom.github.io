"""Vérification quotidienne du site du Club Nonchalance (lancée par GitHub chaque matin).

Parcourt toutes les pages du site, vérifie qu'elles répondent, que les photos et les liens internes existent,
que les liens de billets (Square) répondent, et qu'il reste au moins un événement à venir.
En cas de problème, la tâche échoue et GitHub envoie un courriel au propriétaire du dépôt.
Usage local :  python3 verif_site.py [https://clubnonchalance.com]
"""
import re, sys, urllib.request, urllib.parse, html

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'https://clubnonchalance.com').rstrip('/')
UA = {'User-Agent': 'Mozilla/5.0 (verification du site du Club Nonchalance)'}
problems, seen, assets = [], set(), set()


def get(url, head=False):
    req = urllib.request.Request(url, headers=UA, method='HEAD' if head else 'GET')
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, (b'' if head else r.read())
    except urllib.error.HTTPError as e:
        return e.code, b''
    except Exception as e:
        return 0, str(e).encode()


def crawl(path):
    if path in seen:
        return
    seen.add(path)
    code, body = get(BASE + path)
    if code != 200:
        problems.append(f'Page {path} : réponse {code}')
        return
    text = body.decode('utf-8', 'replace')
    for u in re.findall(r'(?:href|src)="([^"#]+)', text):
        u = html.unescape(u)
        if u.startswith('/') and not u.startswith('//'):
            clean = u.split('?')[0]
            if clean.endswith('/') :
                crawl(clean)
            else:
                assets.add(clean)
        elif 'square.link' in u:
            assets.add(u)
    if path == '/evenements/' and 'class="ev-row"' not in text:
        problems.append('Aucun événement à venir sur la page Événements : ajouter la prochaine date.')


crawl('/')
crawl('/evenements/')
for a in sorted(assets):
    url = a if a.startswith('http') else BASE + a
    code, _ = get(url, head=True)
    if code != 200:                 # certains sites (dont Square) répondent mal à HEAD : on réessaie en GET
        code, _ = get(url)
    if code != 200:
        problems.append(f'Lien ou fichier {a} : réponse {code}')

print(f'{len(seen)} pages et {len(assets)} fichiers ou liens vérifiés sur {BASE}')
if problems:
    print('PROBLÈMES :')
    print('\n'.join('- ' + p for p in problems))
    sys.exit(1)
print('Tout va bien.')
