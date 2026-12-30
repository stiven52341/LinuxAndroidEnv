# Design system

Every app, on desktop and mobile, must look **modern**, be **minimalist** so that it is understood at a glance, and be **responsive**. This document says what that means here. Apps do not share code: each project starts with a copy of the theme of its template.

## Principles

1. **One purpose per screen.** The most important thing is the largest. Everything else is quieter.
2. **Remove before adding.** No decoration, no shadows to separate things, no text that repeats what is already visible. Space and size create the hierarchy.
3. **Color has a meaning.** Neutral surfaces and one accent color per app, used for the main action and the current selection. Red is only for problems and deletion.
4. **Plain words.** Short labels in sentence case. A button says what it does.
5. **Inputs that prevent mistakes.** Each field only accepts its kind of data: numeric fields use `type="number"` on mobile and a numeric `TextFormatter` on desktop. Money is read from them as text, never as a floating point number.
6. **Accessible.** Text contrast of at least 4.5:1, touch targets of at least 48 px, never color alone, and layouts that work with the system font at 130%.
7. **Light and dark**, following the system.

## Tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| Background | `#f4f6f6` | `#101413` | Window or page |
| Surface | `#ffffff` | `#1a201f` | Groups of content |
| Text | `#16201e` | `#eef2f1` | Main text |
| Muted | `#5a6764` | `#9aa8a5` | Secondary text |
| Line | `#e2e7e6` | `#2a3230` | Separators and tracks |
| Danger | `#b3261e` | `#ff8a80` | Problems and deletion |

| App | Accent, light | Accent, dark |
|---|---|---|
| Template | `#2f5bd0` | `#9bb4ff` |
| Finance | `#0b6b5d` | `#6fd3c0` |
| Fitness | `#6a3fbf` | `#b79bff` |

- **Font:** the one of the system.
- **Sizes:** 32 px for the main figure, 24 px for titles, 16 px for text, 14 px for secondary text.
- **Spacing:** multiples of 4 px; 16 px at the edges and between groups.
- **Corners:** 16 px for groups, 12 px for controls.

## Responsive layout

| Width | Navigation | Content |
|---|---|---|
| Under 768 px | Bar at the bottom | One column, full width |
| 768 px or more | Rail at the side | Centered, at most 720 px wide |

Desktop windows can shrink to 360 × 480 px without losing any function.

## Where it lives

- Mobile: `src/theme/variables.scss` (tokens) and `src/theme/components.scss` (Ionic components).
- Desktop: `theme.css`, in the resources of the project.
