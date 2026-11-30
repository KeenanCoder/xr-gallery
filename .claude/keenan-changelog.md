# Keenan's change log

Only changes made by Keenan (with Keer) on top of upstream `dev`, newest first.
To see exactly what a PR changed: `git diff dev...<branch>`, or the PR's "Files changed" tab.
To see what a timeline commit changed: `git show <commit>`.

## Timeline (major code changes, newest first)

| Date | Commit | Branch | Files | Change |
|---|---|---|---|---|
| — | — | — | — | No code changes yet |

## PR entries

Entry format:

```
## YYYY-MM-DD · polish/<branch> · PR #N (open | merged | closed)
**Why:** one line
**What changed:** bullets, with file paths
**Verified:** tsc ✓ build ✓ · manual: desktop / 390 px notes
```

---

## 2026-11-29 · polish/workflow-notes · [PR #25](https://github.com/ipmdgit/xr-gallery/pull/25) (open)
**Why:** Shared working rules, plus a record of our changes, to keep sessions short and the reviews clear.
**What changed:**
- Added `.claude/CLAUDE.md`: scope, design invariants, git flow, pre-PR checks, communication rules.
- Added `.claude/keenan-changelog.md` (this file), with a timeline of major code changes and per-PR entries.
**Verified:** docs only, no runtime change.
