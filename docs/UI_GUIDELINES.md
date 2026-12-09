# UI Quality Bar

Every visual element must help someone understand what the screen does, where they are, or what to do next. If a flourish only announces that it was designed, remove it.

Derived from ["LLM UI Smells"](https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb) and the existing Velora design system.

## Copy

- Write about the user's records and tasks, never the stack, server, database, or prompt. No "multi-tenant", "RLS", "RBAC", "Next.js", "API", "client-side", "localhost", or `bun run` in user-facing text.
- Use plain nouns and verbs: "Sign in", "Add a lead", "Track value and close dates". Avoid "Elevate", "Supercharge", "Unleash", "Seamless", "Effortless", "Empower", "Unlock".
- Do not put slogans on task screens. A sign-in page needs a title, two fields, and a submit button — not a pitch.
- Labels describe the action, not the implementation: "Add a contact", not "Create a contact entity".
- Empty states say what will appear and how to add it. No motivational filler.

## Status and telemetry

- Badges are for exceptional or changing state: `Disconnected`, `Syncing (3 left)`, `Expired`.
- Normal, permanent state gets no badge (`Active` on every row, `System` on every dashboard, `Verified` on an internal tool).
- Never pulse or ping a badge unless it represents an in-flight background process. Loading skeletons may use `animate-pulse`; product logos and static badges may not.

## Layout and containers

- One card level per screen. Use spacing, dividers, and type scale before adding another bordered box.
- Navigation lists (modules, settings shortcuts) are rows with dividers, not grids of identical cards.
- Do not number sections unless the order matters. Fieldset legends are labels, not step numbers.
- Keep a single accent color (`--accent`, blue) with neutral surfaces. No purple/indigo defaults, no aurora blobs, no decorative gradients, no glassmorphism outside the sticky topbar and dialog backdrop.
- Icons come from `lucide-react` and must add meaning. Inline monochrome icons are fine; colored icon tiles on every card are not.
- No emoji in headings, buttons, navigation, or status text.

## Type

- No uppercase, tracked, monospace eyebrows above headings or cards.
- Monospace is reserved for values where character alignment matters: IDs, emails, slugs, codes, timestamps, credentials.
- Use sentence case for labels and section headings. Keep the existing Geist pairing.

## Motion

- Animate only to explain a state change, entrance, exit, or press.
- No hover translate/nudge on nav items, menu items, or cards. Background, border, and shadow changes are enough.
- Respect `prefers-reduced-motion` (handled globally in `globals.css`).

## Brand and auth

- Use `components/crm/brand-mark.tsx` for the product mark. Do not use a Sparkles icon as a logo.
- Auth and onboarding screens do one job. No split-screen marketing panels, security bullet lists, or decorative circles.

## Review checklist

| Check | Pass condition |
| --- | --- |
| Motivation | Every animation, border, and color communicates state or hierarchy. |
| Leakage | No user-facing string mentions the stack, server, repo, or internal terms. |
| Telemetry | Badges only for dynamic, exceptional, or non-default states. |
| Copy voice | Literal, plain, and short. No superlatives or slogans. |
| Containers | Content is separated by spacing and rules, not nested cards. |
| Icons | Monochrome, meaningful, from the installed icon set. No emoji. |
| Type | No decorative eyebrows. Monospace only for aligned values. |
| Motion | No hover nudges or decorative movement. |
