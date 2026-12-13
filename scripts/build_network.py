"""Construye docs/data/network.json a partir de los GTFS oficiales del CRTM (Metro y Cercanías).
Uso: python build_network.py metro.zip cercanias.zip salida.json
Licencia de datos: Consorcio Regional de Transportes de Madrid (crtm.es/licencia-de-uso)."""
import csv, io, json, sys, zipfile
from collections import defaultdict, Counter


def read(z, name):
    for n in z.namelist():
        if n.lower().endswith(name):
            with z.open(n) as f:
                return list(csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig")))
    return []


def rdp(pts, eps=0.00006):
    if len(pts) < 3:
        return pts
    if pts[0] == pts[-1] or (abs(pts[0][0] - pts[-1][0]) < 1e-4 and abs(pts[0][1] - pts[-1][1]) < 1e-4):
        m = len(pts) // 2  # línea circular: dividir en dos para no colapsarla
        return rdp(pts[:m + 1], eps)[:-1] + rdp(pts[m:], eps)
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1
    n = (dx * dx + dy * dy) ** 0.5 or 1e-12
    dmax, idx = 0, 0
    for i in range(1, len(pts) - 1):
        d = abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / n
        if d > dmax:
            dmax, idx = d, i
    if dmax > eps:
        return rdp(pts[:idx + 1], eps)[:-1] + rdp(pts[idx:], eps)
    return [pts[0], pts[-1]]


ORDEN = {"3": ["Villaverde Alto", "San Cristóbal", "Villaverde Bajo-Cruce", "Ciudad de los Ángeles", "San Fermín-Orcasur",
             "Hospital 12 de Octubre", "Almendrales", "Legazpi", "Delicias", "Palos de la Frontera", "Embajadores",
             "Lavapiés", "Sol", "Callao", "Plaza de España", "Ventura Rodríguez", "Argüelles", "Moncloa"]}


def load(path, mode):
    z = zipfile.ZipFile(path)
    stops = {s["stop_id"]: s for s in read(z, "stops.txt")}
    routes = read(z, "routes.txt")
    trips = read(z, "trips.txt")
    shapes = defaultdict(list)
    for r in read(z, "shapes.txt"):
        shapes[r["shape_id"]].append((int(r["shape_pt_sequence"]), float(r["shape_pt_lon"]), float(r["shape_pt_lat"])))
    st = defaultdict(list)
    for r in read(z, "stop_times.txt"):
        st[r["trip_id"]].append((int(r["stop_sequence"]), r["stop_id"]))

    def station_of(sid):
        s = stops.get(sid, {})
        p = s.get("parent_station") or ""
        return p if p and p in stops else sid

    lines, stations = [], {}
    by_route = defaultdict(list)
    for t in trips:
        by_route[t["route_id"]].append(t)
    for r in routes:
        rid = r["route_id"]
        ts = by_route.get(rid, [])
        if not ts:
            # sin viajes en el GTFS: usar la geometría (shapes) de la línea si existe
            cand = [k for k in shapes if k.startswith(rid + "_")]
            short0 = (r.get("route_short_name") or rid).strip()
            if not cand and mode == "metro" and short0 in ORDEN:
                # ni viajes ni shapes: trazado por el orden público de estaciones
                import unicodedata
                def nz(x):
                    x = unicodedata.normalize("NFD", x.upper())
                    return "".join(c for c in x if c.isalnum())
                par = {}
                for sid, sp in stops.items():
                    if (sp.get("location_type") or "0") in ("0", "1"):
                        tgt = sp.get("parent_station") if sp.get("parent_station") in stops else sid
                        if tgt not in par.setdefault(nz(sp["stop_name"]), []):
                            par[nz(sp["stop_name"])].append(tgt)
                seq = []
                for n in ORDEN[short0]:
                    ids = sorted(par.get(nz(n), []), key=lambda i: (not i.startswith("est_"), not i.startswith("est_4_")))
                    if ids:
                        seq.append(ids[0])
                color = "#" + (r.get("route_color") or "888888").strip().lstrip("#")
                for sid in seq:
                    sp = stops[sid]
                    o = stations.setdefault(sid, {"name": sp["stop_name"].strip(), "lon": round(float(sp["stop_lon"]), 5),
                                                  "lat": round(float(sp["stop_lat"]), 5), "lines": []})
                    if short0 not in o["lines"]:
                        o["lines"].append(short0)
                pts = [[round(float(stops[x]["stop_lon"]), 5), round(float(stops[x]["stop_lat"]), 5)] for x in seq]
                print("fallback", short0, len(seq), "de", len(ORDEN[short0]))
                if len(seq) >= 2:
                    lines.append({"mode": mode, "id": short0, "name": (r.get("route_long_name") or "").strip(),
                                  "color": color, "paths": [{"pts": pts, "stops": seq}]})
                continue
            if not cand:
                continue
            k = max(cand, key=lambda c: len(shapes[c]))
            short = (r.get("route_short_name") or rid).strip()
            color = "#" + (r.get("route_color") or "888888").strip().lstrip("#")
            pts = [[round(lo, 5), round(la, 5)] for _, lo, la in sorted(shapes[k])]
            near = []
            for sid, sp in stops.items():
                if (sp.get("location_type") or "0") not in ("1",) and sp.get("parent_station"):
                    continue
                lo, la = float(sp["stop_lon"]), float(sp["stop_lat"])
                if any(abs(lo - x) < 0.0007 and abs(la - y) < 0.0005 for x, y in pts[::2]):
                    near.append(sid)
                    o = stations.setdefault(sid, {"name": sp["stop_name"].strip(), "lon": round(lo, 5), "lat": round(la, 5), "lines": []})
                    if short not in o["lines"]:
                        o["lines"].append(short)
            pts = [[round(a, 5), round(b, 5)] for a, b in rdp([tuple(q) for q in pts])]
            lines.append({"mode": mode, "id": short, "name": (r.get("route_long_name") or "").strip(), "color": color,
                          "paths": [{"pts": pts, "stops": near}], "from_shape": True})
            continue
        short = (r.get("route_short_name") or r.get("route_long_name") or rid).strip()
        color = "#" + (r.get("route_color") or "888888").strip().lstrip("#")
        # recorridos distintos (por dirección): el más largo de cada patrón
        patterns = Counter()
        seqs = {}
        for t in ts:
            seq = tuple(station_of(s) for _, s in sorted(st.get(t["trip_id"], [])))
            if len(seq) < 2:
                continue
            key = frozenset(seq)
            patterns[key] += 1
            if key not in seqs or len(seq) > len(seqs[key][0]):
                seqs[key] = (seq, t.get("shape_id", ""))
        paths, members = [], set()
        for key, _ in patterns.most_common():
            if key <= members:  # ya cubierto (dirección contraria o subtramo)
                continue
            seq, shp = seqs[key]
            members |= set(seq)
            if shp and shapes.get(shp):
                pts = [[round(lo, 5), round(la, 5)] for _, lo, la in sorted(shapes[shp])]
            else:
                pts = [[round(float(stops[s]["stop_lon"]), 5), round(float(stops[s]["stop_lat"]), 5)] for s in seq if s in stops]
            paths.append({"pts": [[round(a, 5), round(b, 5)] for a, b in rdp([tuple(q) for q in pts])], "stops": list(seq)})
        for s in members:
            if s not in stops:
                continue
            o = stations.setdefault(s, {"name": stops[s]["stop_name"].strip(), "lon": round(float(stops[s]["stop_lon"]), 5),
                                        "lat": round(float(stops[s]["stop_lat"]), 5), "lines": []})
            if short not in o["lines"]:
                o["lines"].append(short)
        lines.append({"mode": mode, "id": short, "name": (r.get("route_long_name") or "").strip(), "color": color, "paths": paths})
    return lines, stations


def merge(lines, stations):
    out = {}
    for l in lines:
        o = out.setdefault(l["id"], {"mode": l["mode"], "id": l["id"], "name": l["name"], "color": l["color"], "paths": []})
        for p in l["paths"]:
            sig = frozenset(p["stops"]) if p["stops"] else (tuple(p["pts"][0]), tuple(p["pts"][-1]))
            if not any((frozenset(q["stops"]) if q["stops"] else (tuple(q["pts"][0]), tuple(q["pts"][-1]))) <= sig if isinstance(sig, frozenset) and q["stops"] else False for q in o["paths"]) :
                o["paths"] = [q for q in o["paths"] if not (q["stops"] and isinstance(sig, frozenset) and frozenset(q["stops"]) < sig)]
                o["paths"].append(p)
        if l.get("from_shape"):
            o["from_shape"] = True
    res = list(out.values())
    for o in res:
        if o["mode"] == "cercanias":  # nombre = extremos del recorrido más largo
            longest = max(o["paths"], key=lambda p: len(p["stops"]))
            if longest["stops"]:
                a, b = stations.get(longest["stops"][0]), stations.get(longest["stops"][-1])
                if a and b:
                    o["name"] = f"{a['name']} – {b['name']}"
    return res


def main():
    import os; os.makedirs(os.path.dirname(sys.argv[-1]) or ".", exist_ok=True)
    ml, ms = load(sys.argv[1], "metro")
    cl, cs = load(sys.argv[2], "cercanias")
    ml, cl = merge(ml, ms), merge(cl, cs)
    out = {"source": "Consorcio Regional de Transportes de Madrid · datos abiertos (GTFS)",
           "lines": ml + cl, "stations": {"metro": ms, "cercanias": cs}}
    with open(sys.argv[3], "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("líneas:", [(l["mode"], l["id"], len(l["paths"])) for l in out["lines"]])
    print("estaciones metro:", len(ms), "cercanías:", len(cs))


if __name__ == "__main__":
    main()
