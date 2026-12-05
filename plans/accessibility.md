# FlowBoard accessibility plan

Target: WCAG 2.2 Level AA. The findings come from reading the source and computing token contrast, not from a full browser or screen reader audit.

## Phase 1: dialogs and focus
- [x] Native modal `<dialog>`: focus stays inside and returns to the opener (2.4.3, 2.4.11)
- [x] Backdrop closes on a completed click, not on mouse-down (2.5.2)
- [x] Focus returns after confirmations, failed saves, saved cards and deleted cards (2.4.3)

Checked in headless Chrome against a mocked backend. Not yet checked with VoiceOver, Safari or Firefox.

## Phase 2: board semantics

| Change | Files | WCAG |
|---|---|---|
| Keep `article` as drag container; title becomes a real `<button>` stretched over the card, metadata linked by `aria-describedby`; drop custom `tabIndex` / `onKeyDown`; keep `data-card-id` focus targeting working | `ui/KanbanCard.tsx`, `.module.css`, `Board.tsx` | 4.1.2 |
| Add `.visually-hidden`; label priority, due date, assignee and counts | `styles/base.css`, `KanbanCard`, `CountBadge` | 1.3.1 |
| "Add card to {column}" accessible name; "No cards" replaces "Drop cards here" | `ui/Column.tsx` | 2.4.6 |
| Cards and board tiles become `ul` / `li` | `Column.tsx`, `BoardsPage.tsx` | 1.3.1 |
| `BoardTile` becomes a router `Link`; breadcrumb becomes an `ol` with `aria-current="page"` | `ui/BoardTile.tsx`, `BoardPage.tsx` | best practice |
| One `main` per view including sub-bar, loading and error states; board name is the `h1`; skip link | `App.tsx`, `BoardPage.tsx`, `Board.tsx` | 1.3.1, 2.4.1 |

Done when every view has one `main` and one `h1`, and each card is announced as a button with its details.

## Phase 3: forms and announcements

| Change | Files | WCAG |
|---|---|---|
| Replace the incomplete `tablist` with two `aria-pressed` buttons and a visible selected border | `Auth.tsx`, `Auth.module.css` | 4.1.2, 1.4.11 |
| `autocomplete`: `email`, `current-password` / `new-password` | `Auth.tsx` | 1.3.5 |
| `Field` gains `hint`, `error`, required marking, `aria-describedby`, `aria-invalid`; validate trimmed values; focus first invalid field | `ui/Field.tsx`, `Auth.tsx`, both modals | 3.3.1–3.3.3 |
| State the 8-character password minimum (`ux-backlog.md` says 6; confirm the Supabase setting) | `Auth.tsx` | 3.3.2 |
| Persistent polite live region for loading, saving, sign-up notice, move and delete; not for teammates' realtime changes | new provider in `components/`, `Status.tsx`, `BoardPage.tsx` | 4.1.3 |
| Busy submit buttons stay focusable (`aria-disabled`, guarded handler) | `Auth.tsx`, both modals | 2.4.3 |

Done when each error is tied to its field and each status message is spoken once.

## Phase 4: titles and visuals

| Change | Files | WCAG |
|---|---|---|
| `usePageTitle` hook per view; focus the new `h1` on route change, including after creating a board (needs Phase 2) | new hook, pages, `Auth.tsx` | 2.4.2, 2.4.3 |
| `outline: 2px solid transparent` beside `--focus-ring` instead of `outline: none`; check selected and drag-over states in forced colors | component CSS modules | 2.4.7 |
| Font-size tokens in `rem`; navbar `min-height`; board name wraps | `tokens.css`, `Navbar.module.css`, `pages.module.css` | 1.4.4, 1.4.10, 1.4.12 |

Done when the app is usable at 320px, 400% zoom, 200% text size and in forced colors.

## Phase 5: regression tests
- Dev dependencies `@playwright/test` and `@axe-core/playwright`; script `npm run test:a11y`.
- Mock Supabase with `page.route` and a seeded session; never touch the real project.
- Scan sign-in, board list, board, both dialogs and error states; assert focus containment and return, Escape, and keyboard card editing.

## Optional
A per-card "Move to" menu. Not needed for AA, since Edit card → Status already moves cards without dragging. Decide after Phase 2.

## Manual checks after all phases
- Keyboard only: sign in, create a board, add, edit, move and delete a card.
- VoiceOver in Safari: titles, headings, card names, errors and status messages.
- Forced colors, zoom, text size and WCAG text-spacing overrides.
