import json
from pathlib import Path

SOURCES = Path(__file__).parent.parent / "data" / "sources"
REQUIRED = {"id", "title", "url", "publisher", "authors", "accessed", "license", "source_type", "verification_status", "text_included"}


def front_matter(path: Path) -> tuple[dict, str]:
    _, fm, body = path.read_text().split("---\n", 2)
    return {k: json.loads(v) for k, v in (line.split(": ", 1) for line in fm.strip().splitlines())}, body


def test_every_source_has_provenance_and_starts_unverified():
    files = sorted(SOURCES.glob("*.md"))
    files = [f for f in files if f.name != "README.md"]
    assert files
    for f in files:
        meta, body = front_matter(f)
        assert REQUIRED <= meta.keys(), f.name
        assert meta["id"] == f.stem, f.name
        assert meta["verification_status"] == "unverified", f.name
        assert meta["url"].startswith("https://"), f.name
        assert bool(body.strip()) == meta["text_included"], f.name
