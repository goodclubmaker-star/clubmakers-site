import {readFileSync,writeFileSync} from "node:fs";
function patch(p,a,b){let s=readFileSync(p,"utf8");if(s.split(a).length!==2)throw Error("Grid anchor "+p);writeFileSync(p,s.replace(a,b))}
const root="apps/controller/src/controller-ui/layouts/";
patch(root+"models.ts","export interface ChoiceItemModel {\n","export interface ChoiceItemModel {\n  backgroundColor?: string;\n  ariaLabel?: string;\n");
patch(root+"models.ts","export interface ChoiceLayoutModel {\n","export interface ChoiceLayoutModel {\n  gridColumns?: number;\n");
patch(root+"ChoiceLayout.tsx",'<div style={{ display: "grid", gap: 10 }}>','<div style={{ display: "grid", gap: 10, gridTemplateColumns: model.gridColumns ? "repeat("+model.gridColumns+", minmax(0, 1fr))" : undefined }}>');
patch(root+"ChoiceLayout.tsx","            onClick={choice.onSelect}","            aria-label={choice.ariaLabel}\n            onClick={choice.onSelect}");
patch(root+"ChoiceLayout.tsx",'              background: "color-mix(in srgb, var(--surface) 68%, transparent)",','              background: choice.backgroundColor ?? "color-mix(in srgb, var(--surface) 68%, transparent)",');
patch(root+"ChoiceLayout.tsx",'              textAlign: "left",','              textAlign: model.gridColumns ? "center" : "left",\n              minHeight: model.gridColumns === 5 ? 44 : model.gridColumns ? 58 : undefined,\n              touchAction: "manipulation",');
patch(root+"ChoiceLayout.tsx",'              padding: "12px 14px",','              padding: model.gridColumns ? "8px 2px" : "12px 14px",');
patch(root+"ChoiceLayout.tsx",'              opacity: model.disabled || choice.disabled ? 0.55 : 1','              opacity: model.gridColumns ? (choice.disabled ? 0.25 : 1) : model.disabled || choice.disabled ? 0.55 : 1');
