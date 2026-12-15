// Helpers for form controls that hold secrets (private keys, WIFs, mnemonics,
// extended private keys, passphrases). Kept free of DOM globals and SDK imports
// so it can be unit-tested in plain Node with stand-in elements.

// A definition is secret when it is a password input or is explicitly flagged
// `secret: true` (for a secret that has to live in a text/textarea control).
export function isSecretDefinition(type, def = {}) {
  return type === 'password' || def.secret === true;
}

// Mark a control as holding a secret: stop the browser from saving or
// autofilling it, and tag it so clearSecretFields() can find it later.
export function markSecretControl(control) {
  control.setAttribute('autocomplete', 'off');
  control.setAttribute('autocapitalize', 'off');
  control.setAttribute('autocorrect', 'off');
  control.setAttribute('spellcheck', 'false');
  control.dataset.secret = 'true';
  return control;
}

export const SECRET_FIELD_SELECTOR = 'input[type="password"], [data-secret="true"]';

// Empty every secret control under `root` (the whole document by default).
// Returns how many fields held a value, for callers that want to report it.
export function clearSecretFields(root = document) {
  let cleared = 0;
  root.querySelectorAll(SECRET_FIELD_SELECTOR).forEach(control => {
    if (control.value) cleared += 1;
    control.value = '';
  });
  return cleared;
}
