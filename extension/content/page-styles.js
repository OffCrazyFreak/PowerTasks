import { UI_CSS } from "../ui/styles.js";

const PAGE_CSS = `
[data-powertasks-past]{display:none!important}
@property --powertasks-fade{syntax:"<length>";inherits:false;initial-value:0px}
.powertasks-tip{position:fixed;z-index:10000;max-width:320px;padding:6px 12px;border-radius:6px;pointer-events:none;overflow-wrap:anywhere;
  font:500 12px/16px "Google Sans",Roboto,system-ui,sans-serif;animation:powertasks-tip .15s ease-out}
.powertasks-tip{background:var(--pt-inverse);color:var(--pt-on-inverse)}
/* The page's own colours decide, where Calendar names none for a label. */
.powertasks-tip.light{--pt-inverse:var(--gm3-sys-color-inverse-surface,#f2f2f2);--pt-on-inverse:var(--gm3-sys-color-inverse-on-surface,#1f1f1f)}
.powertasks-tip.dark{--pt-inverse:var(--gm3-sys-color-inverse-surface,#1f1f1f);--pt-on-inverse:var(--gm3-sys-color-inverse-on-surface,#f2f2f2)}
.powertasks-tip::after{content:"";position:absolute;left:var(--arrow);top:100%;width:8px;height:8px;background:var(--pt-inverse);transform:translate(-50%,-50%) rotate(45deg);border-radius:2px}
.powertasks-tip.below::after{top:0}
@keyframes powertasks-tip{from{opacity:0;transform:scale(.95)}}
[data-powertasks-moved]{transition:top .2s ease,left .2s ease,width .2s ease}
[data-powertasks-cut]{text-overflow:clip!important}
[data-eventchip][style*="height"] [data-powertasks-cut]{mask-image:linear-gradient(90deg,transparent,#000 var(--powertasks-fade,0px),#000 calc(100% - 14px),transparent)}
@media(prefers-reduced-motion:reduce){.powertasks-tip{animation:none}[data-powertasks-moved]{transition:none}}
.powertasks-ghost{position:fixed!important;margin:0!important;z-index:9998;transition:none!important;box-shadow:0 4px 12px #0006}
.powertasks-ghost,.powertasks-ghost *{pointer-events:none!important}
[data-powertasks-dragging]{opacity:.4}
.powertasks-toast{position:fixed;left:16px;bottom:16px;z-index:9999;display:flex;flex-wrap:wrap;align-items:center;gap:8px;
  max-width:420px;padding:12px 16px;border-radius:12px;background:var(--pt-inverse);color:var(--pt-on-inverse);box-shadow:0 4px 12px #0006;
  font:14px/20px "Google Sans",Roboto,system-ui,sans-serif}
.powertasks-toast p{flex:1 1 100%;margin:0}
.powertasks-toast button{border:0;border-radius:20px;padding:6px 12px;background:none;color:var(--pt-inverse-acc);font:500 14px/20px "Google Sans",Roboto,system-ui,sans-serif;cursor:pointer}
.powertasks-toast button:hover{background:color-mix(in srgb,currentColor 12%,transparent)}
.powertasks-toast button:focus-visible{outline:2px solid var(--pt-inverse-acc)}
/* Measured against Google's own rows, coloured by Google's own theme: icon column at 28px, text column at 68px. */
.powertasks-row{padding:0 16px 4px 28px;box-sizing:border-box;width:100%;min-width:0;font:14px/20px "Google Sans Text","Google Sans",Roboto,system-ui,sans-serif}
.powertasks-row:empty{display:none}
/* Google's block above ends in its own space, which would set our lines apart on the card. */
.powertasks-row:not(.powertasks-editor){margin-top:-17px}
.powertasks-row.powertasks-editor{padding-left:25px;padding-top:4px}
.powertasks-editor .powertasks-line{column-gap:23px;min-height:48px}
.powertasks-beside{display:flex!important;flex-wrap:wrap;align-items:center;gap:8px}
[data-powertasks-details] [data-powertasks-square]{background-color:var(--powertasks-colour)!important}
#powertasks-move{margin:0 12px;border:0;border-radius:20px;padding:6px 14px;background:var(--pt-late);color:var(--pt-on-late);font:500 14px/20px "Google Sans",Roboto,system-ui,sans-serif;white-space:nowrap;cursor:pointer}
#powertasks-move:hover{background-image:linear-gradient(#8882,#8882)}
#powertasks-move:focus-visible{outline:2px solid var(--pt-acc);outline-offset:2px}
`;

export function createStyle(id, css = "") {
  const style = document.createElement("style");

  style.id = id;
  style.textContent = css;
  document.documentElement.append(style);

  return style;
}

export function addPageStyles() {
  createStyle("powertasks-page", UI_CSS + PAGE_CSS);
}
