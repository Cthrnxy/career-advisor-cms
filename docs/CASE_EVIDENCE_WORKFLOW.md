# Case evidence and enrollment workflow

Confirmed design:
- Draft allows missing evidence and incomplete form fields.
- 201 export requires (List A OR List B + List C), a client signature, and either an employer signature or a CA-selected Employment Verification Case file. Paystub-only eligibility remains undecided.
- Profile uploads may be unclassified, or contain multiple specific List A/B/C evidence entries.
- Case imports copy both metadata and binary content into independent IndexedDB records.
- Evidence selections in the editor come from Case copies, not the live Profile.
- Case EV/Exit/Follow-up uploads are stored inside the Case, not in Profile.
- Attachment packages include Case-owned files, selected signature copies and a manifest (.tar).
- Completed official export leads to In Process; application number leads to Enrolled.
- Existing historical Enrolled Cases remain unchanged.

Implemented: evidence classification on upload/edit, independent file/signature copies, Case uploads and attachment archive, auto evidence selections, export gates, In Process homepage module, application-number transition and last editor page persistence.

The 201 editor now maps all 573 widgets in the 12-page main application, preserves original field order and section labels, renders the actual PDF, and exports an editable PDF with independent Case attachments. The blank template was rebuilt from the user-provided PY 2026–27 copy with filled widget values removed; the original uploaded customer PDF is not a repository asset.

IEP continues to use the original form as a separate uploaded Case attachment. It is included unchanged in attachment/export packages, not appended to the 12-page 201 application. The IEP activity type remains available. No new IEP requirement or eligibility gate is introduced.

The editor offers Save and Leave / Discard Changes / Continue Editing, and selective Profile-field change review. Required identity/evidence checks and implemented original consistency rules gate export; CA review of applicable fields is recorded for every page. This is not a claim that every original backend validation has been ported. Drafts and exported packages remain browser-local. 999 mapping/export rules remain pending.

Validation: unit tests, editable PDF field readback, PDF page render inspection and production build. Browser interaction QA remains unavailable due to the preview access policy; component interaction checks cover consecutive saves, discard, explicit Profile updates, incomplete export blocking and section persistence. Navigation dialogs and visual layout still need browser review before release.

## ui-redesign decisions and implementation

- All subsequent commits belong to `ui-redesign`; no additional main updates.
- 999 requires a CA-designated ID file, IEP file, client signature and CA signature; employer signature is optional. The same readiness helper protects state transitions.
- CA assigns EV / ID / IEP from actual Case attachments. Filenames do not automatically satisfy these requirements. Removing a selected file invalidates readiness.
- New enrollment suggests the most recent 201/999 Case; CA can choose another or no copy. Copied values are independent, editable suggestions. Dates, signatures, application numbers, attachments, completion and review status are excluded.
- Current cross-form prefill covers mapped common answers (contact, household/income, and available legacy employment/language answers). Same-form 201 also copies non-date answer fields from its known schema. Full 999 demographic/education cross-mapping is pending its PDF field inventory.
- Optional training-supplement selection is saved on 999 Cases. Main and training PDF editors/export are still pending; selection alone does not claim completion or permit export.
- The original 999 main PDF exists in the source repository but its >1 MB binary contents are not returned by the connected Contents API; the smaller training PDF is retrievable. A usable main PDF is needed to complete exact fields and export.

## Activity and Exit

- Enrolled Cases derive pending IEP and first Job Searching tasks until the corresponding completed activities exist. These tasks appear in Case detail and the calendar; they do not create completed service entries automatically.
- Activity stays separate from Profile Client Service and from other Cases. CA records type, completed date (default today, editable) and an optional note. The latest five display first, with View all, Edit and Delete.
- 201 Exit requires completed IEP plus at least two Job Searching records. Other activities are permitted but cannot substitute. Editing or deleting an activity after Exit cannot invalidate these requirements; CA must explicitly Reopen Exit first.
- 999 activity quantity remains undecided; no numerical threshold has been invented.
- Exit drafts are stored in exitDraft separately, so a draft date does not trigger Follow-up or remove the Case from pending Exit.
- Completion requires an enrolled Case, valid date, a supported outcome, actual Case-owned evidence and explicit CA reuse confirmation. Exit evidence can be EV, Paystub or employer signature (the undecided Paystub rule applies to 201 enrollment, not Exit).
- Outcomes: Job Found, Training or Education, Unable to Contact, Other. Other requires explanatory text.
- Completed Exit edits and reopening retain before/after snapshots and timestamps. Exit date changes and reopening flag Follow-up for review while preserving existing Follow-up records. This browser-local history does not provide authenticated staff attribution.
- Browser interaction/visual QA remains unavailable. Unit checks cover requirements, state transitions, drafts, activity deletion/edit guards and preservation of Follow-up history.

## Follow-up details

- Case rows display round, calendar quarter, status, completed date and linked file. Homepage and Follow-up list rows open the corresponding detail panel directly with client and Case context.
- Prior round information is reference-only. New rounds default completed date to today (editable) without copying prior notes or employment answers.
- Contact attempts save separately: date, Phone/Text/Email/In Person/Other, Reached/No Answer/Left Message/Invalid Contact/Other, optional note. Attempts never mark a round complete.
- Employment is Employed/Not Employed/Unknown; employer, position, hourly wage and weekly hours are optional. Completed date plus file remain the completion criteria.
- Missing File and Draft states remain pending. Removing a completed round's file returns it to pending and records the change. Saved edits and document replacement/removal retain timestamped history.
- CA-selected next contact dates schedule the round in the calendar. Completing the round clears its planned task; scheduled later rounds do not hide the earliest incomplete one.
- Due lists retain overdue-first quarter ordering. All required rounds complete the Case automatically. This is local demo state, not an external submission or authenticated audit log.
- Validation: 59 tests and production build pass. Browser visual/interaction QA remains pending.

## Homepage My Tasks (2026-11-30)

Original reference checked: `DevLance112/Client-Management-System-SHE/casenote_app/workday_ui.py` and `tasks.py`. Original Workday supports Today + overdue, Upcoming, Completed, Selected date and Dismissed/superseded views. Rescheduling is performed in Workday, with automatic scheduling/capacity validation. The demo does not yet implement that original scheduler in full; this change does not claim scheduler parity or change existing Workday scheduling rules.

| Area | Previous demo | Confirmed homepage change |
| --- | --- | --- |
| Tasks | Unfiltered To-do, open Case | My Tasks with type and time filters; default overdue + today |
| Ordering | Calendar task source order | Overdue, today, future, unscheduled; date then client name |
| Scheduling | My Workday | Retained; no homepage Schedule control |
| Activity action | Open Case | Complete in homepage dialog; remain on Home |
| Exit draft | Generic Case link | Continue Exit, first two missing requirements and expandable remainder |
| In Process | Status list | Adds elapsed days since export, no invented overdue threshold |
| Repeat contact | Calendar planned date | Retained in calendar only; quarterly obligation remains on Home |
| Counters | Existing module counts | No new top summary metrics |

Cases remain separate with funding, program and Case identifiers. My Tasks shows five results initially with View all. Empty today state does not force a future view. Checks: 62 tests and production build passed; browser visual QA remains pending.
