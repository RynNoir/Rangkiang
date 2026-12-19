"""Record a cultural validator's decision on a catalogue expression (PRD 15: no validation claim without a real validator).

This is the only code path that can make an expression 'verified'. Record only decisions a named person
(guru senior, akademisi, praktisi budaya, ninik mamak) actually made after reading the expression and its source.

Usage (from apps/ai-service, with KNOWLEDGE_DATABASE_URL set):
    .venv/bin/python -m app.validate list [--status unverified] [--type petatah_petitih] [--limit 50]
    .venv/bin/python -m app.validate decide <id> verified|rejected|needs_revision --validator "Nama" --role "Peran" [--notes "..."]
"""

import argparse
import sys
from typing import Literal

import psycopg

from app.config import get_settings

Decision = Literal["verified", "rejected", "needs_revision"]
_STATUS = {"verified": "verified", "rejected": "rejected", "needs_revision": "unverified"}


def record_decision(
    conn: psycopg.Connection, expression_id: int, decision: Decision, validator: str, role: str, notes: str | None = None
) -> int:
    """Store the decision and apply it to the expression. Returns the validation record id. Caller owns the transaction."""
    if decision not in _STATUS:
        raise ValueError(f"unknown decision: {decision}")
    if conn.execute("SELECT 1 FROM knowledge.cultural_expressions WHERE id = %s", (expression_id,)).fetchone() is None:
        raise LookupError(f"expression {expression_id} does not exist")
    validation_id = conn.execute(
        """INSERT INTO knowledge.validation_records (target_type, target_id, validator_name, validator_role, decision, notes)
           VALUES ('expression', %s, %s, %s, %s, %s) RETURNING id""",
        (str(expression_id), validator.strip(), role.strip(), decision, (notes or "").strip() or None),
    ).fetchone()[0]
    conn.execute(
        "UPDATE knowledge.cultural_expressions SET verification_status = %s, validation_id = %s WHERE id = %s",
        (_STATUS[decision], validation_id, expression_id),
    )
    return validation_id


_LIST_SQL = """
SELECT e.id, e.expression_type, e.verification_status, e.text, d.title, r.page, r.pdf_page
FROM knowledge.cultural_expressions e
LEFT JOIN LATERAL (
    SELECT document_id, page, pdf_page FROM knowledge.source_references WHERE expression_id = e.id ORDER BY id LIMIT 1
) r ON true
LEFT JOIN knowledge.documents d ON d.id = r.document_id
WHERE e.verification_status = %(s)s AND (%(t)s::text IS NULL OR e.expression_type = %(t)s)
ORDER BY e.id
LIMIT %(n)s
"""


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m app.validate")
    sub = parser.add_subparsers(dest="command", required=True)
    ls = sub.add_parser("list", help="show catalogue expressions with their source")
    ls.add_argument("--status", default="unverified", choices=["unverified", "verified", "rejected"])
    ls.add_argument("--type", choices=["petatah_petitih", "pantun", "pasambahan", "other"])
    ls.add_argument("--limit", type=int, default=50)
    dc = sub.add_parser("decide", help="record a real validator's decision")
    dc.add_argument("id", type=int)
    dc.add_argument("decision", choices=list(_STATUS))
    dc.add_argument("--validator", required=True, help="full name of the person who validated")
    dc.add_argument("--role", required=True, help="e.g. guru senior BAM, akademisi, praktisi budaya")
    dc.add_argument("--notes")
    args = parser.parse_args(argv)

    url = get_settings().knowledge_database_url.get_secret_value()
    if not url:
        print("KNOWLEDGE_DATABASE_URL is not set", file=sys.stderr)
        return 1
    with psycopg.connect(url) as conn:
        if args.command == "list":
            for id_, kind, status, text, title, page, pdf_page in conn.execute(
                _LIST_SQL, {"s": args.status, "t": args.type, "n": args.limit}
            ):
                where = f"hlm. {page}" if page is not None else f"pdf hlm. {pdf_page}" if pdf_page is not None else "tanpa halaman"
                print(f"[{id_}] {kind} {status} | {title} ({where})\n    {text}")
            return 0
        try:
            vid = record_decision(conn, args.id, args.decision, args.validator, args.role, args.notes)
        except (LookupError, psycopg.errors.CheckViolation) as exc:
            conn.rollback()
            print(f"not recorded: {exc}", file=sys.stderr)
            return 1
        print(f"expression {args.id}: {args.decision} (validation record {vid})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
