export const styles = `
:host {
  --_accent: var(--tetsu-feedback-accent, #2563eb);
  --_accent-fg: var(--tetsu-feedback-accent-fg, #fff);
  --_bg: var(--tetsu-feedback-bg, #ffffff);
  --_fg: var(--tetsu-feedback-fg, #111827);
  --_muted: var(--tetsu-feedback-muted, #6b7280);
  --_radius: var(--tetsu-feedback-radius, 12px);
  --_control-radius: var(--tetsu-feedback-control-radius, 999px);
  --_error: var(--tetsu-feedback-error, #b91c1c);
  --_success: var(--tetsu-feedback-success, #15803d);
  --_border: color-mix(in srgb, var(--_fg) 35%, transparent);
  font-family: var(--tetsu-feedback-font, system-ui, sans-serif);
  font-size: 14px;
  color: var(--_fg);
}
.fab {
  position: fixed; z-index: var(--tetsu-feedback-z, 2147483000);
  right: calc(16px + env(safe-area-inset-right, 0px)); bottom: calc(var(--tetsu-feedback-bottom, 16px) + env(safe-area-inset-bottom, 0px));
  width: 48px; height: 48px; border-radius: 50%; border: 0; cursor: pointer;
  background: var(--_accent); color: var(--_accent-fg); box-shadow: 0 4px 12px rgb(0 0 0 / 0.25);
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
.attach { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.attach-button {
  display: inline-flex; align-items: center; gap: 6px; cursor: pointer; font: inherit; padding: 6px 14px;
  border: 1px solid var(--_border); border-radius: var(--_control-radius); color: inherit;
}
.attach-button:hover { background: color-mix(in srgb, var(--_fg) 8%, transparent); }
.attach-button:has(:focus-visible) { outline: 2px solid var(--_accent); outline-offset: 2px; }
.file-name { font-size: 12px; color: var(--_muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
.visually-hidden { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; opacity: 0; }
.panel[hidden], .preview[hidden], .mic[hidden] { display: none; }
h2 { margin: 0; font-size: 16px; }
.kinds { display: flex; gap: 6px; flex-wrap: wrap; }
.kinds label {
  position: relative; display: inline-flex; align-items: center; cursor: pointer; padding: 6px 14px;
  border: 1px solid var(--_border); border-radius: var(--_control-radius);
}
.kinds input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.kinds label:hover { background: color-mix(in srgb, var(--_fg) 8%, transparent); }
.kinds label:has(input:checked) { background: var(--_accent); border-color: var(--_accent); color: var(--_accent-fg); }
.kinds label:has(input:focus-visible) { outline: 2px solid var(--_accent); outline-offset: 2px; }
.textwrap { position: relative; }
textarea {
  width: 100%; box-sizing: border-box; resize: vertical; font: inherit; font-size: 16px; color: inherit; background: transparent;
  border: 1px solid var(--_border); border-radius: min(var(--_radius), 16px); padding: 8px 40px 8px 12px;
}
textarea::placeholder { color: color-mix(in srgb, var(--_muted) 70%, var(--_fg)); opacity: 1; }
textarea[aria-invalid="true"] { border-color: var(--_error); }
.field-error { margin: 0; color: var(--_error); font-size: 13px; }
.field-error[hidden] { display: none; }
.mic { position: absolute; right: 6px; top: 6px; border: 0; background: transparent; color: var(--_muted); cursor: pointer; }
.mic[aria-pressed="true"] { color: #dc2626; }
.preview { position: relative; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.preview .frame { position: relative; line-height: 0; min-width: 0; }
.preview canvas { display: block; width: 100%; max-width: 100%; height: auto; border: 1px solid var(--_muted); border-radius: 6px; cursor: crosshair; touch-action: none; }
.sel { position: absolute; background: rgb(0 0 0 / 0.6); pointer-events: none; }
.hint, .status { margin: 0; color: var(--_muted); font-size: 12px; }
.status:empty { display: none; }
.status.success { color: var(--_success); font-size: 14px; font-weight: 600; }
.status.error { color: var(--_error); font-size: 14px; font-weight: 600; }
.actions { display: flex; justify-content: flex-end; gap: 8px; }
button.primary, button.secondary, .remove {
  font: inherit; border-radius: var(--_control-radius); padding: 6px 16px; cursor: pointer;
}
button.primary { background: var(--_accent); color: var(--_accent-fg); border: 0; }
button.secondary, .remove { background: transparent; color: inherit; border: 1px solid var(--_border); }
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
  .kinds label, .attach-button, .shot-label { min-height: 44px; box-sizing: border-box; display: inline-flex; align-items: center; gap: 6px; }
  button.primary, button.secondary, .remove { min-height: 44px; padding: 10px 16px; }
  .mic { width: 40px; height: 40px; top: 2px; right: 2px; }
}
`;
