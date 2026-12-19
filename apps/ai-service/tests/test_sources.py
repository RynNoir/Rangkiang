from app.ingest import SOURCES_DIR as SOURCES
from app.ingest import parse_source

REQUIRED = {"id", "title", "url", "publisher", "authors", "accessed", "license", "source_type", "verification_status", "text_included"}


def test_every_source_has_provenance_and_starts_unverified():
    files = sorted(SOURCES.glob("*.md"))
    files = [f for f in files if f.name != "README.md"]
    assert files
    for f in files:
        meta, body = parse_source(f)
        assert REQUIRED <= meta.keys(), f.name
        assert meta["id"] == f.stem, f.name
        assert meta["verification_status"] == "unverified", f.name
        assert meta["url"].startswith("https://"), f.name
        assert bool(body.strip()) == meta["text_included"], f.name
