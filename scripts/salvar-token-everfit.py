"""Salva o token da Everfit no ERP sem exibir o token e confere o acesso ao Instagram.

Uso: copie o token (Ctrl+C) e rode
  python3 scripts/salvar-token-everfit.py

- Grava META_ACCESS_TOKEN_EVERFIT no ~/chamados-ia/.env.local (as outras chaves não são tocadas)
- Mostra as Páginas/Instagrams que o token enxerga e as permissões (nunca o token)
- Grava EVERFIT_IG_USER_ID quando encontrar o @everfit.oficial
"""
import getpass
import json
import os
import re
import shutil
import subprocess
import urllib.parse
import urllib.request

ENV = os.path.expanduser('~/chamados-ia/.env.local')
G = 'https://graph.facebook.com/v27.0/'
IG_ESPERADO = 'everfit.oficial'


def valido(t):
    metade = len(t) // 2
    duplicado = len(t) % 2 == 0 and t[:metade] == t[metade:]
    return t.startswith('EAA') and len(t) >= 100 and not duplicado and not re.search(r'\s', t)


def gravar(chave, valor):
    shutil.copy(ENV, ENV + '.bak')
    with open(ENV) as f:
        c = f.read()
    linha = f'{chave}={valor}'
    if re.search(rf'^{chave}=.*$', c, flags=re.M):
        c = re.sub(rf'^{chave}=.*$', lambda _: linha, c, flags=re.M)
    else:
        c = c.rstrip('\n') + '\n' + linha + '\n'
    with open(ENV, 'w') as f:
        f.write(c)


def api(caminho, token, **p):
    p['access_token'] = token
    try:
        with urllib.request.urlopen(G + caminho + '?' + urllib.parse.urlencode(p), timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        msg = e.read().decode(errors='ignore')
        return {'error': re.sub(r'EAA\w+', 'EAA***', msg)}


token = subprocess.run(['pbpaste'], capture_output=True, text=True).stdout.strip()
if not valido(token):
    token = getpass.getpass('Cole o token da Everfit e aperte Enter (nada vai aparecer na tela): ').strip()
if not valido(token):
    raise SystemExit('Isso não parece um token da Meta (começa com EAA, sem espaços, colado uma vez só).')

gravar('META_ACCESS_TOKEN_EVERFIT', token)
subprocess.run(['pbcopy'], input='', text=True)
print(f'✓ META_ACCESS_TOKEN_EVERFIT salvo no .env.local ({len(token)} caracteres)')

perms = api('me/permissions', token)
if 'data' in perms:
    ok = sorted(p['permission'] for p in perms['data'] if p.get('status') == 'granted')
    print('Permissões:', ', '.join(ok))
    falta = [p for p in ('instagram_basic', 'instagram_content_publish', 'pages_show_list', 'pages_read_engagement') if p not in ok]
    if falta:
        print('⚠ Faltam para publicar:', ', '.join(falta))

paginas = api('me/accounts', token, fields='name,id,instagram_business_account{id,username}', limit=100)
ig_id = None
if 'data' in paginas:
    for pg in paginas['data']:
        ig = pg.get('instagram_business_account') or {}
        print(f"• Página {pg['name']} ({pg['id']}) → Instagram @{ig.get('username', '—')} {ig.get('id', '')}")
        if ig.get('username', '').lower() == IG_ESPERADO:
            ig_id = ig['id']
else:
    print('Não consegui listar páginas:', paginas.get('error'))

if ig_id:
    gravar('EVERFIT_IG_USER_ID', ig_id)
    print(f'✓ @{IG_ESPERADO} encontrado e salvo (EVERFIT_IG_USER_ID={ig_id})')
else:
    print(f'⚠ Não achei o @{IG_ESPERADO} nesse token. Me mande o que apareceu acima.')
