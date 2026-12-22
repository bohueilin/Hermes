# FleetLab City viewer refresh · December 13, 2026

## Why the viewer changes

An early tap on City atlas or Read the recorded result used to disappear while
the browser waited for the application module. The viewer now uses native links
for section changes. When the module starts it reads the selected fragment.
On WebKit an early tap can leave the heading above the screen. The viewer
now reveals it while respecting a later focus choice. The district road
selector uses block layout so long option names stay within a narrow panel.

## Provenance

This derives a new original viewer from the [November 8 base](FLEETLAB_CITY_BASE_REFRESH_2026-11-08.md).
The release recipe brands the frozen viewer separately. Its final generation
identifier differs from the original manifest and inventory digests below.

| Digest | November 8 | December 13 |
|---|---|---|
| Original manifest | `621e32ee90385fc73a026b42ea2afff1f6e4fb89e09b0b2efb061c9a37ffad7a` | `da65b726d85cf1e1770cdfba595979e4a79019afb0143e6f8ee2cc83e6591ecc` |
| Original inventory | `1d76e6af7628fe030db02de2817907f63cb4f3ada4ef00d2871b983d44c4ef63` | `c360f55a72e620bd5f75d5add9a15b7baade6e9a5dd04c8d327a4966ff9227d8` |

| File | Previous bytes | New bytes | New SHA-256 |
|---|---:|---:|---|
| `app.mjs` | 17,506 | 18,562 | `edc12ae87593353e9914a9471b9a098f3201f34dd9831a931af4971ad830c78e` |
| `app.mjs.gz` | 6,330 | 6,751 | `216b747ed5eb67d408238ef3570574d58dc09a689e71af8f071426f75da91ef3` |
| `index.html` | 34,000 | 34,103 | `4cfbca9b972c26d46eb6fa0a3b6a77191103860de7262a93d585a31079a0eab2` |
| `index.html.gz` | 11,257 | 11,283 | `7441460eda653efbb27d0d95d513e1a0fa57da03969b2f4a48fe0fc0dbbe131a` |
| `style.css` | 45,711 | 45,742 | `3255732d24de2037f2f9687ac2afbbacfe25b743174e54c2aec808fbfefb57a4` |
| `style.css.gz` | 10,470 | 10,510 | `7e432e14b6247410a0f26d54b00acefe5b2b50626afc44224b7347f58cc9a264` |

The six viewer files and their updated manifest add 1,677 bytes overall.
Two independent derivations produced identical inventories. All 4,939
remaining files match, including all 4,888 data files. No simulation
runs, source data, qualification decisions or study results changed.

## Reproduce

Save the following script outside the checkout. From the repository root,
use CPython 3.11.15 with `python -B refresh.py --source <November-original> --out <new-directory>`.
Use a separate, absent output directory. The script verifies the original,
regenerates the gzip files and permits only the listed changes.

```python
#!/usr/bin/env python3
"""Derive a new City base whose presentation files match web/ source; run from the repo root.

Only the files in REFRESHED (and their gzip twins) are replaced. Every other byte, including
all scientific data, must stay identical, and the old manifest digest is recorded.
"""

import argparse
import gzip
import importlib.util
import json
from pathlib import Path

spec = importlib.util.spec_from_file_location(
    "launch", Path("apps/fleetlab-city/tools/prepare-launch.py").resolve()
)
launch = importlib.util.module_from_spec(spec)
spec.loader.exec_module(launch)
WEB = Path("apps/fleetlab-city/web").resolve()
REFRESHED = ("index.html", "app.mjs", "style.css")


def refresh(source, out):
    source, out = Path(source), Path(out)
    if out.exists() or source.resolve() == out.resolve() or source.resolve() in out.resolve().parents:
        raise ValueError("new output must be separate and absent")
    release, before = launch.verify_viewer(source, "original")
    if "hosting_projection" in release or "hosted_presentation" in release:
        raise ValueError("select an original review viewer, not a projected or branded one")
    if before["release.json"]["sha256"] != "621e32ee90385fc73a026b42ea2afff1f6e4fb89e09b0b2efb061c9a37ffad7a":
        raise ValueError("incorrect November original")
    launch.safe_copy(source, out, before)
    for name in REFRESHED:
        data = (WEB / name).read_bytes()
        (out / name).write_bytes(data)
        # Same producer as the original generation's gzip twins (Python gzip, fixed mtime).
        (out / (name + ".gz")).write_bytes(gzip.compress(data, mtime=0))
    release["presentation_refresh_of"] = before["release.json"]["sha256"]
    release["files"] = {k: v for k, v in launch.inventory(out).items() if k != "release.json"}
    launch.write_json(out / "release.json", release)
    launch.verify_viewer(out, "refreshed original")
    allowed = {n for name in REFRESHED for n in (name, name + ".gz")}
    if set(release["files"]) != set(before) - {"release.json"} or any(
        before[k] != v for k, v in release["files"].items() if k not in allowed
    ):
        raise ValueError("refresh changed more than the presentation files")
    if launch.inventory(source) != before:
        raise ValueError("source viewer mutated")
    return {"source_manifest": before["release.json"]["sha256"],
            "manifest": launch.sha_file(out / "release.json")}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    print(json.dumps(refresh(**vars(parser.parse_args())), indent=2))
```
