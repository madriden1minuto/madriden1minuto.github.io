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
            paths.append({"pts": pts, "stops": list(seq)})
        for s in members:
            if s not in stops:
                continue
            o = stations.setdefault(s, {"name": stops[s]["stop_name"].strip(), "lon": round(float(stops[s]["stop_lon"]), 5),
                                        "lat": round(float(stops[s]["stop_lat"]), 5), "lines": []})
            if short not in o["lines"]:
                o["lines"].append(short)
        lines.append({"mode": mode, "id": short, "name": (r.get("route_long_name") or "").strip(), "color": color, "paths": paths})
    return lines, stations


def main():
    import os; os.makedirs(os.path.dirname(sys.argv[-1]) or ".", exist_ok=True)
    ml, ms = load(sys.argv[1], "metro")
    cl, cs = load(sys.argv[2], "cercanias")
    out = {"source": "Consorcio Regional de Transportes de Madrid · datos abiertos (GTFS)",
           "lines": ml + cl, "stations": {"metro": ms, "cercanias": cs}}
    with open(sys.argv[3], "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("líneas:", [(l["mode"], l["id"], len(l["paths"])) for l in out["lines"]])
    print("estaciones metro:", len(ms), "cercanías:", len(cs))


if __name__ == "__main__":
    main()
