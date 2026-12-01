---
name: vue-saas-redesign
description: Redesign a Vue 3 application's UI into a modern SaaS-style interface with a vertical navigation sidebar on the left in place of a top nav bar, consistent spacing, clean card layouts and a polished professional look. Use when asked to redesign, restyle, modernize or "make professional" a Vue app, or to move its navigation from the top to a left sidebar.
---

# Vue 3 SaaS Redesign

Restyle an existing Vue 3 app without changing what it does. Layout, spacing and visual language change; data flow, routes, filters, translations and component behavior stay as they are.

## Ground rules

- Read the project's `CLAUDE.md` first. Its design system and delegation rules win over the defaults here (for example, a rule that `.vue` edits go through a specific subagent).
- If the `frontend-design` skill is available, load it for aesthetic direction. Use this skill for structure and verification. A direction the user already chose overrides both.
- Add no UI library, CSS framework or icon package unless the user asks. Plain CSS variables and inline SVG are enough.
- Do not rename routes, props, emits, translation keys or API calls.

## 1. Audit before editing

1. List every route (`main.js` or `router/`) and every modal, dropdown and popover.
2. Find the app shell (usually `App.vue`) and note which styles are global and which are scoped.
3. Find everything that depends on the current layout:
   - `position: sticky` / `fixed` with a `top` equal to the header height
   - dropdowns anchored `right: 0` or opening downward
   - `max-width` containers, `vh` heights, `z-index` values
   - media queries written to make the top nav fit
4. Collect the hard-coded colors, radii, shadows and spacing values in use.
5. Screenshot every route. These are the baseline.

## 2. Define tokens

Put these on `:root` in the global stylesheet, then use them everywhere. Adjust values to the project's palette.

```css
:root {
  /* 4px spacing scale */
  --space-1: 0.25rem; --space-2: 0.5rem; --space-3: 0.75rem;
  --space-4: 1rem;    --space-5: 1.5rem; --space-6: 2rem;

  --text-xs: 0.75rem; --text-sm: 0.875rem; --text-md: 1rem;
  --text-lg: 1.125rem; --text-xl: 1.5rem;  --text-2xl: 2rem;

  --color-bg: #f8fafc;     --color-surface: #ffffff;
  --color-border: #e2e8f0; --color-text: #0f172a;
  --color-muted: #64748b;  --color-accent: #2563eb;
  --color-accent-soft: #eff6ff;

  --radius-sm: 6px; --radius-md: 10px;
  --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.05);
  --shadow-md: 0 4px 12px rgba(15, 23, 42, 0.08);

  --sidebar-width: 240px;
  --sidebar-width-collapsed: 68px;
}
```

One accent color. Status colors (success, warning, danger, info) are reserved for status, and always paired with text.

## 3. Build the shell

```
+----------+---------------------------------+
| brand    | toolbar / filters (sticky top)  |
| nav      +---------------------------------+
| ...      | page header                     |
|          | cards                           |
| utility  |                                 |
+----------+---------------------------------+
```

- Move navigation into its own component, such as `AppSidebar.vue`.
- Shell: `display: grid; grid-template-columns: var(--sidebar-width) minmax(0, 1fr)`. The `minmax(0, 1fr)` stops wide tables from stretching the page.
- Sidebar: `position: sticky; top: 0; height: 100vh`. Only the link list scrolls, so menus anchored in the footer are not clipped by an `overflow` container.
- Order: brand, primary links, then language, account and other utilities pinned to the bottom.
- Each link has a 20px inline SVG icon and a label. The active link gets the soft accent background and `aria-current="page"` (`router-link` sets this itself on exact matches).
- Below about 1100px, collapse to icons only. Hide labels visually but keep them available to screen readers, and add `title` for hover.
- Test the longest translation of every label.

## 4. Apply the patterns

| Element | Pattern |
|---|---|
| Page | One title and one line of description; `--space-5` between blocks |
| Card | Surface, 1px border, `--radius-md`, `--shadow-sm`, `--space-5` padding |
| Stat card | Small muted label above a large value with tabular numerals |
| Table | Muted small header, row dividers only, hover tint, numbers right-aligned, horizontal scroll inside the card |
| Form control | Same height and radius everywhere; visible `:focus-visible` ring |
| Button | Primary (accent fill), secondary (bordered); a clear disabled state |
| Modal | Same radius, padding, header and footer layout across all modals |
| States | Loading, empty and error each styled, never a blank area |

Style shared elements once in the global stylesheet and delete the scoped copies that duplicate or fight it.

## 5. Repair layout dependencies

Work through the list from the audit:

- Sticky toolbars under the old header move to `top: 0`.
- Dropdowns now in the sidebar footer open upward and align to the left edge.
- Remove media queries that only served the old top nav.
- Check that modals and popovers still stack above the sidebar.

## 6. Verify

- The production build succeeds and existing tests pass.
- Screenshot every route again at 1440px and 1024px and compare with the baseline: no missing content, overlap or horizontal page scroll.
- Open every modal and dropdown.
- Use each nav link, filter and form once.
- Switch each locale, if the app has more than one.
- Tab through the sidebar: focus is visible and ordered.
- The browser console has no new errors or warnings.

Report anything not verified.
