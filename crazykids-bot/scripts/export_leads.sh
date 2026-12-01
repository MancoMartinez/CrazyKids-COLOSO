#!/usr/bin/env bash
# Exporta todos los leads a CSV desde Fly.io
# Uso: ./scripts/export_leads.sh

set -euo pipefail

mkdir -p exports
FECHA=$(date +%Y%m%d)
DESTINO="exports/leads_${FECHA}.csv"

echo "==> Exportando leads a CSV..."
fly ssh console --app crazykids-bot --command \
  "sqlite3 -csv -header /data/leads.db 'SELECT telefono,nombre,tipo_negocio,tipo_tienda,presupuesto,ciudad,estado,etapa_crm,responsable,created_at FROM leads ORDER BY created_at DESC;'" \
  > "$DESTINO"

echo "==> Exportado a $DESTINO"
