#!/usr/bin/env bash
# Descarga una copia de la BD desde Fly.io a ./backups/
# Uso: ./scripts/backup_db.sh

set -euo pipefail

mkdir -p backups
FECHA=$(date +%Y%m%d_%H%M)
DESTINO="backups/leads_${FECHA}.db"

echo "==> Descargando /data/leads.db desde Fly.io..."
fly sftp get /data/leads.db "$DESTINO" --app crazykids-bot

echo "==> Backup guardado en $DESTINO"
echo "    Abrelo con: sqlite3 $DESTINO  o con DB Browser for SQLite"
