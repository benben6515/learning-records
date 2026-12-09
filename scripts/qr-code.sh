#!/bin/bash
[ -z "$1" ] && { echo "usage: ./qr.sh <text-or-url>" >&2; exit 1; }
qrencode -t ANSIUTF8 "$1"
