# Case workspace layout — 2026-12-02

The Case title uses 30px consistently, with status on the right and navigation underneath: Overview / Enroll / Activity / Exit / Follow-up / Case Note. Overview is the initial section and contains the compact summary, CA-entered Application Number, signature selections and Case documents. Activity retains workflow/history tools. Case Note has a dedicated left editor/right PDF workspace; the initial preview is the blank original template and export/history selection displays the corresponding PDF. Enrollment More retains history, signed copies, JSON export and attachment access.

Exit: original blank template sourced from DevLance112/Client-Management-System-SHE, demos/ui-redesign/actual-forms/employment-verification/template.pdf. Widget IDs normalized by page/order; duplicate radio labels split into independent checkbox widgets, with mutually exclusive Yes/No controls. All 48 widgets retained, including signature placeholders. Signature images are not forged or auto-applied; users obtain signatures on exported PDF and upload evidence. Client name is prefilled, employer address is not populated from the client's residence. EV drafts are persisted separately from Exit status and explicitly excluded from evidence selection.

Follow-up: existing verification schema and answers preserved. The Case workspace opens the verification fields by default, with generated original PDF preview alongside. Existing drawer/full-page entry points elsewhere remain supported.

Draft navigation guards cover enrollment answers, EV answers, Exit details, Follow-up answers and attempts. Existing browser-local storage and demo login are unchanged. No server authentication/backend or Windows changes are included.

## Independent Case window

Profile Case buttons open a dedicated named window, focus an already-open window for that Case, and leave Profile in place. Browser preferences may display a tab instead, or require popup permission. The new window has an independent demo login and no live opener requirement. Main-window navigation/closing does not control it.

Desktop form workspaces use the viewport height with independently scrolling fields, contents and PDF panes. More contains history, signed copies, JSON export and Case Attachments. PDF fit-to-width responds to the preview pane width. Narrow layouts keep contents on the left and stack the PDF beneath fields in the right column.

Data remains browser-local (localStorage records and IndexedDB files), shared only on the same origin/browser profile. Storage/focus listeners update other open windows. Three-way change merging preserves fields and ID-keyed records not edited locally; editing the same field in multiple windows remains last-save-wins, without database transaction locking. No server or cross-device synchronization is implied.
