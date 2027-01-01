# ZR Prime Engineering Rules

Apply these four gates inside `ZR_Studio_Automation`:

1. **Plan Before Multi-File Edits:** Read affected files, callers, types, and existing tests before changing 2+ files or core behavior. Write a brief ordered plan naming target files, edge cases, and verification commands before editing.
2. **Root Cause Before Fixes:** Reproduce any bug, crash, or test failure and trace the exact root cause before writing a patch. If two fix attempts fail, stop patching symptoms and re-examine assumptions or architecture.
3. **Evidence Before Completion:** Never claim a build, test, lint, or fix passed without running the fresh verification command after the final edit and checking its full output and exit code. For bugfixes, verify a regression test or targeted check reproduces the original failure and passes after the fix.
4. **Clean UI, Accessibility, and Copy:** When editing user-facing UI, docs, video copy, or comments, enforce WCAG AA contrast (4.5:1 normal text, 3:1 large text and UI controls), `>= 44x44px` tap targets, zero horizontal overflow across mobile and desktop viewports, working keyboard focus, and concise fact-based prose without em dashes, fabricated stats, filler buzzwords, or redundant boilerplate comments. Apply `zr-ui-polish` for UI/layout refinement, `zr-svg-polish` for custom SVG icons and badges, and `zr-copywriting` (Draft, Audit, Final loop) for scripts, captions, READMEs, and docs.

## Skill Routing Order

1. Plan and code: `zr-typescript`
2. UI and visual assets: `zr-ui-polish`, `zr-svg-polish`
3. Debug: `zr-debugging`
4. Test: `zr-tdd`
5. Security: `zr-secrets-guard`
6. Docs, scripts, and captions: `zr-copywriting`
