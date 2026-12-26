FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /opt/nangman-arcade
RUN git clone https://github.com/Hartwich/Open-Party-Lab.git . && git checkout --detach 94c4d32751bb61507cd78975209ec9e1ec07e5b1 && npm ci
RUN mkdir -p local-games && git clone https://github.com/Hartwich/tap-race.git local-games/tap-race && git -C local-games/tap-race checkout --detach e6e0a49f9cc7b5baec9fb4d0f4dd1b806c5efb6d && git clone https://github.com/Hartwich/light-trails.git local-games/light-trails && git -C local-games/light-trails checkout --detach 631c878dccc9d2a6c9b7545aebb8ee02aca0200a
RUN git clone https://github.com/Hartwich/zeichnen-und-erraten.git local-games/zeichnen-und-erraten && git -C local-games/zeichnen-und-erraten checkout --detach 4a87022e25a15683e0d72408e46604bfa84882a7
RUN git clone https://github.com/Hartwich/air-hockey.git local-games/air-hockey && git -C local-games/air-hockey checkout --detach 4b73ea95367a8320a1526b25712f805a6c1f45bf && git clone https://github.com/Hartwich/drift-racer.git local-games/drift-racer && git -C local-games/drift-racer checkout --detach 7f9f361f5f5a56024436dd97a6e1179fb82429ba
RUN git clone https://github.com/Hartwich/flatterfluff.git local-games/flatterfluff && git -C local-games/flatterfluff checkout --detach aa35f3487ad758f223c2d9b8c8ef78252d79ecd6
RUN git clone https://github.com/Hartwich/chaos-kommando.git local-games/chaos-kommando && git -C local-games/chaos-kommando checkout --detach eb565c09a2d74249b1b4045fff035c71a242dd72
RUN git init /opt/openwii && git -C /opt/openwii remote add origin https://github.com/pattssun/OpenWii.git && git -C /opt/openwii fetch --depth 1 origin 9a01d7350047fe997caa59f7b634e062e9e65c5b && git -C /opt/openwii checkout --detach FETCH_HEAD && cd /opt/openwii && npm ci --omit=dev --ignore-scripts --no-audit --no-fund
RUN git init /opt/kaleydo && git -C /opt/kaleydo remote add origin https://github.com/veersaraf/kaleydo-world.git && git -C /opt/kaleydo fetch --depth 1 origin 012630d4ea9697926c0cfa31f63ee50e6b5a011f && git -C /opt/kaleydo checkout --detach FETCH_HEAD && cd /opt/kaleydo && npm ci --ignore-scripts --no-audit --no-fund
COPY arcade/patch-derby.mjs arcade/derbyRelay.ts /tmp/nangman/
COPY arcade/patch-fruit.mjs arcade/fruitRelay.ts /tmp/nangman/
COPY arcade/patch-small-match.mjs /tmp/nangman/
COPY arcade/admin.ts arcade/patch-security.mjs arcade/patch-korean.mjs arcade/patch-capacity.mjs arcade/patch-dashboard.mjs arcade/dashboard.css arcade/patch-drawing.mjs /tmp/nangman/
COPY arcade/patch-controller-qa.mjs arcade/patch-party-energy.mjs /tmp/nangman/
COPY arcade/install-timing.mjs /tmp/nangman/
COPY arcade/timing/ /tmp/nangman/timing/
COPY arcade/install-choice.mjs arcade/patch-brand.mjs /tmp/nangman/
COPY arcade/choice/ /tmp/nangman/choice/
COPY arcade/install-grid.mjs arcade/patch-grid.mjs /tmp/nangman/
COPY arcade/grid/ /tmp/nangman/grid/
COPY arcade/bingo/ /tmp/nangman/bingo/
COPY arcade/install-action.mjs arcade/patch-action.mjs /tmp/nangman/
COPY arcade/action/ /tmp/nangman/action/
COPY arcade/nangmanBrand.ts apps/host/src/app/nangmanBrand.ts
COPY arcade/nangmanCues.ts apps/host/src/app/nangmanCues.ts
COPY arcade/nangmanHarmony.ts apps/host/src/app/nangmanHarmony.ts
COPY public/nangman/logo-mark-20261010.svg apps/host/public/brand/logo.svg
COPY public/nangman/icons/chaecine.png public/nangman/icons/nangmanpage.png public/nangman/icons/woongto.png public/nangman/icons/life4sec.png apps/host/public/brand/
RUN node /tmp/nangman/install-grid.mjs && node /tmp/nangman/patch-grid.mjs && node /tmp/nangman/install-action.mjs && node /tmp/nangman/patch-action.mjs && node /tmp/nangman/install-choice.mjs && node /tmp/nangman/install-timing.mjs && node /tmp/nangman/patch-security.mjs && node /tmp/nangman/patch-korean.mjs && node /tmp/nangman/patch-drawing.mjs && node /tmp/nangman/patch-capacity.mjs && node /tmp/nangman/patch-dashboard.mjs && node /tmp/nangman/patch-brand.mjs && node /tmp/nangman/patch-controller-qa.mjs && node /tmp/nangman/patch-party-energy.mjs && node /tmp/nangman/patch-small-match.mjs
RUN node /tmp/nangman/patch-fruit.mjs && rm -rf /opt/openwii
RUN node /tmp/nangman/patch-derby.mjs && (cd /opt/kaleydo && npm run typecheck && node scripts/check/run.mjs baseball-game-test baseball-anim-test swing-test && npm run build) && mkdir -p apps/host/public/derby && cp -R /opt/kaleydo/dist/. apps/host/public/derby/ && cp /opt/kaleydo/LICENSE apps/host/public/derby/LICENSE-Kaleydo.txt && rm -f apps/host/public/derby/capture.html && rm -rf /opt/kaleydo
RUN git init /opt/shadow-box && git -C /opt/shadow-box remote add origin https://github.com/teddycitrus/shadow-box.git && git -C /opt/shadow-box fetch --depth 1 origin d23767d9f08f5312ba933381171ed79faabfe55e && git -C /opt/shadow-box checkout --detach FETCH_HEAD && cd /opt/shadow-box && npm ci --ignore-scripts --no-audit --no-fund
COPY arcade/boxingRelay.ts arcade/boxingHost.ts arcade/boxingController.html arcade/boxingMotion.mjs arcade/verify-boxing-motion.mjs arcade/patch-boxing.mjs /tmp/nangman/
RUN node /tmp/nangman/verify-boxing-motion.mjs
RUN node /tmp/nangman/patch-boxing.mjs && (cd /opt/shadow-box && npm test && npx vite build && node scripts/audio-manifest.mjs) && mkdir -p apps/host/public/boxing && cp -R /opt/shadow-box/dist/client/. apps/host/public/boxing/ && cp /opt/shadow-box/LICENSE apps/host/public/boxing/LICENSE-Keyboard-Warrior.txt && rm -rf /opt/shadow-box
RUN npm run build:hosted && chown -R node:node /opt/nangman-arcade
COPY --chown=node:node arcade/start.sh /usr/local/bin/nangman-start
RUN chmod 755 /usr/local/bin/nangman-start
USER node
ENV NODE_ENV=production PORT=3000 HOST=0.0.0.0 OPEN_PARTY_LAB_WEB_ROOT=artifacts/hosted/web
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["/usr/local/bin/nangman-start"]
