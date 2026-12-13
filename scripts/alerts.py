"""Avisos oficiales activos para la Comunidad de Madrid (AEMET Meteoalerta, formato CAP).
Solo se guardan los que están en vigor o empiezan en las próximas 48 h y no son de nivel verde.
Salida: docs/data/alerts.json"""
import json, os, sys, re, datetime as dt, xml.etree.ElementTree as ET
import requests

RSS = "https://www.aemet.es/documentos_d/eltiempo/prediccion/avisos/rss/CAP_AFAC72_RSS.xml"
NS = {"c": "urn:oasis:names:tc:emergency:cap:1.2"}
UA = {"User-Agent": "Mozilla/5.0 (MadridEn1Minuto)"}


def txt(e, p):
    x = e.find(p, NS)
    return (x.text or "").strip() if x is not None and x.text else ""


def param(info, name):
    for p in info.findall("c:parameter", NS):
        if txt(p, "c:valueName") == name:
            return txt(p, "c:value")
    return ""


def main(dst):
    now = dt.datetime.now(dt.timezone.utc)
    try:
        r = requests.get(RSS, timeout=30, headers=UA); r.raise_for_status()
        root = ET.fromstring(r.content)
    except Exception as e:
        print("AEMET no disponible:", e); return
    items = []
    for it in root.iter("item"):
        link = (it.findtext("link") or "").strip()
        if not link.endswith(".xml"):
            continue
        try:
            cap = ET.fromstring(requests.get(link, timeout=30, headers=UA).content)
        except Exception as e:
            print("CAP fallo", link, e); continue
        if txt(cap, "c:msgType") == "Cancel":
            continue
        infos = {txt(i, "c:language")[:2]: i for i in cap.findall("c:info", NS)}
        es = infos.get("es") or next(iter(infos.values()), None)
        if es is None:
            continue
        level = param(es, "AEMET-Meteoalerta nivel").lower()
        if level in ("", "verde"):
            continue
        try:
            onset = dt.datetime.fromisoformat(txt(es, "c:onset") or txt(es, "c:effective"))
            exp = dt.datetime.fromisoformat(txt(es, "c:expires"))
        except Exception:
            continue
        if exp < now or onset > now + dt.timedelta(hours=48):
            continue
        en = infos.get("en")
        items.append({
            "src": "AEMET", "level": level,
            "es": txt(es, "c:headline"), "en": txt(en, "c:headline") if en is not None else "",
            "desc": txt(es, "c:description")[:200], "area": txt(es, "c:area/c:areaDesc"),
            "from": onset.isoformat(), "to": exp.isoformat(),
            "url": "https://www.aemet.es/es/eltiempo/prediccion/avisos?k=mad",
        })
    rank = {"rojo": 0, "naranja": 1, "amarillo": 2}
    items.sort(key=lambda a: (rank.get(a["level"], 3), a["from"]))
    os.makedirs(os.path.dirname(dst) or ".", exist_ok=True)
    with open(dst, "w", encoding="utf-8") as f:
        json.dump({"updated": now.isoformat(timespec="minutes"), "items": items}, f, ensure_ascii=False)
    print("avisos activos:", len(items))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "docs/data/alerts.json")
