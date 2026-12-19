// Runs at document_start so our capture-phase listeners on window fire before
// any listener the page registers. stopImmediatePropagation() hides the event
// from the site's handlers (including inline onpaste="return false"), so they
// can't cancel it. Text pastes are then inserted by us; pictures and files are
// left alone so the page's own handlers still receive them.

const isPasteShortcut = (e) =>
  (e.ctrlKey || e.metaKey) && !e.altKey && e.key && e.key.toLowerCase() === "v";

const isShiftInsert = (e) => e.shiftKey && e.key === "Insert";

function allow(e) {
  e.stopImmediatePropagation();
}

// Text dropped into a field. File drags and drops are left alone so upload
// zones keep working, and dragover/dragenter are never touched.
window.addEventListener(
  "drop",
  (e) => {
    const types = e.dataTransfer ? Array.from(e.dataTransfer.types) : [];
    if (types.includes("Files")) return;
    const el = e.target;
    const editable =
      el &&
      (el.isContentEditable ||
        el.tagName === "TEXTAREA" ||
        el.tagName === "INPUT");
    if (editable) allow(e);
  },
  true
);

function insertText(el, text) {
  // execCommand fires real input events, so frameworks (React etc.) notice.
  if (document.execCommand && document.execCommand("insertText", false, text)) {
    return;
  }
  if (typeof el.setRangeText === "function") {
    try {
      el.setRangeText(text, el.selectionStart, el.selectionEnd, "end");
    } catch (_) {
      el.value = (el.value || "") + text;
    }
  } else {
    el.value = (el.value || "") + text;
  }
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

function hasFiles(dt) {
  if (!dt) return false;
  if (dt.files && dt.files.length > 0) return true;
  if (dt.items) {
    for (const item of dt.items) if (item.kind === "file") return true;
  }
  return Array.from(dt.types || []).includes("Files");
}

// True when the clipboard holds a picture/file the page should handle itself:
// - files with no plain text: a screenshot or "Copy Image";
// - files plus plain text but no HTML: a file copied in Finder (the text is
//   only its name).
// Files plus plain text plus HTML is a text copy from Excel/Word, which add a
// bitmap of the selection next to the text. That still counts as a text paste.
function isPicturePaste(dt) {
  if (!hasFiles(dt)) return false;
  const text = dt.getData("text/plain");
  const hasHtml = Array.from(dt.types || []).includes("text/html");
  return !(text && text.trim() && hasHtml);
}

// Paste: hide from the site, then insert the clipboard text ourselves.
window.addEventListener(
  "paste",
  (e) => {
    if (isPicturePaste(e.clipboardData)) return;
    allow(e);
    const el = e.target;
    const editable =
      el &&
      (el.isContentEditable ||
        el.tagName === "TEXTAREA" ||
        el.tagName === "INPUT");
    const text = e.clipboardData && e.clipboardData.getData("text/plain");
    if (editable && text) {
      e.preventDefault();
      insertText(el, text);
    }
  },
  true
);

// Sites that block via keydown/keypress/keyup on Ctrl/Cmd+V.
for (const type of ["keydown", "keypress", "keyup"]) {
  window.addEventListener(
    type,
    (e) => {
      if (isPasteShortcut(e) || isShiftInsert(e)) allow(e);
    },
    true
  );
}

// Sites that block via beforeinput (inputType "insertFromPaste").
window.addEventListener(
  "beforeinput",
  (e) => {
    if (e.inputType === "insertFromPaste" && !isPicturePaste(e.dataTransfer)) {
      allow(e);
    }
  },
  true
);
