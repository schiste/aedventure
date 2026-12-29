#!/usr/bin/env python3
"""Build a compact exterior land-cover interpretation and public place index.

Run after expedition-compile and expedition-districts, using the same offline
source cache. This does not change a movement, terrain or visibility mask.
"""

import argparse
from collections import Counter, defaultdict
import csv
import gzip
import json
from math import dist
from pathlib import Path
import runpy
from uuid import UUID

import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree

HERE = Path(__file__).resolve().parent
SURVEY = runpy.run_path(str(HERE / "expedition-districts.py"))
A = SURVEY["ATLAS"]
OUT = A["OUT"] / "ecology.geo.gz"
WEST, NORTH, WIDTH, HEIGHT = -145, -84, 242, 140
MAGIC = b"AECO001\n"
# A wetland here is not a navigable crossing. CORINE rivers are omitted:
# the OSM lines already decide where to place a river. The separately
# surveyed shoreline owns estuaries and open sea. Omit unsupported classes
# such as glaciers and rice, which some blended edge colours resemble.
HABITATS = (
    "unclassified",
    "crops",
    "pasture",
    "broadleaf",
    "conifer",
    "mixed",
    "scrub",
    "orchard",
    "vineyard",
    "settlement",
    "industrial",
    "exposed",
    "marsh",
    "lake",
    "tidal",
    "park",
)
LAND_USE = np.array(
    [
        9,
        9,
        10,
        10,
        10,
        10,
        11,
        11,
        11,
        15,
        15,  # built areas and public green spaces
        1,
        1,
        0,
        8,
        7,
        0,
        2,
        1,
        1,
        1,
        2,  # agricultural
        3,
        4,
        5,
        2,
        6,
        6,
        6,
        11,
        11,
        11,
        0,
        0,  # woods, heath, sand and rock
        12,
        12,
        12,
        12,
        14,  # wetlands
        0,
        13,
        0,
        0,
        0,  # standing inland water only
    ],
    dtype=np.uint8,
)


def coordinates(scale):
    # All samples are at cell centres. Never reset a crop at a hex edge.
    x = (WEST + (np.arange(WIDTH * scale) + 0.5) / scale) * A["PITCH"]
    y = (NORTH + (np.arange(HEIGHT * scale) + 0.5) / scale) * A["PITCH"]
    return A["mercator"](*A["lonlat"](x, y))


def habitats(cache):
    # Interpret the rendered legend conservatively. Only confident,
    # non-transparent pixel colours contribute a positive observation.
    legend = Image.open(cache / "legend.png").convert("RGB")
    palette = np.array([legend.getpixel((26, y)) for y in A["SWATCH"]])
    assert len(set(map(tuple, palette))) == 44
    assert tuple(palette[14]) == (230, 128, 0)
    colours = cKDTree(palette)
    view = np.asarray(Image.open(cache / "cover.png").convert("RGBA"))
    assert view.shape == (2304, 3968, 4)
    west, south = np.rint(A["mercator"](-5.3, 46.015))
    east, north = np.rint(A["mercator"](4.36, 49.78))
    x, y = coordinates(8)
    u = np.floor((x - west) * view.shape[1] / (east - west)).astype(int)
    v = np.floor((north - y) * view.shape[0] / (north - south)).astype(int)
    domain = (
        (u[None, :] >= 0)
        & (u[None, :] < view.shape[1])
        & (v[:, None] >= 0)
        & (v[:, None] < view.shape[0])
    )
    pixels = view[
        np.clip(v, 0, view.shape[0] - 1)[:, None], np.clip(u, 0, view.shape[1] - 1)[None, :]
    ]
    error, label = colours.query(pixels[:, :, :3])
    output = LAND_USE[label]
    # Orange antialiased farmland is especially liable to resemble orchard.
    # Require a closer match for tiny, isolated or regionally rare classes.
    strict = np.isin(output, [6, 7, 11, 13, 14, 15])
    uncertain = error > np.where(strict, 6, 12)
    visible = domain & (pixels[:, :, 3] >= 180)
    output[uncertain | ~visible] = 0
    # Fill ambiguous edge pixels only when the immediate vicinity has
    # a clear majority in a broad, dry cover. Never infer a new lake or town.
    empty = visible & uncertain
    for kind in (1, 2, 3, 4, 5):
        neighbours = ndimage.convolve(
            (output == kind).astype(np.uint8), np.ones((3, 3), dtype=np.uint8), mode="constant"
        )
        output[empty & (neighbours >= 5)] = kind
    return output


def relief(cache):
    dem = np.block(
        [
            [np.asarray(Image.open(cache / f"terrain-{x}-{y}.tif")) for x in (31, 32)]
            for y in (21, 22)
        ]
    )
    assert dem.shape == (1024, 1024)
    x, y = coordinates(2)
    extent = 20037508.342789244
    u = (1 + x / extent) * 16384 - 31 * 512 - 0.5
    v = (1 - y / extent) * 16384 - 21 * 512 - 0.5
    assert 0 <= u.min() and u.max() < 1023 and 0 <= v.min() and v.max() < 1023
    grid = ndimage.map_coordinates(
        dem.astype(float), np.broadcast_arrays(v[:, None], u[None, :]), order=1
    )
    # Offshore bathymetry must never produce a huge artificial coastal cliff.
    grid = np.maximum(grid, 0)
    assert 180 < grid.max() < 2000
    # Relative light on slopes facing northwest, deliberately exaggerated.
    # The source pixels are too coarse for local heights or access rules.
    dy, dx = np.gradient(ndimage.gaussian_filter(grid, 0.65))
    return np.clip(np.round(8 + (2 * dx + dy) / 8), 1, 15).astype(np.uint8)


def excluded(i):
    q, r = A["position"](i)
    return max(abs(q), abs(r), abs(q + r)) <= 6 or i in DISTRICTS


DISTRICTS = {i for i, *_ in A["read"](SURVEY["BASE"]["MASKS"])}
RANK = (
    "music_venue",
    "theatre",
    "cinema",
    "gallery",
    "museum",
    "archaeological_site",
    "library",
    "attraction",
)


def venues(cache, atlas, grid):
    # Use a single public place per 3 km cell, retaining the ministry ID.
    # Reject generic captions and shared coordinates that would imply false
    # precision. Keep all personal fields, address lines and descriptions out.
    first = defaultdict(list)
    for i, x, y, label, *_ in atlas["places"]:
        first[i].append((A["folded"](label), x, y))
    candidates = defaultdict(list)
    repeated = Counter()
    with (cache / "culture.csv").open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream, delimiter=";"):
            kind = SURVEY["culture_kind"](row)
            if (
                not kind
                or row["coordonnees_geographiques_lieu"]
                == row["coordonnees_geographiques_commune_lieu"]
            ):
                continue
            x, y = map(round, A["xy"](float(row["longitude"]), float(row["latitude"])))
            i = A["cell"](x, y)
            if i is None or not grid[4 * i] or excluded(i):
                continue
            repeated[x, y] += 1
            # Two registry captions embed line-breaking hints. Lose the
            # discretionary hyphen or zero-width wrap without altering the
            # visible name, so it matches the recorder's printed register.
            raw = row["nom_usuel_du_lieu"] or row["nom_du_lieu"]
            name = " ".join(raw.replace("\u00ad", "").replace("\u200b", "").split())
            simple = A["folded"](name)
            if (
                not name
                or len(name) > 59
                or "@" in name
                or "://" in name
                or simple
                in {
                    "conservatoire",
                    "archivesmunicipales",
                    "bibliotheque",
                    "theatre",
                    "mediatheque",
                    "bibliothequemunicipale",
                    "mediathequemunicipale",
                    "cinema",
                    "musee",
                    "archivesdepartementales",
                    "eglise",
                    "chapelle",
                    "chateau",
                    "salledesfetes",
                }
            ):
                continue
            if any(simple == other or dist((x, y), (a, b)) < 55 for other, a, b in first[i]):
                continue
            # A public monument is not automatically a church.
            if kind == "attraction":
                if simple.startswith(
                    ("eglise", "chapelle", "cathedrale", "basilique", "abbaye", "collegiale")
                ):
                    kind = "church"
                elif simple.startswith(("chateau", "fort", "remparts", "donjon")):
                    kind = "castle"
                elif simple.startswith(("parc", "jardin")):
                    kind = "garden"
            rank = RANK.index(kind) if kind in RANK else len(RANK)
            candidates[i].append((rank, name, x, y, kind, str(UUID(row["id"]))))
    selected = []
    for i, options in sorted(candidates.items()):
        best = min((v for v in options if repeated[v[2], v[3]] == 1), default=None)
        if best:
            _, name, x, y, kind, key = best
            selected.append([i, x, y, name, kind, key])
    return selected


def music_sites(cache, places, destination):
    """Public geographic references only. The authored story lives elsewhere."""
    names = {row["code"]: row["nom"] for row in A["read"](cache / "communes.json")}
    towns = {}
    with (cache / "culture.csv").open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream, delimiter=";"):
            towns[row["id"]] = names.get(row["code_commune"], row["commune"].title())
    records = [
        {"id": i, "name": label, "city": towns[key], "x": x, "y": y, "source": key}
        for i, x, y, label, kind, key in places
        if kind == "music_venue"
    ]
    assert len(records) == 83
    destination.write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")


def pack(values):
    flat = values.ravel()
    return ((flat[::2] << 4) | flat[1::2]).tobytes()


def unpack(data, scale):
    raw = np.frombuffer(data, dtype=np.uint8)
    return np.column_stack((raw >> 4, raw & 15)).reshape(HEIGHT * scale, WIDTH * scale)


def verify(data, atlas, grid):
    n = len(MAGIC)
    assert data[:n] == MAGIC
    end = n + HEIGHT * WIDTH * 8 * 8 // 2
    terrain = unpack(data[n:end], 8)
    n = end
    end += HEIGHT * WIDTH * 2 * 2 // 2
    relief = unpack(data[n:end], 2)
    assert 0 < relief.min() < 8 < relief.max()
    points = json.loads(data[end:])
    assert points == sorted(points) and len({p[0] for p in points}) == len(points)
    cells = {place[0] for place in atlas["places"]}
    registered = {p[0] for p in points}
    for i, x, y, name, kind, key in points:
        assert A["cell"](x, y) == i and not excluded(i) and grid[4 * i]
        assert name and kind and str(UUID(key)) == key
    # Measure coverage over the interior only. Cell corners deliberately
    # receive less weight than the actual centre.
    sample = np.array([A["centre"](i) for i in range(A["N"]) if grid[4 * i] and not excluded(i)])
    dx, dy = A["samples"]()
    u = np.floor((sample[:, 0, None] + dx[None, :]) / 375 - WEST * 8).astype(int)
    v = np.floor((sample[:, 1, None] + dy[None, :]) / 375 - NORTH * 8).astype(int)
    assert (
        0 <= u.min() and u.max() < terrain.shape[1] and 0 <= v.min() and v.max() < terrain.shape[0]
    )
    values = terrain[v, u]
    print(
        "Habitat samples", dict(zip(HABITATS, map(int, np.bincount(terrain.ravel())), strict=True))
    )
    print(
        "Outer dry cells excluding districts",
        len(sample),
        "classified",
        int(np.any(values > 0, axis=1).sum()),
        "multiple covers",
        int(np.sum(np.sum([np.any(values == k, axis=1) for k in range(1, 16)], axis=0) > 1)),
    )
    print(
        "Venues", len(points), "first names", len(registered - cells), Counter(p[4] for p in points)
    )
    assert len(points) > 1500 and len(points) < 3000
    assert np.mean(np.any(values > 0, axis=1)) > 0.95
    assert np.all(np.bincount(terrain.ravel()) > 10)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path, nargs="?")
    parser.add_argument("--check", action="store_true")
    parser.add_argument(
        "--music-sites", type=Path, help="Export the music venue references as JSON"
    )
    args = parser.parse_args()
    atlas = A["decode_atlas"]((A["OUT"] / "atlas.geo.gz").read_bytes())
    grid = A["GRID"].read_bytes()
    if not args.cache:
        if args.music_sites:
            parser.error("--music-sites requires the source cache")
        if not args.check:
            parser.error("Pass CACHE to rebuild or --check to verify")
        data = gzip.decompress(OUT.read_bytes())
        verify(data, atlas, grid)
        return
    terrain = habitats(args.cache)
    shade = relief(args.cache)
    places = venues(args.cache, atlas, grid)
    data = MAGIC + pack(terrain) + pack(shade) + A["compact"](places)
    verify(data, atlas, grid)
    encoded = gzip.compress(data, compresslevel=9, mtime=0)
    print("Ecology bytes", len(encoded))
    if args.check:
        assert encoded == OUT.read_bytes()
    else:
        OUT.write_bytes(encoded)
    if args.music_sites:
        music_sites(args.cache, places, args.music_sites)


if __name__ == "__main__":
    main()
