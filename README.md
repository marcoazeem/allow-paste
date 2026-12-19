# Allow Paste

A small Chrome extension (Manifest V3) that re-enables pasting into text fields on sites that block it. Useful when retyping things like place names risks typos.

## Install

Works in Chrome, Edge and Brave.

1. Clone or download this repo.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Reload any page where pasting was blocked.

After changing the code, click the reload icon on the extension and refresh the page.

## How it works

The extension listens during capture at `document_start`. In writable text controls and editable HTML, it stops page handlers from cancelling paste shortcuts, text pastes, paste-related `beforeinput` events and text drops. The browser handles insertion, selection, undo and input events.

Image and file transfers go to the page even when they include text and HTML. This includes some Excel and Word selections with bitmap previews. If a site blocks those, try copying through a plain-text editor.

## Tests

Run `node --test` to check event handling with simulated browser events.

## Changelog

- **1.0.2** Scoped interception to writable fields, preserved mixed file transfers and switched to native insertion.

- **1.0.1 - Fixed:** pasting copied pictures/files into text fields works again; the extension now only intercepts text pastes and leaves image pastes to the page. It also no longer removes inline `onpaste`/`ondrop` handlers, which broke image paste and file drops on sites that use them.
- **Fixed:** the extension no longer breaks drag and drop of files into the browser or upload zones.

## Limitations

- Sites that clear the field after pasting (for example with an `input` handler) can still win.
- Custom widgets that aren't real `input`, `textarea` or `contenteditable` elements may not work.
- It runs on all sites. Scope it by editing `matches` in `manifest.json`.
- Rich-text editors may retain formatting. Use Ctrl/Cmd+Shift+V for plain text where supported.

## Files

- `manifest.json` - extension manifest
- `content.js` - the paste-unblocking logic

## License

MIT - see [LICENSE](LICENSE).
