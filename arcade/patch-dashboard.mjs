// Original Nangman UI; existing server-backed catalog, QR and score.
import {readFileSync,writeFileSync} from "node:fs";
const root="apps/host/src/shell/";
function patch(file,pairs){const path=root+file;let s=readFileSync(path,"utf8");for(const [a,b] of pairs){if(s.split(a).length!==2)throw Error("Dashboard anchor: "+file+" "+a.slice(0,90));s=s.replace(a,b)}writeFileSync(path,s)}
patch("hostShell.ts",[
 ['<span class="opl-brand">OPL</span>','<span class="opl-brand">NA</span><strong class="na-brand-title">낭만오락실</strong>'],
 ['<span class="opl-dock-spacer"></span>','<span class="opl-dock-spacer"></span><div class="na-header-room" data-section="room"></div>'],
 ['      <div data-section="room"></div>','      <h2 class="na-ranking-title">종합 순위</h2>'],
 ['<h1 class="opl-title" data-section="title"></h1>','<div class="na-heading"><h1 class="opl-title" data-section="title"></h1><span class="na-count" data-section="game-count"></span></div>'],
 ['    kicker: query("kicker"),','    kicker: query("kicker"),\n    gameCount: query("game-count"),'],
 ['    player.selectedCharacterName ?? ""','    player.selectedCharacterName ?? "",\n    String(player.score)'],
 ['      nodes.title.textContent = selected ? selected.displayName : text.shellTitle;','      nodes.title.textContent = selected ? selected.displayName : text.shellTitle;\n      nodes.gameCount.textContent = room.availableGames.length + "개 게임 · 최대 15명";'],
 ['        room.players.length\n      }</span>','        room.players.length\n      } / 15</span>']
]);
patch("shellCatalog.ts",[
 ['function renderTile(game: AvailableGameDto, language: SupportedLanguage): string {','function renderTile(game: AvailableGameDto, language: SupportedLanguage, index: number): string {'],
 ['<span class="opl-tile-art">','<span class="opl-tile-art"><span class="na-tile-number">${String(index+1).padStart(2,"0")}</span>'],
 ['<span class="opl-tile-meta">','<span class="na-tile-description">${escapeHtml(game.description)}</span><span class="opl-tile-meta">'],
 ['options.games.map((game) => renderTile(game, options.language))','options.games.map((game,index) => renderTile(game, options.language,index))']
]);
patch("shellRail.ts",[
 ['      ${badges.join("")}','      <strong class="na-player-score">${player.score}점</strong>\n      ${badges.join("")}'],
 ['return options.players.map((player) => renderPlayer(player, options)).join("");','return [...options.players].sort((a,b)=>b.score-a.score||a.joinedAt-b.joinedAt).map((player) => renderPlayer(player, options)).join("");']
]);
const css=readFileSync("/tmp/nangman/dashboard.css","utf8");
patch("shellStyles.ts",[['style.textContent = css;',"style.textContent = css + "+JSON.stringify("\n"+css)+";"]]);
