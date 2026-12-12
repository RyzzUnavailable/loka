#!/bin/sh
# Satu-satunya bagian yang jalan sebagai root: volume baru dimiliki root,
# jadi hak tulisnya diberikan ke user node. Server tetap jalan sebagai node.
set -e

chown -R node:node /data
exec runuser -u node -- "$@"
