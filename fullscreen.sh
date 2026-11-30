#!/bin/sh
# Pantalla completa para Contador MTG: quita las barras del sistema cambiando
# el título de nuestra ventana (ver xtitle.lua). Usa el luajit de KOReader,
# que es el único intérprete compatible (hard-float) disponible en el Kindle.
APP_ID="com.local.mtglife"
APP_DIR="/mnt/us/mtglife"
LOG="$APP_DIR/wm.log"
LUAJIT="/mnt/us/koreader/luajit"

echo "=== $(date) ===" > "$LOG"
if [ ! -f "$LUAJIT" ]; then
    echo "no encuentro $LUAJIT (hace falta KOReader instalado)" >> "$LOG"
    exit 1
fi
cd /mnt/us/koreader
"$LUAJIT" "$APP_DIR/xtitle.lua" "$APP_ID" "$LOG" >> "$LOG" 2>&1
echo "luajit terminó con código $?" >> "$LOG"
