"""Rebuild the Touraine commune labels outside the game.

python3 scripts/fetch-places.py /tmp/touraine
python3 scripts/fetch-places.py /tmp/touraine --replay

The live command saves the Overpass and Wikidata responses for replay.
No network request is made during gameplay. See metadata.json for attribution.
"""

import argparse
import json
from datetime import datetime, timezone
from math import cos, hypot, radians
from pathlib import Path
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen

SOUTH, WEST, NORTH, EAST = 47.30, 0.16, 47.685, 0.765
BOUNDS = "(47.30,0.16,47.685,0.765)"
OVERPASS = "https://overpass-api.de/api/interpreter"
WIKIDATA = "https://www.wikidata.org/w/api.php"
QUERY = (
    '[out:json][timeout:60];rel["boundary"="administrative"]["admin_level"="8"]'
    + BOUNDS
    + '->.communes;(.communes;node(r.communes:"admin_centre");node(r.communes:"label");'
    + 'node["place"~"^(city|town|village)$"]' + BOUNDS + ';);out body;'
)
# Existing REGION_PLACES save order. Their fictional locations and road
# junctions remain distinct from the present-day commune centres.
SITES = [
    "Q1170939", "Q1157580", "Q1136119", "Q671169", "Q693979", "Q527676",
    "Q1157708", "Q288", "Q748742", "Q961984", "Q737461",
]
AGENT = "Aedventure/1.0 (https://aedventure.packedmuffin64.chatgpt.site)"


def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n",
                    encoding="utf-8")


def centres(data):
    """The municipal seat must lie in bounds. A boundary overlap alone is insufficient."""
    if data.get("remark"):
        raise ValueError(data["remark"])
    nodes = {e["id"]: e for e in data["elements"] if e["type"] == "node"}
    places = {}
    for rel in data["elements"]:
        if rel["type"] != "relation":
            continue
        tags = rel["tags"]
        (seat,) = [nodes[m["ref"]] for m in rel["members"]
                   if m["role"] == "admin_centre" and m["type"] == "node"]
        if not (SOUTH <= seat["lat"] <= NORTH and WEST <= seat["lon"] <= EAST):
            continue
        qid = tags["wikidata"]
        if qid in places:
            raise ValueError(f"Duplicated commune {qid}")
        places[qid] = (rel, seat)
    if not set(SITES).issubset(places):
        raise ValueError("A required commune is missing from this extract")
    return places


def verify(entity, rel, seat):
    def values(prop):
        return [s["mainsnak"]["datavalue"]["value"] for s in entity["claims"].get(prop, [])
                if s["rank"] != "deprecated" and "datavalue" in s["mainsnak"]]

    tags = rel["tags"]
    name = entity["labels"]["fr"]["value"]
    code = tags["ref:INSEE"]
    if (name != tags.get("name:fr", tags["name"]) or code not in values("P374")
            or str(rel["id"]) not in values("P402")
            or "Q484170" not in [v["id"] for v in values("P31")]):
        raise ValueError(f"Check French label, INSEE, relation and commune class for {tags['name']}")
    coords = [c for c in values("P625") if c["globe"].endswith("/Q2")]
    if not coords:
        raise ValueError(f"Missing Wikidata Earth coordinate for {name}")

    def metres(c):
        return round(111200 * hypot(seat["lat"] - c["latitude"],
                                    (seat["lon"] - c["longitude"]) * cos(radians(c["latitude"]))))

    nearest = min(coords, key=metres)
    place = dict(name=name, lat=seat["lat"], lon=seat["lon"], qid=entity["id"], osm=rel["id"])
    record = dict(insee=code, node=seat["id"], revision=entity["lastrevid"],
                  wdLat=nearest["latitude"], wdLon=nearest["longitude"], offsetMetres=metres(nearest))
    return place, record


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--replay", action="store_true", help="use only previously saved raw responses")
    args = parser.parse_args()
    out = args.directory
    out.mkdir(parents=True, exist_ok=True)

    def fetch(filename, url):
        path = out / filename
        if args.replay:
            return json.loads(path.read_bytes())
        with urlopen(Request(url, headers={"User-Agent": AGENT}), timeout=90) as response:
            payload = response.read()
        result = json.loads(payload)
        if "error" in result or "remark" in result:
            raise ValueError(result.get("error", result.get("remark")))
        path.write_bytes(payload)
        return result

    data = fetch("places-overpass.json", OVERPASS + "?data=" + quote(QUERY))
    source = centres(data)
    ids = SITES + sorted(set(source) - set(SITES), key=lambda qid: source[qid][0]["id"])
    entities = {}
    for i in range(0, len(ids), 40):
        query = urlencode(dict(action="wbgetentities", format="json", props="claims|labels|info",
                               ids="|".join(ids[i:i+40]), languages="fr"))
        entities.update(fetch(f"wd{i}.json", WIKIDATA + "?" + query)["entities"])
    query = urlencode(dict(action="wbgetentities", format="json", props="sitelinks",
                           ids="|".join(SITES), sitefilter="frwiki"))
    links = fetch("wdlinks.json", WIKIDATA + "?" + query)["entities"]
    places, checks, sites = [], {}, []
    for i, qid in enumerate(ids):
        place, checks[qid] = verify(entities[qid], *source[qid])
        places.append(place)
        if i < len(SITES):
            article = links[qid]["sitelinks"]["frwiki"]["title"].replace(" ", "_")
            sites.append(dict(site=i, index=i, **place, node=checks[qid]["node"],
                              insee=checks[qid]["insee"], article=article))
    metadata = dict(
        bounds=[SOUTH, WEST, NORTH, EAST], count=len(places),
        projection="WGS84 decimal degrees, latitude then longitude",
        meaning="Current commune admin_centre nodes in bounds. Do not move authored game hexes.",
        osm=dict(attribution="© OpenStreetMap contributors", license="ODbL 1.0",
                 url="https://www.openstreetmap.org/copyright",
                 timestamp=data["osm3s"]["timestamp_osm_base"], endpoint=OVERPASS, query=QUERY,
                 fields="lat, lon and osm (boundary relation ID). Node IDs in checks.json."),
        wikidata=dict(attribution="Wikidata", license="CC0",
                      url="https://www.wikidata.org/wiki/Wikidata:Licensing", endpoint=WIKIDATA,
                      fetched=datetime.fromtimestamp((out / "wdlinks.json").stat().st_mtime,
                                                     tz=timezone.utc).isoformat(timespec="seconds"),
                      fields="French name, QID, French Wikipedia title. P31, P374 and P402 matched. "
                             "P625 coordinate and approximate distance to each seat in checks.json."),
        sites="Indices 0 to 10 match REGION_PLACES. Remaining records sorted by OSM relation.",
    )
    write(out / "places.json", places)
    write(out / "site-index.json", [site["index"] for site in sites])
    write(out / "sites.json", sites)
    write(out / "checks.json", checks)
    write(out / "metadata.json", metadata)
    print(f"Verified {len(places)} communes and {len(sites)} site references")


if __name__ == "__main__":
    main()
