#!/usr/bin/env python3
"""Download the western atlas survey once. Separate from gameplay and compilation.

python3 scripts/expedition-fetch.py /path/to/empty-cache
Keep that directory to reproduce the dated survey. No private API key needed.
"""

import argparse
import json
import math
import subprocess
import time
from pathlib import Path
from urllib.parse import quote, urlencode

BOUNDS = "(46.015,-5.30,49.78,4.36)"
AGENT = "Aedventure/1.0 (https://aedventure.packedmuffin64.chatgpt.site)"


def mercator(lon, lat):
    return round(lon * 20037508.342789244 / 180), round(
        6378137 * math.asinh(math.tan(math.radians(lat)))
    )


def osm(query):
    return "https://overpass-api.de/api/interpreter?data=" + quote(
        "[out:json][timeout:120];" + query
    )


DISTRICTS = {
    "west": (26526, 25847, 23639, 26014, 16891, 18137, 22486, 22251),
    "coast": (25517, 21664, 22375, 14180, 11362, 11615, 2775, 5155),
    "east": (13610, 19140, 10026, 9312, 32782, 27553, 5884, 3280),
}


def local_queries(cells=None):
    # Tight bounds around the first six contiguous sites and six isolated
    # stops. Four queries cover all twelve, without an Overpass call per cell.
    boxes = (
        "(47.38048,0.59767,47.43683,0.81895)",
        "(47.40383,0.97616,47.43683,1.01816)",
        "(47.31045,1.05584,47.34345,1.09784)",
        "(47.31045,0.49807,47.34345,0.54007)",
        "(47.24043,0.43831,47.27343,0.48031)",
        "(47.14705,0.23910,47.18005,0.28110)",
        "(47.24043,-0.07962,47.27343,-0.03762)",
    )
    if cells:
        boxes = []
        for i in cells:
            row, col = divmod(i, 240)
            r = row - 96
            x, y = 3000 * (col - 144 + (r % 2) / 2), 1500 * math.sqrt(3) * r
            lat = 47.4436697 + (4500 * math.sqrt(3) - y) / 111300
            lon = 0.4991485 + (x - 4500) / 75300
            # The Beauval zoo is in the adjoining western hex, not in
            # Saint-Aignan. Include both to locate the approach precisely.
            west = lon - 0.021 - (3000 / 75300 if i == 25847 else 0)
            boxes.append(f"({lat - 0.0165:.5f},{west:.5f},{lat + 0.0165:.5f},{lon + 0.021:.5f})")

    def query(*selectors):
        return osm(
            "("
            + "".join(selector + box + ";" for box in boxes for selector in selectors)
            + ");out geom;"
        )

    selected = (
        "place_of_worship|townhall|theatre|cinema|arts_centre|library|marketplace|fountain|"
        "music_venue|public_bath|ruins|monastery|castle|church|fort|fortification|archaeological_site|"
        "bridge|city_gate|lighthouse|abbey|mill|aqueduct|tower|lavoir|wash_house|watermill|"
        "windmill|industrial|citywalls|station|water_tower|museum|attraction|viewpoint|gallery|"
        "spring|cave_entrance"
    )
    if cells:
        selected += "|zoo"
    return {
        "site-cover.json": query(
            'wr["landuse"~"^(vineyard|orchard|forest|farmland|meadow|residential|industrial)$"]',
            'wr["natural"="wood"]',
        ),
        "site-water.json": query(
            'wr["natural"="water"]',
            'wr["waterway"="riverbank"]',
            'wr["landuse"="reservoir"]',
            *(['way["natural"="coastline"]'] if cells else []),
        ),
        "site-roads.json": query(
            'way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|'
            'residential|living_street|pedestrian)$"]["area"!="yes"]'
        ),
        "site-places.json": query(
            'nwr[~"^(amenity|historic|railway|man_made|tourism|natural)$"'
            f'~"^({selected})$"]["name"]["access"!~"^(private|no|residents)$"]'
        ),
    }


def district_sources():
    culture = "https://ministere-culture.s3.sbg.io.cloud.ovh.net/BASE_DES_LIEUX/"
    files = {"culture.csv": culture + "base_des_lieux_culturels_ouverts.csv"}
    for group, cells in DISTRICTS.items():
        for name, url in local_queries(cells).items():
            files[name.replace("site-", f"site-{group}-")] = url
    bounds = "(48.61766,-1.53380,48.65066,-1.49180)"
    coast = [
        'wr["natural"~"^(wetland|sand|mud|beach)$"]',
        'way["bridge"]["highway"]',
        'nwr["public_transport"]',
        'nwr["tourism"]["name"]',
        'nwr["waterway"="dam"]',
    ]
    files["site-tide.json"] = osm(
        "(" + "".join(sel + bounds + ";" for sel in coast) + ");out geom;"
    )
    return files


def sources():
    wd = (
        "SELECT DISTINCT ?code ?place ?coord WHERE {?place wdt:P31 wd:Q484170 . "
        "?place wdt:P374 ?code . ?place wdt:P625 ?coord . FILTER (REGEX(?code,"
        '"^(14|16|17|18|19|22|23|27|28|29|35|36|37|41|44|45|49|50|53|56|58|60|61|72|75|76|77|78|79|85|86|87|89|91|92|93|94|95)"))}'
    )
    cover = dict(
        SERVICE="WMS",
        VERSION="1.3.0",
        REQUEST="GetMap",
        LAYERS="LANDCOVER.CLC18_FR",
        STYLES="",
        CRS="EPSG:3857",
        BBOX=",".join(map(str, mercator(-5.3, 46.015) + mercator(4.36, 49.78))),
        WIDTH=3968,
        HEIGHT=2304,
        FORMAT="image/png",
        TRANSPARENT="TRUE",
    )
    hist = (
        "castle|ruins|monastery|fort|fortification|archaeological_site|bridge|city_gate|"
        "lighthouse|tomb|abbey|mill|aqueduct"
    )
    return {
        "communes.json": "https://geo.api.gouv.fr/communes?fields=nom,code,population,centre,departement,region",
        "qids.json": "https://query.wikidata.org/sparql?"
        + urlencode({"query": wd, "format": "json"}),
        "land.zip": "https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_land.zip",
        "cover.png": "https://data.geopf.fr/wms-r/wms?" + urlencode(cover),
        "legend.png": "https://data.geopf.fr/annexes/ressources/legendes/CLC_FR.png",
        **{
            f"terrain-{x}-{y}.tif": f"https://s3.amazonaws.com/elevation-tiles-prod/geotiff/6/{x}/{y}.tif"
            for x in (31, 32)
            for y in (21, 22)
        },
        "osm-places.json": osm(
            'node["place"~"^(city|town|village)$"]["name"]' + BOUNDS + ";out body;"
        ),
        "osm-landmarks.json": osm(
            f'nwr["historic"~"^({hist})$"]["name"]["wikidata"]' + BOUNDS + ";out center;"
        ),
        "osm-rivers.json": osm('way["waterway"~"^(river|canal)$"]["name"]' + BOUNDS + ";out geom;"),
        **local_queries(),
        "osm-roads.json": osm(
            'way["highway"~"^(motorway|trunk|primary)$"]' + BOUNDS + ";out geom;"
        ),
    }


def fetch(cache, districts=False):
    cache.mkdir(parents=True, exist_ok=True)
    for name, url in (district_sources() if districts else sources()).items():
        target = cache / name
        if target.is_file():
            print("Cached", name, flush=True)
            continue
        pending = target.with_suffix(target.suffix + ".part")
        # Overpass is a shared service. Sequential requests, no automatic retries.
        print("Downloading", name, flush=True)
        subprocess.run(
            [
                "curl",
                "-fsSL",
                "--compressed",
                "--connect-timeout",
                "20",
                "--max-time",
                "180",
                "--max-filesize",
                "200000000",
                "-A",
                AGENT,
                url,
                "-o",
                str(pending),
            ],
            check=True,
        )
        if name.startswith(("osm-", "site-")):
            with pending.open() as stream:
                data = json.load(stream)
            if data.get("remark") or not data.get("elements"):
                raise ValueError(f"{name}: {data.get('remark', 'empty Overpass response')}")
            del data
            time.sleep(8)
        pending.rename(target)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument(
        "--districts", action="store_true", help="Fetch the additional 500 m surveys only"
    )
    args = parser.parse_args()
    fetch(args.cache, args.districts)
