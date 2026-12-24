# Woreda names for field locations

Zinab sends a selected point to its own server to find the administrative area that contains it. A map preview waits until movement pauses. The lookup uses the bundled boundaries, so it needs no external reverse geocoder. A map pin or GPS point keeps its original latitude and longitude for weather. Selecting a search result retains its place name and full address.

## Coverage and limits

The source is [Ethiopia subnational administrative boundaries, COD-AB](https://data.humdata.org/dataset/cod-ab-eth), supplied by the Central Statistics Agency (CSA) and Regional Bureau of Finance and Economic Development (BoFED), via HDX. The 18 December 2026 distribution contains 1,148 mapped level-three areas, including sub-cities. Names in this layer are in English. Interface labels follow the selected language. A location within a district does not establish the exact village, kebele, land ownership or current legal boundary.

A missing polygon, an ambiguous boundary or a lookup failure leaves the district unavailable. Dawe Serer and Quarsadula are omitted from the published geometry. Use location details to check the actual pin. Saved fields from earlier versions resolve against the current layer when selected again.

## Rebuild and verify

Download the [GeoJSON archive](https://data.humdata.org/dataset/cb58fa1f-687d-4cac-81a7-655ab1efb2d0/resource/8fb9ee8c-d775-4ec5-8ee1-aa77b3f5b439/download/eth_admin_boundaries.geojson.zip). Run the following from the repository root with Python 3 and the project dependencies installed.

```sh
python scripts/build-woredas.py path/to/eth_admin_boundaries.geojson.zip
npm test
```

The script checks the source archive digest, retains the administrative names and polygon rings, rounds coordinates to six decimal places and stores bounding boxes and coordinate differences as compressed JSON. The server reads `data/woredas.json.gz` on first lookup. Include it in deployment artifacts. When updating the source, check coverage, tests, attribution and any changes to the licensing terms before updating the pinned digest.

## Attribution

The adapted data is provided under [Creative Commons Attribution 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/). The source requests the following disclaimer.

> The boundaries and names shown and the designations used on this data do not imply official endorsement or acceptance by the United Nations. Reference to ‘contested areas’ are understood within the context of the Pretoria Agreement [Article 10, 2022].
