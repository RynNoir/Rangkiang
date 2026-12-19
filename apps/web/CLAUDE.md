# apps/web — Frontend (Next.js) Instructions

Owner: Person 1 (Frontend Engineer). Read the root `CLAUDE.md` and `docs/PRD.md` §9 first.

## Design intake — WAJIB sebelum membuat UI
Before building any new page, layout, or major component, **ask the engineer for the design or design inspiration** and wait for the answer. Use the `design-intake` skill. Ask for one or more of:

1. Figma link / frame (or exported PNG).
2. Screenshots or sketches of the target screen.
3. Reference sites/apps they like (URL) and what they like about each.
4. Brand colors, logo, or a moodboard.

If they have nothing, propose 2–3 short design directions (in text, consistent with PRD §9.6) and let them choose. Do not invent a full visual direction silently.

After the reference is agreed, record it in `apps/web/DESIGN.md` (colors, type scale, spacing, components, references) and reuse it for every later screen.

## Fixed UI constraints (PRD §9.6)
- Modern educational SaaS, professional and clean. Font: Poppins.
- No heavy gradients, no glassmorphism, no unnecessary emojis. Meaningful icons (e.g. lucide-react).
- Strong hierarchy and readable tables (rundown, budget, student groups).
- Responsive desktop + mobile. Skeleton loading, empty states, error states.
- Must not look like a generic AI chatbot template.
- Dashboard must not contain fake statistics.
- Verification labels (`verified`, `unverified`, AI-generated creative expression) must be visually distinct and always visible.

## Technical rules
- Next.js App Router, strict TypeScript, Tailwind, shadcn/ui, React Hook Form + Zod.
- Talk only to the Laravel API (`NEXT_PUBLIC_API_BASE_URL`). Never call Gemini or the AI service.
- Use mock JSON matching `packages/api-contracts` until the backend endpoint is ready.
- Do not edit `apps/api`, `apps/ai-service`, or shared contracts.

## Git
Same as root: never commit or push. Finish with changed files + suggested commit message like `feat(fe): ...`.
