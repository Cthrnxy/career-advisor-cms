# UI feature port — 2026-12-01

Original reference: DevLance112/Client-Management-System-SHE main 80231cc6b3182657c115b4bde6658e3c95f536f5.

- Clients and Settings: CSV/JSON import with review, duplicate skipping, no overwrite. XLSX is not supported.
- 999: bundled user-provided original 8-page PDF, normalized to 165 independent editable fields. Uses the 201 editor layout with live PDF preview, draft saving, Profile change review, saved client/CA signature placement, per-page review and export package. Prefills contact/address data; preserves independent signing dates, mutually exclusive options, and one follow-up. Government submission is not included.
- 501: uses existing 201 WIOA source form, DW funding selections, one of eight DW eligibility categories; no automatic eligibility determination. Four follow-ups.
- Case Notes: manual editing, review, archive/restore, retained PDF versions, original six-page/24-entry PDF template. Embedded collapsible Case section with original categories, business-day dates, optimistic note revisions, explicit review snapshot, PDF stale detection, archive/restore and three visible PDF versions (holds retain all). Browser note editor drafts survive navigation. Original NJC/HHA/CNA activity choices and lifecycle ordering are available with manual note text. PDF export adds further editable template pages beyond 24 notes. Native storage/hold administration and automated narrative drafting are not ported.
- Follow-up: original one-page verification form, employer detail reuse, independent PDF uploads/versions. Exporting a draft does not complete the follow-up.
- WFC JSON: original 999 v1 and 201/501 v2 envelope, portal field labels and mapping; saved-revision metadata, manual/blocking checklist, identity and stale-Profile checks. 975 individual-choice fixtures compared with the pinned original Python exporter. No live WFC extension session/submission has been tested. Attachments are not transmitted.
- Accounts: demo launch login (ca.demo / manager.demo, password demo-only), remember username, explicit manager choice, 30-minute idle lock, five-failure/15-minute demo cooldown. Local staff directory and roles remain display-only. No real authentication, encryption or server permissions, per user choice.
- Workday: explicit recorded workflow dates enable registered check-in (+14 days), submitted approval checks (+29/+30 days from enrollment), enrolled job progress (+14 days) and job activity (+2 calendar months), completion/dismissal/restore. Business days and capacity apply. Existing cases are not automatically assigned missing submission/approval dates. Workday History migrates retained demo schedules/actions idempotently with a before snapshot and review queue. Can retain exported native work_tasks/work_task_events JSON after explicit Case selection; native encrypted SQLite/ZIP library restore is not supported. Anchor corrections add task history and preserve staff-set dates for review; completed/dismissed history remains unchanged.
- Government Application Number is never generated. CA enters it in Case Summary.

Keep homepage layout unchanged. Work on ui-redesign only.

- Previous Case reuse: normalized 999/201/501 same-form reuse plus explicit shared-field mapping across form types; drafts remain editable. Dates, signature application, attachments, status and application number are not copied.
- Additional forms, full 501 journey and full validation parity remain pending at user direction.

## Case progress and activity integration — 2026-12-01

- Renamed the Case section to Case Progress & Tasks. Entering the government Application Number aligns the workflow stage with Enrolled; export still only means In Process. No submission or approval date is inferred.
- Enrollment retires pending registration/approval reminders without fabricating completed actions. Completed history and its staff dates remain intact. Previously enrolled records with a stale Submitted stage are also handled when tasks are read; inactive reminders no longer consume daily task capacity.
- Activity Records is the shared source for IEP and latest Job Searching dates. Existing workflow-only dates remain available as legacy activities; the original date snapshot is retained when linked. Progress fields display the shared dates without duplicate entry.
- Completing a recurring Job Searching activity from either Activity Records or Workday links one activity to one task action. Corrections update both; deleting the linked activity reopens its task with an audit entry. Exit requirements still prevent deleting required completed activities.
- Actual approval and a completed Job Searching date enable recurring reminders. Missing dates remain blank. Staff-scheduled dates affected by corrections are kept for review.
- Automated regression and React component interaction checks cover status synchronization, legacy dates, correction/deletion, task capacity, preserved local date drafts, and validation. Browser visual QA was not repeated.
## Workflow completion and GitHub synchronization — 2026-12-01

- Follow-up details and Verification Form now edit one shared draft. Employer, position, wages/hours, notes and actual completion date stay in sync; additional verification answers persist with Save Follow-up. Hiding the form retains its draft. Completed contact attempts populate the original PDF fields, while attempts and exported draft PDFs do not complete the round.
- Closing, sidebar/breadcrumb navigation, Back and browser unload detect unsaved Follow-up/form/contact-attempt changes. A pending attempt must be added or explicitly discarded before saving the round. Active file operations block leaving.
- Imported pending tasks can be explicitly linked to matching current tasks and scheduled after business-day, capacity, approval-deadline and quarter checks. Future quarterly tasks can be enabled without supplying completion evidence. Manual imported tasks become independent Case reminders with actual completion/dismissal records. Raw history is retained, duplicate activation is refused, and completed historical tasks cannot be activated.
- Case package downloads include the exact last successfully exported application PDF, latest finalized Case Notes, attachments and signature copies. Existing enrollment TAR files can supply their original main PDF. Missing binary data or stale finalized notes produce a repair message; never-exported items are listed as omissions in the manifest. New official exports also retain a separate application PDF. Case Notes export snapshots are captured before asynchronous PDF generation.
- WFC: all 975 synthetic export fixtures pass the original Chrome extension's production validator, pinned at the reference commit above (validator blob a9f6fe284898dc6795e4d192fbd3a5876c88295d). This confirms JSON import-contract compatibility, not recognition of a live WFC page, browser-extension installation or successful portal submission. Those live checks remain unverified and require an authorized testing session in a browser with the extension installed.
- Homepage layout is unchanged. User-deferred additional forms, full 501 journey and full validation parity remain pending.

## Original functionality through separate pages — 2026-12-01

Checkpoint before this work: **CA CRM · UI V1｜原版接入前**. GitHub branch
`snapshot/ui-v1-before-original-integration-2026-12-01`, commit
`08d50e7fb890c9e4024685e1107c7e015e7c4012`.
This snapshot saves source code, not browser-entered records or IndexedDB files.
Original main was rechecked and still points to the reference SHA above.

| Existing entry | New page | Implemented behavior |
| --- | --- | --- |
| Clients / Settings → Import Clients | Client Import | CSV/JSON column mapping; new/update/unchanged/invalid review; explicit identity match or confirmed distinct person; selected nonempty updates; conflicts rejected; per-client change records and batch history. Applicant/record number maps to client identity, never to a government Case number. |
| Profile → Record Details | Client Record Details | Stable internal ID, unique optional record number, historical intake flag/date, citizenship and change history. Original intake date is separate from first service and enrollment. |
| Case → Enrollment Form → Version History | Form Version History | Retained answer revisions; prior exported PDFs when available; older answers restored as a new unreviewed draft, with a reason and audit. Existing Case lifecycle, files, number and exports remain recorded. |
| Case → Enrollment Form → Signed Copies | Signed Application Copies | Upload PDF with original master page count (201/501: 12; 999: 8), preview/download, independent copy history, restore as new copy and explicit review against the current saved revision. Latest reviewed/current copy is included in full Case package; stale copies are listed as omitted. |
| Profile → Documents → Review & History | Document Review & History | Current-file review, replacement retention, preview/restore and history for documents and client/employer/shared CA signatures. Evidence edits/replacements/restores clear review. New Case copies contain their own bytes and do not inherit live Profile version pointers. |
| Case → Formal Case Notes → Draft from Activity | Draft Case Note | General and NJC wording ported from original local drafting functions; editable facts/context/output; explicit confirmation saves an unreviewed note. 26 fixtures from original Python verify output. No task, activity or enrollment completion is inferred. |
| Case → Formal Case Notes → Move Note to Another Case | Move Case Note | Move only within the same client; reason, revision check, both-Case transfer audit, review cleared and archived state retained. Saved PDF snapshots become stale. |
| Case → Task Schedule & History → Open Task History | Case Task History | Inspect retained actions and reopen completed/dismissed independent imported reminders. Original action is preserved in audit; new reminder is pending and unscheduled, subject to normal scheduling checks. |

Scope and remaining gaps:
- Homepage component, homepage settings/layout and global styles are unchanged. Existing sections remain in place; new operations use buttons and secondary pages. No main-branch change.
- Preexisting discarded document versions and unsaved form revisions cannot be reconstructed. Version retention starts now; a saved legacy form can supply a baseline.
- Import is profile-oriented. Native XLSX, encrypted-library import, full original portfolio/archive transfers and native batch compatibility are not implemented. New import history does not manufacture prior batches.
- CNA/HHA specialized narrative variants and their training/exam context, structured training management, original batch PDF queue and retention/hold administration remain to be ported. Current manual notes and program fields remain available.
- The original evidence-review flag is available. Its native cascading form/follow-up invalidation is not copied onto live Profile links because the agreed design uses independent Case file copies. Review is not a new enrollment eligibility requirement.
- Historical form review does not regenerate a PDF for every old draft; exact exported PDFs are available only when retained. Restoring answers clears signature placement and page review, without silently changing government progress.
- Demo login and staff-directory scope stays as chosen. Original vault permissions, password/key management, backups and recovery are not provided by this browser prototype.
- User-deferred additional forms, full 501 journey and full original validation parity remain pending.

## Original desktop menus in the web workspace — 2026-12-01

UI V1.2 adds the original File, Batch, Appearance, Navigate and Encrypted library menu groups above the workspace. Homepage sections and original global styles remain unchanged. Existing operations use their real handlers; unsupported native operations are disabled with a visible reason. Browser-reserved global shortcuts are not overridden.

- Context-aware Save Applicant / Save Current Form and Case Notes PDF export; Home never targets a hidden previously selected client. Case Notes export exposes its existing review/error checks and blocks navigation while working.
- Search opens a dialog and uses the existing client filter. Form-leave confirmation retains the intended search query after Save/Discard.
- Import activity opens the actual batch-history tab; Workday migration has a full-page route; shared staff signatures have a dedicated page using the existing signature store/editor.
- Overview, Case Notes, Case Schedule, Task History, Documents and Forms use ordinary workspace navigation and breadcrumbs.
- Lock App dispatches the existing demo lock action. Encryption, native accounts, passphrases and vault close/backup/recovery remain explicitly unavailable.
- Batch and Appearance retain their original actions as disabled items until the corresponding functionality is implemented.
