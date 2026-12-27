#!/usr/bin/env python3
"""Retrieve the raw OSM snapshot used to build the Touraine landscape.

Run python3 scripts/fetch-touraine.py OUTPUT_DIR with an empty scratch directory.
Existing files are validated and reused. No network request is made by the game.
Each output remains a complete, unmodified Overpass JSON response, including
the replication timestamp, OSM identifiers and tags. Area and line layers carry
full geometry. Named landmarks use node coordinates or way bounding-box centres.
"""

import argparse
import json
from pathlib import Path
import subprocess
import time

BOUNDS = "47.30,0.16,47.685,0.765"  # south, west, north, east
HOST = "https://overpass-api.de/api/interpreter"
REQUESTS = {
    "water": (("way", "rel"), ('"natural"="water"', '"waterway"="riverbank"', '"landuse"="reservoir"')),
    "waterways": (("way",), ('"waterway"~"^(river|stream|canal)$"',)),
    "farms": (("way", "rel"), ('"landuse"~"^(farmland|meadow|orchard)$"',)),
    "lanes": (("way",), ('"highway"~"^(unclassified|residential|living_street)$"',)),
    "roads": (("way",), ('"highway"~"^(motorway|trunk|primary|secondary|tertiary)$"',)),
    "vineyards": (("way", "rel"), ('"landuse"="vineyard"',)),
    "residential": (("way", "rel"), ('"landuse"="residential"',)),
    "woods": (("way", "rel"), ('"landuse"="forest"', '"natural"="wood"')),
    "landmarks": (("node", "way"), (
        '"amenity"="place_of_worship"',
        '"historic"~"^(castle|ruins|archaeological_site|church|abbey|monastery|fort|fortification|'
        'city_gate|citywalls|tower|bridge|aqueduct|industrial|mill|windmill|watermill|wayside_shrine|'
        'wayside_cross|boundary_stone|lavoir|wash_house)$"',
        '"tourism"~"^(attraction|museum)$"',
        '"man_made"~"^(watermill|windmill|tower)$"',
        '"natural"~"^(cave_entrance|spring)$"',
        '"bridge:material"~"^(stone|masonry)$"',
        '"man_made"="bridge"]["material"~"^(stone|masonry)$"',
        '"bridge"]["material"~"^(stone|masonry)$"',
        '"place"~"^(city|town|village|hamlet)$"',
    )),
}

LANDMARK_FILTER = (
    '["name"]["access"!~"^(private|no|residents)$"]'
    '["building"!~"^(house|detached|semidetached_house|terrace|apartments|residential|'
    'farm|villa|bungalow|cabin|hut)$"]'
    '["place"!="isolated_dwelling"]["man_made"!="farm"]["tourism"!="guest_house"]'
    '["historic"!~"^(house|manor|memorial|tomb|grave)$"][!"memorial"][!"person"]'
)


def query(layer):
    kinds, filters = REQUESTS[layer]
    selectors = "".join(f"{kind}[{test}];" for kind in kinds for test in filters)
    region = f"[out:json][timeout:90][bbox:{BOUNDS}];({selectors});"
    if layer == "landmarks":
        return region + f"nwr._{LANDMARK_FILTER};out center;"
    return region + "out geom;"


def check(path):
    with path.open(encoding="utf-8") as file:
        data = json.load(file)
    if data.get("remark") or not data.get("elements"):
        raise ValueError(f"{path}: {data.get('remark') or 'no elements'}")
    for item in data["elements"]:
        if path.stem == "landmarks":
            point = item if item["type"] == "node" else item.get("center", {})
            if not item.get("tags", {}).get("name") or not {"lat", "lon"} <= point.keys():
                raise ValueError(f"{path}: incomplete landmark {item['type']} {item['id']}")
            continue
        for way in item.get("members", [item]):
            if way["type"] == "way" and (not way.get("geometry") or None in way["geometry"]):
                raise ValueError(f"{path}: incomplete geometry in {item['type']} {item['id']}")
    return data["osm3s"]["timestamp_osm_base"], len(data["elements"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--layer", action="append", choices=REQUESTS)
    args = parser.parse_args()
    args.directory.mkdir(parents=True, exist_ok=True)
    fetched = False
    for layer in args.layer or REQUESTS:
        path = args.directory / f"{layer}.json"
        if path.exists():
            stamp, count = check(path)
        else:
            if fetched:
                time.sleep(3)
            print(f"Fetching {layer}…", flush=True)
            partial = path.with_suffix(".part")
            subprocess.run([
                "curl", "--fail", "--silent", "--show-error", "--location", "--compressed",
                "--max-time", "120", "--user-agent", "Aedventure offline map (github.com/schiste/aedventure)",
                "--get", HOST, "--data-urlencode", "data=" + query(layer), "--output", str(partial),
            ], check=True)
            stamp, count = check(partial)
            partial.replace(path)
            fetched = True
        print(f"{path}: {stamp} · {count} elements", flush=True)


if __name__ == "__main__":
    main()
