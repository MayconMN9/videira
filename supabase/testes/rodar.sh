#!/usr/bin/env bash
# Testa as migrations, o seed e as regras de acesso num Postgres comum (sem Supabase).
# Uso: PGHOST=/tmp/pgteste PGPORT=54329 supabase/testes/rodar.sh
set -euo pipefail
cd "$(dirname "$0")/.."
P="psql -U ${PGUSER:-postgres} -v ON_ERROR_STOP=1 -q -X"
$P -c "drop database if exists videira_teste" >/dev/null
$P -c "create database videira_teste" >/dev/null
for f in testes/00_supabase_simulado.sql migrations/*.sql seed.sql; do
  $P -d videira_teste -f "$f" >/dev/null
done
$P -d videira_teste -f testes/regras.sql
echo "Banco e regras: tudo certo."
