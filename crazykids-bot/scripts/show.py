"""Utilitario local: muestra el estado de la DB y previsualiza el mensaje
que se enviaría al vendedor para el último lead capturado.

Uso: python scripts/inspect.py
"""
import pathlib
import sqlite3
import sys
from datetime import datetime, timezone

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from app import message_builder as mb  # noqa: E402
from app.config import get_settings  # noqa: E402


def main() -> None:
    settings = get_settings()
    db_path = settings.database_url.replace("sqlite:///", "").lstrip("./")

    con = sqlite3.connect(db_path)
    con.row_factory = sqlite3.Row

    leads = con.execute(
        "SELECT * FROM leads ORDER BY updated_at DESC"
    ).fetchall()

    print(f"\n=== Leads ({len(leads)}) ===")
    for r in leads:
        print(
            f"  [{r['id']}] {r['telefono']} · paso={r['paso_actual']} · "
            f"estado={r['estado']}\n"
            f"       nombre={r['nombre']!r}  tipo={r['tipo_negocio']!r}\n"
            f"       ppto={r['presupuesto']!r}  ciudad={r['ciudad']!r}\n"
            f"       creado={r['created_at']}  actualizado={r['updated_at']}"
        )

    dedup = con.execute(
        "SELECT COUNT(*) AS n FROM processed_messages"
    ).fetchone()["n"]
    print(f"\n=== Mensajes ya procesados (dedup): {dedup} ===")

    print(f"\n=== Preview resumen al vendedor ({settings.vendor_phone}) ===")
    if not leads:
        print("  (sin leads todavía)")
        return

    last = leads[0]
    payload = mb.vendor_lead_summary(
        settings.vendor_phone,
        nombre=last["nombre"] or "—",
        telefono=last["telefono"],
        tipo_negocio=last["tipo_negocio"] or "—",
        presupuesto=last["presupuesto"] or "—",
        ciudad=last["ciudad"] or "—",
        timestamp=datetime.now(timezone.utc),
    )
    print()
    print(payload["text"]["body"])


if __name__ == "__main__":
    main()
