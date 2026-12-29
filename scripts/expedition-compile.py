#!/usr/bin/env python3
"""Build a western French 3 km survey, with no network or game dependencies.

See docs/expedition-geography.md for sources, assumptions and replay steps.
"""

import argparse
import base64
from collections import Counter, defaultdict
import gzip
import json
from math import dist, sqrt
from pathlib import Path
import re
import subprocess
import unicodedata

import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
import shapely as geo

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "apps/add-rpg/public/expedition"
GRID = ROOT / "packages/add-content/src/content/expedition-grid.bin"
WIDTH = 240
HEIGHT = 160
N = WIDTH * HEIGHT
PITCH = 3000
ROW = PITCH * sqrt(3) / 2
ORIGIN_LAT, ORIGIN_LON = 47.4436697, 0.4991485
METRES_EAST, METRES_NORTH = 75300, 111300
AXES = ((1, 0), (0, 1), (-1, 1), (-1, 0), (0, -1), (1, -1))
# Match the rectangle of odd-r rows and retain complete lines up to its edge.
WINDOW = geo.box(-145 * PITCH, -97 * ROW, 96.5 * PITCH, 64 * ROW)
QID = re.compile(r"^Q[1-9]\d*$")
SEA, FIELD, WOOD, URBAN, HILL, MARSH, COAST, VINE = range(8)
KINDS = ("sea", "open", "forest", "settlement", "hill", "wetland", "coast", "vineyard")


def xy(lon, lat):
    return (
        (lon - ORIGIN_LON) * METRES_EAST + 1.5 * PITCH,
        (ORIGIN_LAT - lat) * METRES_NORTH + 3 * ROW,
    )


def lonlat(x, y):
    return (ORIGIN_LON + (x - 1.5 * PITCH) / METRES_EAST, ORIGIN_LAT - (y - 3 * ROW) / METRES_NORTH)


def position(i):
    r, col = divmod(i, WIDTH)
    r -= 96
    return (col - 144 - r // 2, r)


def index(q, r):
    col = q + r // 2 + 144
    if 0 <= col < WIDTH and -96 <= r < HEIGHT - 96:
        return (r + 96) * WIDTH + col
    return None


def centre(i):
    q, r = position(i)
    return (q + r / 2) * PITCH, r * ROW


def cell(x, y):
    # Round each cube axis, then fix the largest error. Never let a point
    # outside the rectangle wrap into the next row.
    v = y / ROW
    u = x / PITCH - v / 2
    w = -u - v
    q, r, s = round(u), round(v), round(w)
    a, b, c = abs(u - q), abs(v - r), abs(w - s)
    if a > b and a > c:
        q = -r - s
    elif b > c:
        r = -q - s
    return index(q, r)


def read(path):
    with path.open(encoding="utf-8") as stream:
        return json.load(stream)


def osm(cache, dataset, stamps):
    data = read(cache / f"osm-{dataset}.json")
    if data.get("remark") or not data.get("elements"):
        raise ValueError(f"Incomplete Overpass response in {dataset}")
    stamps[dataset] = data["osm3s"]["timestamp_osm_base"]
    return data["elements"]


def folded(s):
    return "".join(
        c for c in unicodedata.normalize("NFKD", s.lower().replace("œ", "oe")) if c.isalnum()
    )


def known_places(cache, stamps):
    # An INSEE code alone can refer to an abolished commune. Require a live
    # registry entry, the same name and close coordinates at each join.
    centres = defaultdict(list)
    for row in read(cache / "communes.json"):
        if row.get("centre"):
            centres[folded(row["nom"])].append((xy(*row["centre"]["coordinates"]), row))
    wikidata = defaultdict(list)
    for match in read(cache / "qids.json")["results"]["bindings"]:
        qid = match["place"]["value"].split("/")[-1]
        point = re.fullmatch(r"Point\(([-.\d]+) ([-.\d]+)\)", match["coord"]["value"])
        if point and QID.fullmatch(qid):
            wikidata[match["code"]["value"]].append((xy(*map(float, point.groups())), qid))

    places = []
    matches = Counter()
    seen = set()
    for source in ("places", "landmarks"):
        for obj in osm(cache, source, stamps):
            tags = obj["tags"]
            if tags.get("access") in ("no", "private", "customers", "permit", "residents"):
                continue
            if tags.get("building") in (
                "house",
                "residential",
                "apartments",
                "detached",
                "hut",
                "cabin",
                "bungalow",
                "semidetached_house",
                "terrace",
                "farm",
                "villa",
            ):
                continue
            point = obj.get("center", obj)
            x, y = (round(k) for k in xy(point["lon"], point["lat"]))
            i = cell(x, y)
            if i is None:
                continue
            name = " ".join(tags["name"].split())
            if not name or len(name) > 122:
                continue
            kind = tags["historic"] if source == "landmarks" else tags["place"]
            # A person's grave marker is not a dungeon or a village label.
            # Only keep the names of collective historic sites.
            if kind == "tomb" and tags.get("landuse") != "cemetery":
                continue
            if source == "landmarks" and folded(name) in {
                "chateau",
                "manoir",
                "ruines",
                "vestiges",
                "abbaye",
                "chapelle",
                "dolmen",
                "menhir",
                "lavoir",
            }:
                continue
            qid = tags.get("wikidata", "")
            if not QID.fullmatch(qid):
                qid = ""
            population = 0
            if source == "places":
                hinted = tags.get("population", "").replace(" ", "")
                if hinted.isdecimal() and len(hinted) <= 8:
                    population = int(hinted)
                near = [
                    (dist((x, y), p), c)
                    for p, c in centres.get(folded(name), [])
                    if dist((x, y), p) < 6000
                ]
                if near:
                    official = min(near, key=lambda pair: pair[0])[1]
                    options = sorted(
                        (dist((x, y), p), code)
                        for p, code in wikidata[official["code"]]
                        if dist((x, y), p) < 4000
                    )
                    if options and (not qid or qid == options[0][1]):
                        qid = options[0][1]
                        matches["checked_wikidata"] += 1
                    if official.get("population"):
                        population = official["population"]
                        matches["checked_insee"] += 1
            key = (i, kind, folded(name))
            if key in seen:
                continue
            seen.add(key)
            places.append([i, x, y, name, qid, kind, population])
    # A town owns its label even if a castle shares the hex. The largest
    # village comes after the named landmarks. Keep the others for inspection.
    rank = {"city": 0, "town": 1, "castle": 2, "abbey": 3, "fort": 4, "monastery": 5, "village": 9}
    places.sort(key=lambda t: (t[0], rank.get(t[5], 6), -t[6], t[3], t[4], t[1], t[2]))
    print("Registry joins", dict(matches), flush=True)
    return places


def land_polygon(cache):
    # Clip several km outside the map, so that no artificial bounding-box
    # edge can be mistaken for an ocean coast.
    data = subprocess.run(
        [
            "ogr2ogr",
            "-f",
            "GeoJSON",
            "-clipsrc",
            "-5.45",
            "45.90",
            "4.5",
            "49.90",
            "/vsistdout/",
            f"/vsizip/{(cache / 'land.zip').resolve()}",
        ],
        check=True,
        capture_output=True,
    )
    shape = geo.union_all(geo.get_parts(geo.from_geojson(data.stdout)))
    land = geo.transform(shape, xy, interleaved=False)
    geo.prepare(land)
    return land


# Top-to-bottom swatches in the official CLC18_FR legend. Agricultural,
# woodland and built classes remain distinct from marsh and inland water.
SWATCH = (
    28,
    48,
    86,
    133,
    163,
    186,
    208,
    229,
    251,
    272,
    301,
    339,
    378,
    408,
    429,
    452,
    473,
    510,
    557,
    597,
    652,
    699,
    720,
    740,
    762,
    785,
    810,
    828,
    858,
    887,
    909,
    930,
    952,
    973,
    995,
    1015,
    1036,
    1055,
    1075,
    1095,
    1115,
    1136,
    1157,
    1177,
)
COVER = np.array(
    [URBAN] * 11
    + [FIELD] * 3
    + [VINE]
    + [FIELD] * 7
    + [WOOD] * 3
    + [FIELD] * 3
    + [WOOD]
    + [COAST, HILL, FIELD, FIELD, HILL]
    + [MARSH] * 8
    + [COAST, SEA],
    dtype=np.uint8,
)


def mercator(lon, lat):
    return (lon * 20037508.342789244 / 180, 6378137 * np.arcsinh(np.tan(np.deg2rad(lat))))


def samples():
    # 127 uniformly spaced observation points per cell. They fit inside
    # the six sides even where the diagonal slice is shortest.
    pts = []
    for r in range(-6, 7):
        for q in range(-6, 7):
            if max(abs(q), abs(r), abs(q + r)) <= 6:
                pts.append(((q + r / 2) * 225, r * 225 * sqrt(3) / 2))
    return np.array(pts).T


def cover(cache, land, names):
    legend = Image.open(cache / "legend.png").convert("RGB")
    palette = np.array([legend.getpixel((26, y)) for y in SWATCH])
    if len(set(map(tuple, palette))) != 44 or tuple(palette[14]) != (230, 128, 0):
        raise ValueError("The provider changed the CLC legend. Recheck the class mapping.")
    colours = cKDTree(palette)
    raster = np.asarray(Image.open(cache / "cover.png").convert("RGBA"))
    if raster.shape != (2304, 3968, 4):
        raise ValueError("Expected the 2018 Geoportail CLC bounding box")
    # 512px global Web Mercator z6 elevation tiles. Sample the GeoTIFFs in
    # native coordinates. Heights here are only used for broad relief.
    dem = np.block(
        [
            [np.asarray(Image.open(cache / f"terrain-{x}-{y}.tif")) for x in (31, 32)]
            for y in (21, 22)
        ]
    )
    if dem.shape != (1024, 1024):
        raise ValueError("Elevation tiles must be 512 square")
    x0, y0 = np.rint(mercator(-5.3, 46.015))
    x1, y1 = np.rint(mercator(4.36, 49.78))
    mx, my = samples()
    terrain = np.zeros(N, dtype=np.uint8)
    for start in range(0, N, 1200):
        stop = min(start + 1200, N)
        cx, cy = np.array([centre(i) for i in range(start, stop)]).T
        x, y = cx[:, None] + mx, cy[:, None] + my
        dry = geo.contains_xy(land, x, y)
        lon, lat = lonlat(x, y)
        u, v = mercator(lon, lat)
        ix = np.floor((u - x0) * raster.shape[1] / (x1 - x0)).astype(int)
        iy = np.floor((y1 - v) * raster.shape[0] / (y1 - y0)).astype(int)
        inside = (ix >= 0) & (ix < raster.shape[1]) & (iy >= 0) & (iy < raster.shape[0])
        pixels = raster[np.clip(iy, 0, 2303), np.clip(ix, 0, 3967)]
        # Ignore heavily blended edge colours. The source is cartographic,
        # not a raw classification raster. Set thresholds on confident pixels.
        error, label = colours.query(pixels[:, :, :3])
        valid = inside & dry & (pixels[:, :, 3] >= 180) & (error < 50)
        types = COVER[label]
        norm = np.maximum(20, valid.sum(axis=1))

        def share(kind):
            return ((types == kind) & valid).sum(axis=1) / norm

        scale = 20037508.342789244
        gx = np.floor((1 + u / scale) * 16384).astype(int) - 31 * 512
        gy = np.floor((1 - v / scale) * 16384).astype(int) - 21 * 512
        elevation = dem[gy, gx]
        if (elevation == -32768).any():
            raise ValueError("Missing elevation sample")
        hills = (elevation.mean(axis=1) >= 225) | (np.ptp(elevation, axis=1) >= 85)
        landmass = dry.mean(axis=1)
        result = np.full(stop - start, FIELD, dtype=np.uint8)
        result[hills] = HILL
        result[share(WOOD) >= 0.36] = WOOD
        result[share(VINE) >= 0.12] = VINE
        result[share(MARSH) >= 0.12] = MARSH
        result[share(URBAN) >= 0.19] = URBAN
        result[(landmass < 0.90) | (share(COAST) >= 0.15)] = COAST
        result[landmass < 0.25] = SEA
        terrain[start:stop] = result
    for i, _, _, _, _, kind, population in names:
        if terrain[i] == SEA:
            # Small inhabited islands and narrow headlands disappear on
            # Natural Earth's overview. Their OSM position takes priority.
            terrain[i] = COAST
        if kind in ("city", "town") and population >= 6500 and terrain[i] != COAST:
            terrain[i] = URBAN
    return terrain


def paths(shape, tolerance):
    # Merge only by shared vertices, then simplify once. The paths in the
    # downloadable survey are exactly the ones used to mark crossing edges.
    result = []
    for path in geo.get_parts(
        geo.simplify(geo.line_merge(shape), tolerance, preserve_topology=False)
    ):
        if path.geom_type != "LineString":
            continue
        coords = []
        prev = None
        for x, y in path.coords:
            p = (round(x / 25) * 25, round(y / 25) * 25)
            if p != prev:
                coords.extend(p)
                prev = p
        if len(coords) >= 4:
            result.append(coords)
    return sorted(result)


def ways(cache, stamps, category):
    traces = []
    for way in osm(cache, category, stamps):
        if way.get("tags", {}).get("access") in (
            "no",
            "private",
            "customers",
            "permit",
            "residents",
        ):
            continue
        p = [xy(node["lon"], node["lat"]) for node in way["geometry"]]
        if len(p) >= 2:
            traces.append(p)
    # OSM ways are already split at changes in tags and names. Merging
    # road segments at exact endpoints leaves junctions untouched.
    merged = geo.line_merge(geo.MultiLineString(traces))
    del traces
    lines = paths(geo.clip_by_rect(merged, *WINDOW.bounds), 75 if category == "roads" else 65)
    if category == "roads":
        # Tiny approaches and roundabout pieces account for almost half
        # of all traces. Omit only those contained in one hex. A detailed
        # local survey supplies the actual street outlines at 500 m.
        def keep(line):
            if len(line) > 4 or dist(line[:2], line[2:]) >= 100:
                return True
            return cell(*line[:2]) != cell(*line[2:])

        lines = [p for p in lines if keep(p)]
    return lines


def edges(lines, terrain):
    # Subdivide long segments to catch each intermediate cell. A mark says
    # a real feature crosses the shared edge, never that two ways connect
    # at a bridge or that it is possible to cross water on foot.
    masks = bytearray(N)
    for line in lines:
        x, y = line[:2]
        prev = cell(x, y)
        for tx, ty in zip(line[2::2], line[3::2]):
            dx, dy = tx - x, ty - y
            n = int(max(abs(dx), abs(dy)) // 100) + 1
            for j in range(1, n + 1):
                cur = cell(x + dx * j / n, y + dy * j / n)
                if cur == prev:
                    continue
                if (
                    cur is not None
                    and prev is not None
                    and terrain[cur] != SEA
                    and terrain[prev] != SEA
                ):
                    a, b = position(prev)
                    c, d = position(cur)
                    bit = AXES.index((c - a, d - b))
                    masks[prev] |= 1 << bit
                    masks[cur] |= 1 << ((bit + 3) % 6)
                prev = cur
            x, y = tx, ty
    return masks


def binary_grid(terrain, places, roads, rivers):
    data = np.zeros((N, 4), dtype=np.uint8)
    data[:, 0] = terrain
    data[:, 1] = edges(roads, terrain)
    data[:, 2] = edges(rivers, terrain)
    for i, _, _, _, _, kind, _ in places:
        if data[i, 3] == 0:
            data[i, 3] = {"village": 1, "town": 2, "city": 3}.get(kind, 4)
    return data.tobytes()


def compact(obj):
    return json.dumps(obj, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def compress(obj):
    return gzip.compress(compact(obj), compresslevel=9, mtime=0)


LINES = ("roads", "rivers", "coast")


def decode_atlas(data):
    atlas = json.loads(gzip.decompress(data))
    step = atlas.pop("lineDeltaMetres", None)
    if step is not None:
        if step != 25:
            raise ValueError("Unsupported line step")
        for key in LINES:
            for line in atlas[key]:
                for i, d in enumerate(line):
                    line[i] = d * step + (line[i - 2] if i >= 2 else 0)
    return atlas


def encode_atlas(atlas):
    # Do not quantize during packing. These values already lie on the
    # compiler's fixed 25 m lattice. Preserve every path start and vertex.
    step = 25
    packed = dict(atlas, lineDeltaMetres=step)
    for key in LINES:
        if any(point % step for line in atlas[key] for point in line):
            raise ValueError(f"{key} contains positions outside the survey lattice")
        packed[key] = [
            [(value - (line[i - 2] if i >= 2 else 0)) // step for i, value in enumerate(line)]
            for line in atlas[key]
        ]
    data = compress(packed)
    if compact(decode_atlas(data)) != compact(atlas):
        raise ValueError("Inexact geographic encoding")
    return data


def verify(atlas):
    grid = base64.b64decode(atlas["grid"], validate=True)
    if len(grid) != N * 4:
        raise ValueError("Grid size")
    for q, r in ((-97, -96), (144, -96), (0, -97), (0, 64), (-176, 63), (65, 63)):
        assert index(q, r) is None
    for i in range(N):
        q, r = position(i)
        assert index(q, r) == cell(*centre(i)) == i
        terrain, roads, rivers, prominence = grid[4 * i : 4 * i + 4]
        assert terrain < len(KINDS) and roads < 64 and rivers < 64 and prominence <= 4
        if terrain == SEA:
            assert not (roads or rivers or prominence)
        for direction, (dq, dr) in enumerate(AXES):
            if (roads | rivers) & (1 << direction):
                neighbour = index(q + dq, r + dr)
                assert neighbour is not None
                for field in (1, 2):
                    assert bool(grid[4 * i + field] & (1 << direction)) == bool(
                        grid[4 * neighbour + field] & (1 << ((direction + 3) % 6))
                    )
    names = defaultdict(set)
    categories = defaultdict(set)
    for i, x, y, name, qid, kind, population in atlas["places"]:
        assert cell(x, y) == i and grid[4 * i + 3]
        assert not qid or QID.fullmatch(qid)
        assert name and isinstance(population, int) and population >= 0
        names[name].add(i)
        categories[kind].add(i)
    for town, q, r in [
        ("Pernay", 0, 3),
        ("Tours", 4, 5),
        ("Nantes", -56, 12),
        ("Brest", -105, -37),
        ("Orléans", 45, -17),
        ("Paris", 77, -58),
    ]:
        assert index(q, r) in names[town], town
    for layer in ("roads", "rivers", "coast"):
        lines = atlas[layer]
        assert lines and all(len(line) >= 4 and len(line) % 2 == 0 for line in lines)
    for field, name in ((1, "roads"), (2, "rivers")):
        if edges(atlas[name], grid[::4]) != grid[field::4]:
            raise ValueError(f"{name} disagree with the wrapped edge masks")
    # This is geographical adjacency only. Rust applies the Studio disk,
    # exposure, knowledge and inventory restrictions on the actual route.
    queue = [index(0, 3)]
    seen = set(queue)
    for j in queue:
        q, r = position(j)
        for u, v in AXES:
            i = index(q + u, r + v)
            if i is not None and i not in seen and grid[4 * i] != SEA:
                seen.add(i)
                queue.append(i)
    authored = {i for i, *_ in read(GRID.with_name("horizon-sites.json"))}
    if not authored <= seen:
        raise ValueError(f"Unconnected authored sites: {sorted(authored - seen)}")
    print("Geographically connected", len(seen), "including", len(authored), "authored stops")
    print("Terrain", dict(Counter(KINDS[value] for value in grid[::4])))
    print(
        "Places",
        len(atlas["places"]),
        "in",
        sum(bool(v) for v in grid[3::4]),
        "cells,",
        sum(bool(p[4]) for p in atlas["places"]),
        "QIDs",
    )
    print("Cells per class", dict(sorted((k, len(v)) for k, v in categories.items())))
    for field in (1, 2):
        print(
            ("", "Roads", "Rivers")[field],
            sum(bool(v) for v in grid[field::4]),
            "cells,",
            sum(v.bit_count() for v in grid[field::4]) // 2,
            "crossed edges",
        )
    return grid


def compile_survey(cache):
    stamps = {}
    places = known_places(cache, stamps)
    land = land_polygon(cache)
    terrain = cover(cache, land, places)
    print("Compiling outlines and line work…", flush=True)
    coast = paths(geo.clip_by_rect(geo.boundary(land), *WINDOW.bounds), 100)
    roads = ways(cache, stamps, "roads")
    rivers = ways(cache, stamps, "rivers")
    grid = binary_grid(terrain, places, roads, rivers)
    atlas = {
        "places": places,
        "roads": roads,
        "rivers": rivers,
        "coast": coast,
        "grid": base64.b64encode(grid).decode("ascii"),
    }
    for k, v in atlas.items():
        print(f"{k} {len(v)} records, {len(compress(v)):,} bytes gzip")
    assert grid == verify(atlas)
    data = encode_atlas(atlas)
    print("Bytes", len(data), "OSM timestamps", stamps)
    OUT.mkdir(parents=True, exist_ok=True)
    GRID.write_bytes(grid)
    (OUT / "atlas.geo.gz").write_bytes(data)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path, nargs="?")
    parser.add_argument(
        "--check", action="store_true", help="validate the shipped game data without downloading"
    )
    args = parser.parse_args()
    if args.check:
        data = (OUT / "atlas.geo.gz").read_bytes()
        atlas = decode_atlas(data)
        if gzip.decompress(encode_atlas(atlas)) != gzip.decompress(data):
            raise ValueError("Shipped atlas failed its lossless round trip")
        if verify(atlas) != GRID.read_bytes():
            raise ValueError("Rust and browser data differ")
    elif args.cache:
        compile_survey(args.cache)
    else:
        parser.error("Supply a source cache from scripts/expedition-fetch.py or --check")


if __name__ == "__main__":
    main()
