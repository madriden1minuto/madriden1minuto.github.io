"""Precios oficiales de carburantes en la Comunidad de Madrid (Ministerio para la Transición Ecológica).
Salida compacta: docs/data/fuel.json  {updated, avg:{g,d}, st:[{n,a,m,lat,lon,g,d}]}
Si el servicio no responde, no se toca el fichero anterior."""
import json, os, sys, time, datetime as dt, statistics
import requests

URLS = [
    "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/FiltroCCAA/13",
    "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/FiltroProvincia/28",
]
H = {"User-Agent": "Mozilla/5.0 (MadridEn1Minuto)", "Accept": "application/json"}


def num(x):
    try:
        v = float(str(x).replace(",", ".")); return v if v > 0 else 0
    except Exception:
        return 0


def fetch():
    for attempt in range(3):
        for u in URLS:
            try:
                r = requests.get(u, headers=H, timeout=60)
                if r.status_code == 200 and r.text.lstrip().startswith("{"):
                    return r.json()
                print("fuel", u, r.status_code)
            except Exception as e:
                print("fuel", u, e)
        time.sleep(15)
    return None


def main(dst):
    data = fetch()
    if not data or not data.get("ListaEESSPrecio"):
        print("sin datos de gasolina; se mantiene lo anterior"); return
    st = []
    for e in data["ListaEESSPrecio"]:
        lat = num(e.get("Latitud"))
        try:
            lon = float(str(e.get("Longitud (WGS84)", "0")).replace(",", ".") or 0)
        except ValueError:
            lon = 0
        g, d = num(e.get("Precio Gasolina 95 E5")), num(e.get("Precio Gasoleo A"))
        if not lat or not lon or not (g or d):
            continue
        st.append({"n": (e.get("Rótulo") or "").strip().title()[:40], "a": (e.get("Dirección") or "").strip().title()[:60],
                   "m": (e.get("Municipio") or "").strip().title(), "lat": round(lat, 5), "lon": round(lon, 5),
                   "g": round(g, 3), "d": round(d, 3)})
    if len(st) < 100:
        print("demasiado pocas estaciones:", len(st)); return
    avg = {k: round(statistics.median([s[k] for s in st if s[k]]), 3) for k in ("g", "d")}
    out = {"updated": dt.datetime.now(dt.timezone.utc).isoformat(timespec="minutes"), "src": data.get("Fecha", ""), "avg": avg, "st": st}
    os.makedirs(os.path.dirname(dst) or ".", exist_ok=True)
    with open(dst, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("gasolineras:", len(st), "mediana", avg)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "docs/data/fuel.json")
