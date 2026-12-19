// Capture at document_start. Stop page handlers from cancelling text paste,
// but leave the default action and the resulting input event to the browser.
const textTypes = new Set(["text", "search", "url", "tel", "email", "password", "number"]);

function writableTarget(event) {
  const el = event.composedPath()[0];
  if (!el?.tagName || el.readOnly || el.disabled || el.matches(":disabled")) return false;
  if (el.closest('[aria-readonly="true"], [aria-disabled="true"]')) return false;
  if (el.tagName === "INPUT") return textTypes.has(el.type);
  return el.tagName === "TEXTAREA" || el.isContentEditable;
}

function textOnlyTransfer(data) {
  if (!data || data.files?.length) return false;
  const types = Array.from(data.types || []);
  if (types.includes("Files") || types.some(type => type.startsWith("image/"))) return false;
  if (Array.from(data.items || []).some(item => item.kind === "file")) return false;
  return types.includes("text/plain");
}

function protectText(event) {
  if (!writableTarget(event)) return;
  if (event.type === "beforeinput") {
    if (event.inputType !== "insertFromPaste") return;
    // Native text controls expose the pasted string in data instead.
    if (!event.dataTransfer && event.data) {
      event.stopImmediatePropagation();
      return;
    }
  }
  if (textOnlyTransfer(event.clipboardData || event.dataTransfer)) {
    event.stopImmediatePropagation();
  }
}

for (const type of ["paste", "drop", "beforeinput"]) {
  window.addEventListener(type, protectText, true);
}

function protectShortcut(event) {
  if (event.altKey) return;
  const command = event.ctrlKey || event.metaKey;
  const paste = command && event.key?.toLowerCase() === "v";
  const insert = !command && event.shiftKey && event.key === "Insert";
  if ((paste || insert) && writableTarget(event)) event.stopImmediatePropagation();
}

for (const type of ["keydown", "keypress", "keyup"]) {
  window.addEventListener(type, protectShortcut, true);
}
