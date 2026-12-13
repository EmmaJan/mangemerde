#!/usr/bin/env sh
# Vérifie les règles d'accès sur un Postgres local (sans Supabase).
# Usage : PSQL="psql -h localhost -U postgres" sh supabase/tests/lancer.sh
set -e
cd "$(dirname "$0")"
P=${PSQL:-psql}
$P -q -c 'drop database if exists mangemerde_test' -c 'create database mangemerde_test'
$P -d mangemerde_test -q -v ON_ERROR_STOP=1 -f bouchon-supabase.sql
for f in ../migrations/*.sql; do $P -d mangemerde_test -q -v ON_ERROR_STOP=1 -f "$f"; done
# Les lignes marquées « ERREUR attendue » doivent échouer ; les commentaires donnent les comptes attendus.
$P -d mangemerde_test -f regles.sql
