import { COLOUR_MENU_CSS } from "../ui/colour-menu.js";

const PAGE_CSS = `
[data-powertasks-past]{display:none!important}
@property --powertasks-fade{syntax:"<length>";inherits:false;initial-value:0px}
.powertasks-tip{position:fixed;z-index:10000;max-width:320px;padding:6px 12px;border-radius:6px;pointer-events:none;overflow-wrap:anywhere;
  font:500 12px/16px "Google Sans",Roboto,system-ui,sans-serif;animation:powertasks-tip .15s ease-out}
.powertasks-tip.light{background:#fafafa;color:#18181b;--tip:#fafafa}
.powertasks-tip.dark{background:#18181b;color:#fafafa;--tip:#18181b}
.powertasks-tip::after{content:"";position:absolute;left:var(--arrow);top:100%;width:8px;height:8px;background:var(--tip);transform:translate(-50%,-50%) rotate(45deg);border-radius:2px}
.powertasks-tip.below::after{top:0}
@keyframes powertasks-tip{from{opacity:0;transform:scale(.95)}}
[data-powertasks-moved]{transition:top .2s ease,left .2s ease,width .2s ease}
[data-powertasks-cut]{text-overflow:clip!important}
[data-eventchip][style*="height"] [data-powertasks-cut]{mask-image:linear-gradient(90deg,transparent,#000 var(--powertasks-fade,0px),#000 calc(100% - 14px),transparent)}
@media(prefers-reduced-motion:reduce){.powertasks-tip{animation:none}[data-powertasks-moved]{transition:none}}
.powertasks-toast{position:fixed;left:16px;bottom:16px;z-index:9999;display:flex;flex-wrap:wrap;align-items:center;gap:8px;
  max-width:420px;padding:12px 16px;border-radius:12px;background:#303134;color:#e8eaed;box-shadow:0 4px 12px #0006;
  font:14px/20px "Google Sans",Roboto,system-ui,sans-serif}
.powertasks-toast p{flex:1 1 100%;margin:0}
.powertasks-toast button{border:0;border-radius:20px;padding:6px 12px;background:none;color:#a8c7fa;font:500 14px/20px "Google Sans",Roboto,system-ui,sans-serif;cursor:pointer}
/* Measured against Google's own rows, coloured by Google's own theme: icon column at 28px, text column at 68px. */
.powertasks-row{padding:0 16px 4px 28px;box-sizing:border-box;width:100%;min-width:0;font:14px/20px "Google Sans Text","Google Sans",Roboto,system-ui,sans-serif}
.powertasks-row:empty{display:none}
/* Google's block above ends in its own space, which would set our lines apart on the card. */
.powertasks-row:not(.powertasks-editor){margin-top:-17px}
.powertasks-row.powertasks-editor{padding-left:25px;padding-top:4px}
.powertasks-editor .powertasks-line{column-gap:23px}
.powertasks-line>span:not(.powertasks-icon){color:var(--gm3-sys-color-on-surface,inherit)}
.powertasks-line{display:grid;grid-template-columns:20px minmax(0,1fr);column-gap:20px;align-items:center;min-height:32px}
.powertasks-editor .powertasks-line{min-height:48px}
.powertasks-icon{display:flex;justify-content:center;font-size:20px;color:var(--gm3-sys-color-on-surface-variant,inherit)}
.powertasks-select{display:inline-flex;justify-self:start;max-width:100%}
.powertasks-dd,.powertasks-date{display:inline-flex;align-items:center;gap:10px;height:40px;max-width:100%;border:0;border-bottom:2px solid transparent;border-radius:4px;padding:0 19px 0 16px;box-sizing:border-box;
  background:var(--gm3-sys-color-surface-container-highest,#8882);color:var(--gm3-sys-color-on-surface-variant,inherit);font:14px/20px "Google Sans Text","Google Sans",Roboto,system-ui,sans-serif;cursor:pointer}
.powertasks-dd>b{width:10px;height:5px;margin-inline-start:10px;background:currentColor;clip-path:polygon(0 0,100% 0,50% 100%)}
.powertasks-dd:hover{background-image:linear-gradient(#8881,#8881)}
.powertasks-dd[aria-expanded=true]{border-bottom-color:var(--gm3-sys-color-primary,#0b57d0);border-radius:4px 4px 0 0}
.powertasks-dd[aria-expanded=true]>b{background:var(--gm3-sys-color-primary,#0b57d0);clip-path:polygon(50% 0,100% 100%,0 100%)}
.powertasks-dd:focus-visible{border-bottom-color:var(--gm3-sys-color-primary,#0b57d0)}
.powertasks-dd i{width:14px;height:14px;border-radius:50%}
.powertasks-pop{position:fixed;inset:auto;margin:0;border:0;border-radius:4px;padding:8px 0;max-height:60vh;overflow:auto;
  background:var(--gm3-sys-color-surface-container,Canvas);color:var(--gm3-sys-color-on-surface,CanvasText);box-shadow:0 2px 6px 2px #0004,0 1px 2px #0004;font:14px/20px "Google Sans Text","Google Sans",Roboto,system-ui,sans-serif}
.powertasks-pop [role=option]{display:flex;align-items:center;gap:12px;width:100%;min-height:40px;border:0;border-radius:0;padding:8px 16px;background:none;color:inherit;font:inherit;text-align:start;white-space:nowrap;cursor:pointer}
.powertasks-pop [role=option]:is([aria-selected=true],:hover,:focus-visible){background:var(--gm3-sys-color-surface-container-highest,#8883)}
.powertasks-pop [role=option]:focus-visible{outline:2px solid var(--gm3-sys-color-primary,#0b57d0);outline-offset:-2px}
.powertasks-pop .powertasks-menu{padding:4px 12px}
.powertasks-pop .powertasks-menu .reset{margin-inline-start:-12px}
.powertasks-pop .powertasks-menu input{width:24px;height:24px}
.powertasks-pop .powertasks-menu input::-webkit-color-swatch-wrapper{padding:0}
.powertasks-pop .powertasks-menu input::-webkit-color-swatch{border:0;border-radius:50%}
.powertasks-beside{display:flex!important;flex-wrap:wrap;align-items:center;gap:8px}
[data-powertasks-details] [data-powertasks-square]{background-color:var(--powertasks-colour)!important}
#powertasks-move{margin:0 12px;border:0;border-radius:20px;padding:6px 14px;background:#fce8e6;color:#8c1d18;font:500 14px/20px "Google Sans",Roboto,system-ui,sans-serif;white-space:nowrap;cursor:pointer}
`;

export function createStyle(id, css = "") {
  const style = document.createElement("style");

  style.id = id;
  style.textContent = css;
  document.documentElement.append(style);

  return style;
}

export function addPageStyles() {
  createStyle("powertasks-page", PAGE_CSS + COLOUR_MENU_CSS);
}
