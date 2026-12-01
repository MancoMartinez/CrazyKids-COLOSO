#!/bin/bash
# Doble clic para iniciar el demo local de Crazy Kids y abrirlo en el navegador.
cd "$(dirname "$0")" || exit 1
echo "Iniciando el demo de Crazy Kids en http://127.0.0.1:5274 ..."
(sleep 3; open "http://127.0.0.1:5274/#/demo/operations/envivo") &
npm run dev
