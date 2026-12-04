"""Copia, uma por vez, as variáveis que a Vercel precisa para publicar os posts agendados.
Uso: python3 scripts/vercel-everfit.py   (nada é mostrado na tela; cada valor vai para a área de transferência)"""
import os, re, subprocess
ENV = os.path.expanduser('~/chamados-ia/.env.local')
vals = dict(re.findall(r'^([A-Z_]+)=(.*)$', open(ENV).read(), flags=re.M))
for chave in ('META_ACCESS_TOKEN_EVERFIT', 'CRON_SECRET'):
    if not vals.get(chave):
        raise SystemExit(f'✗ {chave} não está no .env.local')
    subprocess.run(['pbcopy'], input=vals[chave], text=True)
    input(f'\nNa Vercel: Settings → Environment Variables → Add\n  Key: {chave}\n  Value: Cmd+V (já está copiado)\nSalve e aperte Enter aqui...')
subprocess.run(['pbcopy'], input='', text=True)
print('\n✓ Pronto. Área de transferência limpa.')
