# Career Advisor CMS

An independent React + Vite desktop-web frontend prototype for Career Advisors, including client management, combined 201/999 enrollment records, draft enrollment, case detail, activities, exits and follow-ups.

## Run locally

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
```

## Data & privacy

**Synthetic test data only.** Local browser storage is used for UI prototyping. Do not upload real client documents, signatures, work permits, SSNs, or personal information. Uploaded demo files and their retained versions are stored in this browser’s IndexedDB; records and demo preferences use localStorage. A secure backend and permissions system would be required before real-world use.

## Deployment

Vercel (Vite framework, `npm run build`, output `dist`). GitHub integration can be connected after initial deployment. See `docs/WORKFLOWS.md` for agreed business rules.

## Saved UI baseline

[CA CRM · UI V1 — before original integration](https://github.com/Cthrnxy/career-advisor-cms/tree/snapshot/ui-v1-before-original-integration-2026-12-01) preserves commit `08d50e7`. Continue development on `ui-redesign`; do not edit the snapshot branch. This is a source-code checkpoint, not a client-data backup.

See [feature port status](docs/FEATURE_PORT_STATUS.md) for the separate-page feature mapping and remaining gaps.

## Version history

See [更新日志 / Changelog](CHANGELOG.md) for UI V1.2 and earlier changes, validation and remaining gaps.
