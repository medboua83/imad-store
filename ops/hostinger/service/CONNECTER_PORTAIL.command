#!/bin/sh
umask 077
set -eu
cd /Volumes/DATA/Backups/Boutiques/outil
export IMB_KEYCHAIN_HELPER="$PWD"
unset PYTHONPATH PYTHONHOME
echo 'Portail opérateur · Gardez DATA et la connexion Hostinger ouverts. Arrêtez avec Ctrl+C avant de débrancher DATA.'
exec /usr/bin/python3 -E -s -B ops/hostinger/service/connector.py
