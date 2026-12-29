"""29-dic-2026 (Gilberto): el bot y el portal toman los sistemas meteorológicos del aviso más reciente del SMN. El pronóstico por cuencas sale una
vez al día (~10:00); el Pronóstico Meteorológico General sale a las 06:00 (y a las 18:00), así que en la mañana es el vigente.
Escribe data/fuentes_publicas/smn_general.json con aviso, fecha, emisión y el texto (para buscar frentes, ondas, ciclones, norte)."""
import json, re, sys
from datetime import datetime, timezone
from pathlib import Path
import requests
def fetch_text(u):
    r = requests.get(u, headers={'User-Agent': 'Mozilla/5.0 Agente-Hidrometeorologico-Cloud/1.0'}, timeout=35); r.raise_for_status()
    return r.text, {'status_code': r.status_code, 'last_modified': r.headers.get('Last-Modified')}
def clean_text(raw):
    raw = re.sub(r'(?is)<script.*?</script>|<style.*?</style>', ' ', raw); raw = re.sub(r'(?i)<br\s*/?>|</p>|</tr>|</li>|</h\d>|</div>', '\n', raw)
    raw = re.sub(r'(?s)<[^>]+>', ' ', raw); import html; raw = html.unescape(raw)
    return '\n'.join(re.sub(r'[ \t]+', ' ', x).strip() for x in raw.splitlines() if x.strip())
def pick(p, t):
    m = re.search(p, t, re.I); return m.group(1).strip() if m else None
def meta_fields(t):
    return {'aviso': pick(r'No\.\s*Aviso:\s*(\d+)', t), 'fecha': pick(r'Ciudad de México\s*a\s*([^\n]+)', t), 'emision': pick(r'Emisión:\s*([0-9]{1,2}:[0-9]{2}h?)', t)}
URL = 'https://smn.conagua.gob.mx/es/pronosticos/pronosticossubmenu/pronostico-meteorologico-general'
OUT = Path('data/fuentes_publicas/smn_general.json')
raw, http = fetch_text(URL)
txt = clean_text(raw)
m = meta_fields(txt)
if not m.get('aviso') or not m.get('fecha'):
    raise SystemExit('SMN general: sin número de aviso o fecha; se conserva el anterior')
i = txt.find('Emisión')
resumen = re.sub(r'\s+', ' ', txt[i:i + 6000] if i >= 0 else txt[:6000]).strip()
OUT.write_text(json.dumps({'fuente': 'SMN', 'producto': 'Pronóstico Meteorológico General', 'url': URL, **m, 'resumen': resumen,
                           'leido_utc': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'http': http}, ensure_ascii=False, indent=1), encoding='utf-8')
print('SMN general aviso', m.get('aviso'), m.get('fecha'), m.get('emision'))
