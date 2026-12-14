#!/bin/sh
set -eu
# Explicit origin prevents QR codes pointing to an inaccessible Docker IP.
# Render preview only: derive the HTTPS origin from the platform-provided URL.
# An explicitly configured origin takes precedence (e.g. a later custom domain).
if [ -z "${PUBLIC_CONTROLLER_ORIGIN:-}" ] && [ "${NANGMAN_RENDER_TEST:-}" = "1" ]; then
  : "${RENDER_EXTERNAL_URL:?Render public HTTPS URL is required}"
  PUBLIC_CONTROLLER_ORIGIN="$(node --input-type=module -e 'const u=new URL(process.env.RENDER_EXTERNAL_URL); if(u.protocol!=="https:"||!u.hostname.endsWith(".onrender.com")||u.port||u.username||u.password||u.search||u.hash||u.pathname!=="/") throw Error("Invalid Render preview URL"); console.log(u.origin+"/controller")')"
  export PUBLIC_CONTROLLER_ORIGIN
fi
: "${PUBLIC_CONTROLLER_ORIGIN:?Set PUBLIC_CONTROLLER_ORIGIN to the browser-accessible URL ending in /controller}"
node --input-type=module -e 'const u=new URL(process.env.PUBLIC_CONTROLLER_ORIGIN); if(!["http:","https:"].includes(u.protocol)||u.pathname.replace(/\/$/,"")!=="/controller"||u.username||u.password||u.search||u.hash) throw Error("Invalid controller origin")'
: "${NANGMAN_ADMIN_SECRET:?Set a random admin secret of at least 32 characters}"
[ "${#NANGMAN_ADMIN_SECRET}" -ge 32 ] || exit 1
node --input-type=module -e 'const u=new URL(process.env.PUBLIC_CONTROLLER_ORIGIN); if(u.protocol!=="https:"&&process.env.NANGMAN_ALLOW_INSECURE_LAN!=="1") throw Error("HTTPS required outside explicit LAN testing")'
exec node apps/server/dist/main.js
