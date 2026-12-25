# Design system

> **Version 0.1.0, in use today.** Version 0.2.0 is proposed in [redesign-plan.md](redesign-plan.md) and starts after the design direction is approved.

**Idea.** Black lacquer and engraved gold. The arena seating plan on the home page is the signature; everything else stays quiet. Playfields are dark in both themes, like a real table.

| Token | Light | Dark |
| --- | --- | --- |
| Background | #FAF9F6 Premium White | #080808 Black |
| Card | #FFFFFF | #181818 Charcoal |
| Text | #181818 | #FFFFFF |
| Accent | #8A5A11 | #D4AF37 Metallic Gold |

Light-theme accent text is one step darker than Deep Gold #996515, which measured 4.49:1 on tinted surfaces and missed the 4.5:1 minimum. Deep Gold is still used in the logo, gradients and charts. The gradient is `linear-gradient(135deg, #996515, #D4AF37 35%, #F5D98B 65%, #B8860B)`, kept for the main button, the wordmark and winning scores.

**Type.** Space Grotesk for headings and scores, Inter for text, IBM Plex Sans Arabic for Arabic. Numbers use fixed-width digits.

**Rules.** Colours come only from `packages/design-tokens`. Small corners. Icons are Lucide. Sentence case. An error says what happened and what to do. Status is never shown by colour alone. Motion stops when the device asks for less.

**Components** are in `packages/ui`, built on Radix: buttons, fields, dialogs, drawers, menus, tabs, tables, badges, empty and error states. Game artwork and avatars are original SVG drawings in the same package.

**Charts.** Four series colours, checked for colour-vision deficiency. Each chart has a table view and a CSV download. There are never two scales on one chart.
