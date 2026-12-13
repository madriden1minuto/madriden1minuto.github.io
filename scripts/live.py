"""Datos en vivo para Madrid Ahora: avisos del Consorcio (CRTM) + precio PVPC (Red Eléctrica).
Uso: python live.py salida.json"""
import json, re, sys, datetime as dt
from zoneinfo import ZoneInfo
import requests
from bs4 import BeautifulSoup

TZ = ZoneInfo("Europe/Madrid")
UA = {"User-Agent": "MadridAhora/1.0 (+https://whatsapp.com/channel/0029VbDjAQFBVJlCqDfpDZ2p)"}
CRTM = "https://www.crtm.es/comunicacion/actualidad-del-servicio/avisos/informacion-actualizada"
MODES = [("metro ligero", "ligero"), ("ligero", "ligero"), ("tranvía", "ligero"), ("cercan", "cercanias"),
         ("interurban", "interurbanos"), ("emt", "emt"), ("metro", "metro")]


def mode_of(t):
    t = t.lower()
    for k, m in MODES:
        if k in t:
            return m
    return "otros"


def lines_of(title, mode):
    t = title.upper().replace("LÍNEA", "L").replace("LINEA", "L")
    if mode == "metro":
        return sorted(set(re.findall(r"\bL\s?(1[0-2]|[1-9]|R)\b", t)), key=str)
    if mode == "cercanias":
        return sorted(set(c.replace("-", "").replace(" ", "").lower().replace("c", "C", 1) for c in re.findall(r"\bC\s?-?\s?(?:10|[1-9])[AB]?\b", t)))
    return []


def crtm():
    out = {"ok": False, "levels": {}, "levels_time": None, "avisos": [], "source": CRTM}
    try:
        r = requests.get(CRTM, headers=UA, timeout=25)
        r.raise_for_status()
    except Exception as e:
        out["error"] = str(e)[:200]
        return out
    import html as H
    raw = r.text
    m = re.search(r"Estado del sistema de transporte</b>\s*<span[^>]*>\s*(?:&nbsp;)?\s*(\d{2}/\d{2}/\d{2}\s+\d{1,2}:\d{2})", raw)
    if m:
        out["levels_time"] = m.group(1)
    for name, lvl in re.findall(r"alt=\"'?(Metro Ligero|Metro|Autobuses EMT|Autobuses Interurbanos|Cercan[^ ]*as)\s+en\s+Nivel\s*'?\s*([A-Za-z_]+)'?", H.unescape(raw)):
        out["levels"].setdefault(mode_of(name), lvl.lower().replace("_oscuro", ""))
    soup = BeautifulSoup(raw, "html.parser")
    seen = set()
    for li in soup.find_all("li", attrs={"aria-label": True}):
        lab = li["aria-label"].strip()
        mm = re.match(r"(\d{2})_(\d{2})_(\d{4})\s+(.*)", lab)
        if not mm:
            continue
        title = li.get_text(" ", strip=True) or mm.group(4)
        if title in seen:
            continue
        seen.add(title)
        md = mode_of(mm.group(4) + " " + title)
        out["avisos"].append({"mode": md, "title": title, "since": f"{mm.group(1)}/{mm.group(2)}/{mm.group(3)}",
                              "url": CRTM, "lines": lines_of(title, md)})
    out["ok"] = bool(out["levels"] or out["avisos"])
    return out


def pvpc(day):
    url = ("https://apidatos.ree.es/es/datos/mercados/precios-mercados-tiempo-real"
           f"?start_date={day}T00:00&end_date={day}T23:59&time_trunc=hour")
    try:
        r = requests.get(url, headers=UA, timeout=25)
        if r.status_code != 200:
            return None
        for inc in r.json().get("included", []):
            if "PVPC" in inc.get("type", "") or "PVPC" in inc.get("attributes", {}).get("title", ""):
                vals = inc["attributes"]["values"]
                prices = [None] * 24
                for v in vals:
                    h = dt.datetime.fromisoformat(v["datetime"]).astimezone(TZ).hour
                    prices[h] = round(v["value"] / 1000, 5)  # €/MWh -> €/kWh
                if all(p is not None for p in prices):
                    return {"date": day, "prices": prices}
    except Exception:
        return None
    return None


def main():
    import os; os.makedirs(os.path.dirname(sys.argv[-1]) or ".", exist_ok=True)
    now = dt.datetime.now(TZ)
    today = now.date().isoformat()
    tomorrow = (now.date() + dt.timedelta(days=1)).isoformat()
    try:
        prev = json.load(open(sys.argv[1], encoding="utf-8"))
    except Exception:
        prev = {}
    tr = crtm()
    if not tr["ok"] and prev.get("transport", {}).get("ok"):
        tr = prev["transport"] | {"stale": True}
    luz = {"today": pvpc(today) or (prev.get("luz", {}).get("tomorrow") if prev.get("luz", {}).get("tomorrow", {}) and prev["luz"]["tomorrow"].get("date") == today else None),
           "tomorrow": pvpc(tomorrow) if now.hour >= 20 else None, "source": "Red Eléctrica de España · PVPC (sin impuestos)"}
    out = {"updated": now.isoformat(timespec="minutes"), "transport": tr, "luz": luz}
    json.dump(out, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(out["updated"], "levels", tr.get("levels"), "avisos", len(tr.get("avisos", [])), "luz", bool(luz["today"]))


if __name__ == "__main__":
    main()
