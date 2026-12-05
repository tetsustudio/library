export const styles = `
:host {
  --_accent: var(--tetsu-feedback-accent, #2563eb);
  --_bg: var(--tetsu-feedback-bg, #ffffff);
  --_fg: var(--tetsu-feedback-fg, #111827);
  --_muted: var(--tetsu-feedback-muted, #6b7280);
  --_radius: var(--tetsu-feedback-radius, 12px);
  font-family: var(--tetsu-feedback-font, system-ui, sans-serif);
  font-size: 14px;
  color: var(--_fg);
}
.fab {
  position: fixed; z-index: var(--tetsu-feedback-z, 2147483000);
  right: calc(16px + env(safe-area-inset-right, 0px)); bottom: calc(var(--tetsu-feedback-bottom, 16px) + env(safe-area-inset-bottom, 0px));
  width: 48px; height: 48px; border-radius: 50%; border: 0; cursor: pointer;
  background: var(--_accent); color: #fff; box-shadow: 0 4px 12px rgb(0 0 0 / 0.25);
  display: grid; place-items: center;
}
.panel {
  position: fixed; right: 16px; bottom: calc(var(--tetsu-feedback-bottom, 16px) + 60px); z-index: var(--tetsu-feedback-z, 2147483000);
  width: min(380px, calc(100vw - 32px)); overflow: auto; box-sizing: border-box;
  max-height: calc(100vh - var(--tetsu-feedback-bottom, 16px) - 80px); max-height: calc(var(--_vh, 100dvh) - var(--tetsu-feedback-bottom, 16px) - 80px);
  background: var(--_bg); color: var(--_fg); border-radius: var(--_radius); padding: 16px;
  box-shadow: 0 10px 30px rgb(0 0 0 / 0.3); display: flex; flex-direction: column; gap: 10px;
}
.panel.inline {
  position: static; width: auto; max-width: 640px; max-height: none; overflow: visible;
  background: transparent; box-shadow: none; padding: 0; z-index: auto;
}
.attach { display: flex; flex-direction: column; gap: 6px; }
.attach input { font: inherit; max-width: 100%; }
.panel[hidden], .preview[hidden], .mic[hidden] { display: none; }
h2 { margin: 0; font-size: 16px; }
.kinds { display: flex; gap: 12px; flex-wrap: wrap; }
.textwrap { position: relative; }
textarea {
  width: 100%; box-sizing: border-box; resize: vertical; font: inherit; font-size: 16px; color: inherit; background: transparent;
  border: 1px solid var(--_muted); border-radius: 8px; padding: 8px 40px 8px 8px;
}
.mic { position: absolute; right: 6px; top: 6px; border: 0; background: transparent; color: var(--_muted); cursor: pointer; }
.mic[aria-pressed="true"] { color: #dc2626; }
.preview { position: relative; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.preview .frame { position: relative; line-height: 0; min-width: 0; }
.preview canvas { display: block; width: 100%; max-width: 100%; height: auto; border: 1px solid var(--_muted); border-radius: 6px; cursor: crosshair; touch-action: none; }
.sel { position: absolute; background: rgb(0 0 0 / 0.6); pointer-events: none; }
.hint, .status { margin: 0; color: var(--_muted); font-size: 12px; }
.actions { display: flex; justify-content: flex-end; gap: 8px; }
button.primary, button.secondary, .remove {
  font: inherit; border-radius: 8px; padding: 6px 12px; cursor: pointer;
}
button.primary { background: var(--_accent); color: #fff; border: 0; }
button.secondary, .remove { background: transparent; color: inherit; border: 1px solid var(--_muted); }
.remove { align-self: flex-start; }
button:focus-visible, textarea:focus-visible, input:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }
/* Phones: a bottom sheet that stays above the on-screen keyboard (--_kb and --_vh come from visualViewport). */
@media (max-width: 600px) {
  .panel:not(.inline) {
    left: 0; right: 0; bottom: var(--_kb, 0px); width: 100%;
    max-height: calc(100vh - 24px); max-height: calc(var(--_vh, 100dvh) - 24px);
    border-radius: var(--_radius) var(--_radius) 0 0;
    padding: 16px calc(16px + env(safe-area-inset-right, 0px)) 0 calc(16px + env(safe-area-inset-left, 0px));
  }
  .panel:not(.inline) .actions {
    position: sticky; bottom: 0; background: var(--_bg);
    padding: 8px 0 calc(12px + env(safe-area-inset-bottom, 0px));
  }
  .actions button { flex: 1; }
  .kinds label, .shot-label { min-height: 44px; display: inline-flex; align-items: center; gap: 6px; }
  button.primary, button.secondary, .remove { min-height: 44px; padding: 10px 16px; }
  .mic { width: 40px; height: 40px; top: 2px; right: 2px; }
}
`;
