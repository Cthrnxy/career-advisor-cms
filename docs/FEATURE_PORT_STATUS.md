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
- Remaining audit items outside this iteration: follow-up/verification data synchronization and unsaved-change guards; promoting imported pending task history into active tasks; including the saved main application/latest notes in Case downloads; live WFC extension testing. User-deferred scope remains unchanged.
