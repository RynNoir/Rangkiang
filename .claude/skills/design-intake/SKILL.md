---
name: design-intake
description: Use before creating any new page, layout, or major UI component in apps/web, or when choosing or changing the visual direction. Collects design references from the engineer, agrees on a direction, and records it in apps/web/DESIGN.md.
---

# Design Intake

Agree on the visual direction with the engineer before writing UI code. Never invent a full direction silently.

## 1. Check what is already decided
- Read `apps/web/CLAUDE.md` and `docs/PRD.md` §9.
- If `apps/web/DESIGN.md` exists, reuse it. Ask only about what it does not cover. Skip to step 5 if it covers the task.

## 2. Ask for references, then wait
Ask for any of:
1. Figma link or frame, or an exported PNG.
2. Screenshots or sketches of the target screen.
3. Reference sites or apps, and what they like about each.
4. Brand colors, logo, or a moodboard.

Do not write UI code until the engineer answers.

## 3. If they have no references
Propose 2–3 short directions in text. For each give: the idea, palette (named hex values), type scale, layout, how Minangkabau culture appears, and one trade-off. Use the `frontend-design` skill to keep them distinctive. Recommend one and let the engineer choose.

## 4. Record the decision
After approval, write `apps/web/DESIGN.md` with: direction and references, colors, type scale, spacing and radius, components, verification labels, and open questions.

## 5. Build
Use the `frontend-design` skill with `DESIGN.md` as the brief. If a screen needs something `DESIGN.md` does not cover, agree on it and update the file.

## Fixed constraints
These override the `frontend-design` skill wherever they conflict:
- Font is Poppins.
- Modern educational SaaS: professional and clean. No heavy gradients, glassmorphism, or unnecessary emojis.
- Readable tables; responsive on desktop and mobile; skeleton, empty, and error states.
- Must not look like a generic AI chatbot template. No fake statistics.
- `verified`, `unverified`, and AI-generated creative expression labels are always visible and visually distinct, using text or an icon as well as color.
- Cultural motifs: do not state a motif's name or meaning as fact without a source. Flag it for checking by the team's cultural validator.
