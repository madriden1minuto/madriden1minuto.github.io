"""Actividades GRATUITAS del Ayuntamiento de Madrid (datos abiertos) para los próximos días.

Fuente: datos.madrid.es · Agenda de actividades y eventos + Actividades gratuitas en Bibliotecas Municipales.
Salida: docs/data/gratis.json (solo lo necesario para el mapa).
"""
import json, os, re, sys, datetime as dt
import requests

FUENTES = [
    "https://datos.madrid.es/egob/catalogo/300107-0-agenda-actividades-eventos.json",
    "https://datos.madrid.es/egob/catalogo/206717-0-agenda-eventos-bibliotecas.json",
    "https://datos.madrid.es/egob/catalogo/206974-0-agenda-eventos-culturales-100.json",
]
DIAS = 9  # hoy + 8 días (cubre el finde siguiente)
TIPOS = {
    "Exposiciones": "🖼️ Exposición", "Musica": "🎵 Música", "TeatroPerformance": "🎭 Teatro",
    "CineActividadesAudiovisuales": "🎬 Cine", "ConferenciasColoquios": "🎤 Charla",
    "CuentacuentosTiteresMarionetas": "🧸 Cuentacuentos", "DanzaBaile": "💃 Danza",
    "CursosTalleres": "✂️ Taller", "Fiestas": "🎉 Fiesta", "ActividadesCalleArteUrbano": "🎨 Calle",
    "ComemoracionesHomenajes": "🕯️ Homenaje", "Excursiones": "🚶 Ruta", "Itinerarios": "🚶 Ruta",
    "RecitalesPresentacionesActosLiterarios": "📚 Literatura", "Deportes": "⚽ Deporte",
    "ProgramacionDestacadaAgendaCultura": "⭐ Destacado", "Navidad": "🎄 Navidad",
}


def fecha(s):
    try:
        return dt.datetime.strptime(s[:10], "%Y-%m-%d").date()
    except Exception:
        return None


def excl(s):
    out = []
    for p in (s or "").split(";"):
        p = p.strip()
        m = re.match(r"(\d{1,2})/(\d{1,2})/(\d{4})", p)
        if m:
            out.append(f"{m.group(3)}-{int(m.group(2)):02d}-{int(m.group(1)):02d}")
    return out


def tipo(t):
    k = (t or "").rstrip("/").split("/")[-1]
    return TIPOS.get(k, "✨ Actividad")


def main(dst):
    hoy = dt.datetime.now(dt.timezone(dt.timedelta(hours=1))).date()
    fin = hoy + dt.timedelta(days=DIAS)
    vistos, items, ok = set(), [], 0
    for url in FUENTES:
        try:
            r = requests.get(url, timeout=60, headers={"User-Agent": "Mozilla/5.0 (MadridEn1Minuto)"})
            r.raise_for_status()
            g = r.json().get("@graph", [])
            ok += 1
        except Exception as e:
            print("fallo", url, e)
            continue
        for e in g:
            if str(e.get("free")) != "1":
                continue
            loc = e.get("location") or {}
            lat, lon = loc.get("latitude"), loc.get("longitude")
            if not lat or not lon:
                continue
            a, b = fecha(e.get("dtstart", "")), fecha(e.get("dtend", "")) or fecha(e.get("dtstart", ""))
            if not a or not b or b < hoy or a > fin:
                continue
            if re.match(r"\s*(anulad|suspendid|aplazad|cancelad)", e.get("title") or "", re.I):
                continue  # actos anulados o aplazados: no se muestran
            uid = str(e.get("id") or e.get("uid"))
            if uid in vistos:
                continue
            vistos.add(uid)
            rec = (e.get("recurrence") or {}).get("days", "")
            addr = ((e.get("address") or {}).get("area") or {})
            aud = e.get("audience", "") or ""
            link = (e.get("link") or "").replace("http://", "https://", 1)
            desc = re.sub(r"\s+", " ", e.get("description") or "").strip()
            items.append({
                "id": uid, "t": (e.get("title") or "").strip(), "k": tipo(e.get("@type")),
                "a": a.isoformat(), "b": b.isoformat(), "h": (e.get("time") or "").strip(),
                "d": [x for x in rec.split(",") if x], "x": excl(e.get("excluded-days")),
                "p": (e.get("event-location") or "").strip(),
                "dir": (addr.get("street-address") or "").title(),
                "lat": round(float(lat), 5), "lon": round(float(lon), 5),
                "n": 1 if re.search(r"niñ|famil|infantil", aud + " " + (e.get("title") or ""), re.I) else 0,
                "u": link, "s": desc[:180],
            })
    if ok == 0:
        print("sin datos nuevos; se mantiene el archivo anterior")
        return
    items.sort(key=lambda i: (i["a"], i["h"] or "99"))
    out = {"updated": dt.datetime.now(dt.timezone.utc).isoformat(timespec="minutes"),
           "source": "Ayuntamiento de Madrid · datos.madrid.es", "items": items}
    os.makedirs(os.path.dirname(dst) or ".", exist_ok=True)
    with open(dst, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("gratis:", len(items), "actividades")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "docs/data/gratis.json")
