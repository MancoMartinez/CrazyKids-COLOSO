"""Imprime el contenido de leads.db en la terminal de forma legible.

Uso:
    python scripts/ver_db.py              # tabla leads (resumen)
    python scripts/ver_db.py --full       # todas las columnas
    python scripts/ver_db.py --mensajes   # tabla processed_messages
    python scripts/ver_db.py --sql "SELECT * FROM leads WHERE ciudad='Bogotá'"
"""
import argparse
import sqlite3
import sys
from pathlib import Path

DB_PATH = Path(__file__).parent.parent / "leads.db"


def print_table(rows: list, headers: list[str], title: str) -> None:
    if not rows:
        print(f"\n[{title}] — sin registros\n")
        return

    col_widths = [len(h) for h in headers]
    for row in rows:
        for i, val in enumerate(row):
            col_widths[i] = max(col_widths[i], len(str(val) if val is not None else "—"))

    sep = "+-" + "-+-".join("-" * w for w in col_widths) + "-+"
    header_row = "| " + " | ".join(h.ljust(col_widths[i]) for i, h in enumerate(headers)) + " |"

    print(f"\n{'─' * len(sep)}")
    print(f"  {title}  ({len(rows)} registros)")
    print(f"{'─' * len(sep)}")
    print(sep)
    print(header_row)
    print(sep)
    for row in rows:
        cells = [str(v) if v is not None else "—" for v in row]
        print("| " + " | ".join(cells[i].ljust(col_widths[i]) for i in range(len(headers))) + " |")
    print(sep)
    print()


def leads_resumen(conn: sqlite3.Connection) -> None:
    headers = ["id", "telefono", "nombre", "tipo_negocio", "presupuesto", "ciudad", "estado", "etapa_crm", "paso_actual", "created_at"]
    rows = conn.execute(
        "SELECT id, telefono, nombre, tipo_negocio, presupuesto, ciudad, estado, etapa_crm, paso_actual, created_at FROM leads ORDER BY id"
    ).fetchall()
    print_table(rows, headers, "LEADS (resumen)")


def leads_full(conn: sqlite3.Connection) -> None:
    cur = conn.execute("SELECT * FROM leads ORDER BY id")
    headers = [d[0] for d in cur.description]
    print_table(cur.fetchall(), headers, "LEADS (completo)")


def mensajes(conn: sqlite3.Connection) -> None:
    rows = conn.execute("SELECT wamid, processed_at FROM processed_messages ORDER BY processed_at DESC LIMIT 50").fetchall()
    print_table(rows, ["wamid", "processed_at"], "PROCESSED_MESSAGES (últimos 50)")


def custom_sql(conn: sqlite3.Connection, query: str) -> None:
    cur = conn.execute(query)
    headers = [d[0] for d in cur.description]
    print_table(cur.fetchall(), headers, f"QUERY: {query[:60]}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Ver leads.db en la terminal")
    parser.add_argument("--full", action="store_true", help="Todas las columnas de leads")
    parser.add_argument("--mensajes", action="store_true", help="Tabla processed_messages")
    parser.add_argument("--sql", metavar="QUERY", help="SQL personalizado")
    parser.add_argument("--db", default=str(DB_PATH), help="Ruta al archivo .db")
    args = parser.parse_args()

    db_path = Path(args.db)
    if not db_path.exists():
        print(f"ERROR: No se encontró la base de datos en {db_path}", file=sys.stderr)
        sys.exit(1)

    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row

    try:
        if args.sql:
            custom_sql(conn, args.sql)
        elif args.mensajes:
            mensajes(conn)
        elif args.full:
            leads_full(conn)
        else:
            leads_resumen(conn)
    finally:
        conn.close()


if __name__ == "__main__":
    main()
