#!/bin/sh
set -eu
# Explicit origin prevents QR codes pointing to an inaccessible Docker IP.
: "${PUBLIC_CONTROLLER_ORIGIN:?Set PUBLIC_CONTROLLER_ORIGIN to the browser-accessible URL ending in /controller}"
node --input-type=module -e 'const u=new URL(process.env.PUBLIC_CONTROLLER_ORIGIN); if(!["http:","https:"].includes(u.protocol)||u.pathname.replace(/\/$/,"")!=="/controller"||u.username||u.password||u.search||u.hash) throw Error("Invalid controller origin")'
: "${NANGMAN_ADMIN_SECRET:?Set a random admin secret of at least 32 characters}"
[ "${#NANGMAN_ADMIN_SECRET}" -ge 32 ] || exit 1
node --input-type=module -e 'const u=new URL(process.env.PUBLIC_CONTROLLER_ORIGIN); if(u.protocol!=="https:"&&process.env.NANGMAN_ALLOW_INSECURE_LAN!=="1") throw Error("HTTPS required outside explicit LAN testing")'
exec node apps/server/dist/main.js
