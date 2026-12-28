// One set of colour names for every surface: Calendar's own theme there, theme.css in our pages, else these fallbacks.
const OWN = ".powertasks-line,.powertasks-select,.powertasks-date,.powertasks-pop,.powertasks-toast,.powertasks-tip,#powertasks-move";

export const TOKEN_CSS = `
:root{--ptf-text:#1f1f1f;--ptf-dim:#5f6368;--ptf-menu:#fff;--ptf-field:#f0f4f9;--ptf-acc:#0b57d0;
  --ptf-inverse:#303030;--ptf-on-inverse:#f2f2f2;--ptf-inverse-acc:#a8c7fa;--ptf-late:#fce8e6;--ptf-on-late:#8c1d18}
@media(prefers-color-scheme:dark){:root{--ptf-text:#e3e3e3;--ptf-dim:#bfc3c7;--ptf-menu:#1f2020;--ptf-field:#333537;--ptf-acc:#a8c7fa;
  --ptf-inverse:#e3e3e3;--ptf-on-inverse:#303030;--ptf-inverse-acc:#0b57d0;--ptf-late:#8c1d18;--ptf-on-late:#f9dedc}}
:where(${OWN}){
  --pt-text:var(--gm3-sys-color-on-surface,var(--fg,var(--ptf-text)));
  --pt-dim:var(--gm3-sys-color-on-surface-variant,var(--dim,var(--ptf-dim)));
  --pt-menu:var(--gm3-sys-color-surface-container,var(--menu,var(--ptf-menu)));
  --pt-field:var(--gm3-sys-color-surface-container-highest,var(--sub,var(--ptf-field)));
  --pt-acc:var(--gm3-sys-color-primary,var(--acc,var(--ptf-acc)));
  --pt-inverse:var(--gm3-sys-color-inverse-surface,var(--fg,var(--ptf-inverse)));
  --pt-on-inverse:var(--gm3-sys-color-inverse-on-surface,var(--bg,var(--ptf-on-inverse)));
  --pt-inverse-acc:var(--gm3-sys-color-inverse-primary,var(--ptf-inverse-acc));
  --pt-late:var(--gm3-sys-color-error-container,var(--ptf-late));
  --pt-on-late:var(--gm3-sys-color-on-error-container,var(--ptf-on-late))}
`;
