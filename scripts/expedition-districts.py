#!/usr/bin/env python3
"""Build the 25 additional 500 m surveys, one compressed file per address.

python3 scripts/expedition-fetch.py --districts CACHE
python3 scripts/expedition-districts.py CACHE
python3 scripts/expedition-districts.py --check

Use the original twelve Loire snapshots from expedition-sites.py unchanged.
"""

import argparse
from collections import Counter, defaultdict
import csv
import gzip
import json
from math import dist, hypot
from pathlib import Path
import runpy
from uuid import UUID

import shapely as geo

HERE = Path(__file__).resolve().parent
BASE = runpy.run_path(str(HERE / "expedition-sites.py"))
HOME, ATLAS = BASE["HOME"], BASE["ATLAS"]
GROUPS = runpy.run_path(str(HERE / "expedition-fetch.py"))["DISTRICTS"]
GROUPS["west"] = (*GROUPS["west"], 25846)
TARGETS = [i for cells in GROUPS.values() for i in cells]
DISTRICTS = BASE["SITES"].parent / "districts"
CANON = {26526: "Q3364778", 25846: "Q3576007", 9312: "Q800627"}


def marine_water(parent, coasts):
    """Orient the clipped shoreline before measuring water area.

    OSM coastline runs with land on the left. The chart's y axis increases
    southwards, so positive cross products identify the marine side. Noding
    with the actual parent preserves islands, mudflats and narrow peninsulas.
    """
    lines = []
    ocean = []
    dry = []
    for coast in coasts:
        if not coast.intersects(parent):
            continue
        lines.append(coast)
        for part in HOME["parts"](coast.intersection(parent), geo.LineString):
            pts = part.coords
            for (x, y), (u, v) in zip(pts, pts[1:]):
                dx, dy = u - x, v - y
                if hypot(dx, dy) < 0.02:
                    continue
                k = 0.05 / hypot(dx, dy)
                ocean.append(((x + u) / 2 - k * dy, (y + v) / 2 + k * dx))
                dry.append(((x + u) / 2 + k * dy, (y + v) / 2 - k * dx))
    if not lines:
        return geo.Polygon()
    network = geo.union_all([parent.exterior, *lines])
    faces = geo.polygonize(geo.get_parts(network))
    wet = []
    for face in geo.get_parts(faces):
        if not parent.contains(geo.point_on_surface(face)) or face.area < 1:
            continue
        sea_side = geo.contains_xy(face, *zip(*ocean)).any()
        land_side = geo.contains_xy(face, *zip(*dry)).any()
        if bool(sea_side) == bool(land_side):
            raise ValueError(f"Unresolved coast at {face.bounds}")
        if sea_side:
            wet.append(face)
    return geo.union_all(wet)


def culture_kind(row):
    # Reuse names and public coordinates only. Personal contact fields,
    # descriptions, photographs, street addresses and closed sites stay out.
    if "ouvert" not in row["accessible_au_public"] or "domestique" in row["types"]:
        return None
    content = row["sous_domaines"]
    for token, kind in [
        ("Archéologie", "archaeological_site"),
        ("Musée", "museum"),
        ("Théâtre", "theatre"),
        ("Bibliothèque", "library"),
        ("Archives", "library"),
        ("Conservatoire", "music_venue"),
        ("Musique", "music_venue"),
        ("Cinéma", "cinema"),
        ("Photographie", "gallery"),
        ("Parc et jardin", "attraction"),
        ("Monument et Architecture", "attraction"),
    ]:
        if token in content:
            return kind
    return None


def culture(cache):
    candidates = defaultdict(list)
    with (cache / "culture.csv").open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream, delimiter=";"):
            kind = culture_kind(row)
            if (
                not kind
                or row["coordonnees_geographiques_lieu"]
                == row["coordonnees_geographiques_commune_lieu"]
            ):
                continue
            x, y = map(round, ATLAS["xy"](float(row["longitude"]), float(row["latitude"])))
            i = ATLAS["cell"](x, y)
            if i not in TARGETS:
                continue
            name = " ".join((row["nom_usuel_du_lieu"] or row["nom_du_lieu"]).split())
            if not name or len(name) > 85 or "@" in name:
                continue
            candidates[i].append((name, kind, x, y, str(UUID(row["id"]))))

    def enrich(i, marks, children):
        sources = []
        repeated = Counter((x, y) for _, _, x, y, _ in candidates[i])
        for name, kind, x, y, key in sorted(candidates[i]):
            if repeated[x, y] > 1:
                continue
            if any(
                ATLAS["folded"](name) == ATLAS["folded"](label)
                or dist((x, y), (a, b)) < (145 if kind == tag else 45)
                for _, a, b, label, tag, _ in marks
            ):
                continue
            j = BASE["section"](children, geo.Point(x, y))
            sources.append([len(marks), key])
            marks.append([j, x, y, name, kind, ""])
        return sources

    return enrich


def tidal_flats(cache):
    # One low-tide illustration. Subtract only explicitly mapped intertidal
    # ground from the sea. Rivers and permanent standing water still win.
    tide = BASE["read"](cache, "tide")
    flats = [
        o
        for o in tide
        if o["tags"].get("wetland") == "tidalflat" and o["tags"].get("tidal") == "yes"
    ]
    parent, _ = BASE["layout"](11615)
    converted = HOME["polygons"](flats, parent)
    if converted.is_empty:
        raise ValueError("Check the intertidal survey at the Mont")
    return converted


def verify(pages):
    masks = BASE["verify"](pages, TARGETS)
    total = 0
    for i, _, viable in masks:
        page = pages[str(i)]
        for idx, key in page["culture"]:
            assert str(UUID(key)) == key and not page["places"][idx][5]
            total += 1
        if i in CANON:
            landmark = next(v for v in page["places"] if v[5] == CANON[i])
            print(i, landmark, "reachable", landmark[0] in viable)
            assert landmark[0] in viable
    print("Cultural registry additions", total)
    return masks


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path, nargs="?")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    pages = {}
    if args.check:
        for i in TARGETS:
            data = json.loads(gzip.decompress((DISTRICTS / f"{i}.geo.gz").read_bytes()))
            assert set(data) == {str(i)}
            pages.update(data)
    elif args.cache:
        official = culture(args.cache)
        for name, cells in GROUPS.items():
            flats = tidal_flats(args.cache) if name == "coast" else None
            pages.update(
                BASE["survey"](args.cache, cells, name + "-", marine_water, official, flats)
            )
    else:
        parser.error("Supply a source cache from expedition-fetch.py --districts or --check")
    masks = verify(pages)
    files = {i: ATLAS["compress"]({i: page}) for i, page in pages.items()}
    cost = sum(len(blob) for blob in files.values())
    print(
        "Extra district files",
        len(files),
        cost,
        "bytes total, largest",
        max(map(len, files.values())),
    )
    if cost > 1_500_000:
        raise ValueError("Check geometry size before shipping new district files")
    if args.check:
        stored = ATLAS["read"](BASE["MASKS"])
        assert [row for row in stored if row[0] in TARGETS] == masks
        assert set(row[0] for row in stored) == set(TARGETS + BASE["TARGETS"])
    else:
        DISTRICTS.mkdir(parents=True, exist_ok=True)
        for i, blob in files.items():
            (DISTRICTS / f"{i}.geo.gz").write_bytes(blob)
        BASE["write_masks"](masks)


if __name__ == "__main__":
    main()
