"""Generate a SELECT-only municipal coverage audit for Supabase SQL Editor.
Run: python scripts/audit_brazil_coverage.py > cobertura.sql
No network, credentials, paid APIs, or database writes.
The local reference contains official IBGE codes and reviewed spellings;
archive coverage is not the same as live provider availability.
"""
from pathlib import Path
import json
import re
import unicodedata

root = Path(__file__).resolve().parents[1]
source = (root / "src/lib/municipalities-br.snapshot.ts").read_text(encoding="utf-8")
rows = []
def key(name):
    text = "".join(c for c in unicodedata.normalize("NFD", name) if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", " ", text.lower()).strip()
def literal(value):
    return "'" + value.replace("'", "''") + "'"
for uf, data in re.findall(r"^  ([A-Z]{2}): (\[.*\]),$", source, re.M):
    for ibge, name in json.loads(data):
        rows.append((uf, ibge, name, key(name)))
assert len(rows) == 5571 and len({r[1] for r in rows}) == 5571
assert len({r[0] for r in rows}) == 27
values = ",\n".join("(" + ",".join(map(literal, row)) + ")" for row in rows)
print(f"""WITH municipalities(state,ibge_id,city,city_key) AS (VALUES
{values}
), totals AS (
  SELECT state, city_key, count(*) AS records,
    count(*) FILTER (WHERE nullif(trim(phone),'') IS NOT NULL) AS phones,
    count(*) FILTER (WHERE nullif(trim(website),'') IS NOT NULL) AS website_listed
  FROM public.overture_places GROUP BY state, city_key
), coverage AS (
  SELECT m.state,m.ibge_id,m.city,coalesce(t.records,0) AS records,
    coalesce(t.phones,0) AS phones,coalesce(t.website_listed,0) AS website_listed
  FROM municipalities m LEFT JOIN totals t USING(state,city_key)
)
SELECT state,ibge_id,city,records,phones,website_listed,
  CASE WHEN records=0 THEN 'sem registros'
       WHEN records<10 OR phones=0 THEN 'prioridade alta'
       WHEN records<30 THEN 'prioridade média'
       ELSE 'cobertura inicial' END AS priority
FROM coverage ORDER BY records,phones,state,city;
""")
