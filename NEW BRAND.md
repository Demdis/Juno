# Juno Brand and Interface Design Handoff

Status: implementation brief  
Audience: product designers and coding agents  
Scope: brand behavior, color system, interface styling, component behavior, visualization, imagery, accessibility, and shadcn integration  
Out of scope: final logo artwork, logo construction rules, and final font files/families. Those will be supplied separately.

> **Superseded in part (November 2026).** The DEMDIS Brand Guidelines and the Juno Figma design
> replace this brief's colours (sections 4 and 5), radius guidance (section 7), and fonts. The
> implemented tokens live in `src/routes/layout.css`, and the playground scenario
> `/__dev/components?scenario=brand-foundation` shows them. Where this brief and those sources
> disagree, follow the manual and Figma.

## 1. Product and brand context

Juno is an open-source platform for participatory democracy. People join conversations, respond to statements, vote, and explore opinion groups. The distinctive outcome is not simply showing disagreement; it is helping people understand where they belong, how groups differ, and what people across those groups still share.

The product is intended for a very broad public audience, from teenagers to elderly participants. It must be understandable without prior knowledge of civic technology, polling, statistics, clustering, or data analysis.

### Central brand idea

**Different people and viewpoints gathering around shared ground.**

The visual system should suggest:

- A round table rather than a command center.
- Equality without sameness.
- Distinct groups that remain connected.
- A strong civic foundation.
- Movement toward understanding and useful action.
- Openness, participation, and common ownership.

Working brand line, subject to final copy approval:

> Different views. Shared future.

## 2. Desired personality

Juno should feel:

- Approachable
- Grounded
- Clear
- Human
- Calm
- Trustworthy
- Inclusive
- Constructive
- Open
- Civic without being bureaucratic
- Modern without looking futuristic or technology-led

Juno should not feel:

- Like an AI analytics dashboard
- Like corporate SaaS
- Like a political party or campaign
- Like a government form portal
- Academic or statistically intimidating
- Childish, gamified, or excessively playful
- Futuristic, neon, glassy, or data-obsessed
- Environmental or botanical by default

## 3. Core design principles

### 3.1 Familiar interface, distinctive results

The conversation and voting interface should use familiar components and obvious actions. Juno's most distinctive visual expression should appear in opinion groups, relationships, and shared-ground results—not in unusual navigation or experimental controls.

### 3.2 Plain language before visualization

Every visualization must have a plain-language heading, short explanation, and accessible alternative. Never expect a participant to infer the meaning of a cluster map from shape or color alone.

Prefer:

- "People who answered similarly are shown together."
- "These statements connect people across all three groups."
- "You are closest to Group B, but you share these views with Group A."

Avoid unexplained terms such as vectors, embeddings, PCA, similarity scores, or statistical clusters in participant-facing copy.

### 3.3 Equal dignity for every viewpoint

The interface must not visually imply that one opinion group is correct, positive, central, or more legitimate merely because of color, placement, or size.

### 3.4 Color supports meaning; it does not carry meaning alone

Any meaningful state must combine color with at least one of:

- A text label
- An icon
- A pattern or border treatment
- Position within a clearly labelled structure

### 3.5 Accessibility is part of the default design

Accessibility should be built into the tokens and components. Do not add a separate accessibility overlay or alternate "accessible mode" as a substitute for accessible defaults.

## 4. Color system

### 4.1 Naming convention

Use straightforward names in code and design files:

- Juno Cream
- Juno White
- Juno Black
- Juno Gray
- Juno Border
- Juno Blue
- Juno Green
- Juno Orange

The earlier descriptive names "Bone," "Ink," "Powder Blue," "Sage," and "Clay" may be used in brand storytelling, but implementation should use the simple names above.

### 4.2 Foundation colors

| Token         | Name       |     Value | Primary use                                |
| ------------- | ---------- | --------: | ------------------------------------------ |
| `juno-cream`  | Cream      | `#F3EFE6` | Main application background                |
| `juno-white`  | Warm White | `#FCFAF5` | Cards, dialogs, raised surfaces            |
| `juno-black`  | Black      | `#1B1C12` | Main text, primary buttons, strong borders |
| `juno-gray`   | Gray       | `#62635B` | Supporting text                            |
| `juno-border` | Border     | `#D8D3C9` | Borders, dividers, input outlines          |

Foundation colors should occupy approximately 70–85% of most product screens. The application should feel calm and mostly neutral.

### 4.3 Identity colors

Each identity family has three levels:

- **Soft:** quiet backgrounds and selected surfaces
- **Base:** the logo, large graphic shapes, dots, illustrations, and data marks
- **Strong:** text, small icons, high-contrast borders, and focus treatments

| Family |      Soft |      Base |    Strong |
| ------ | --------: | --------: | --------: |
| Blue   | `#E4EAF5` | `#B9C9E6` | `#38527A` |
| Green  | `#E7ECE3` | `#9BAA8F` | `#3E5849` |
| Orange | `#F4E3DC` | `#C57E64` | `#7E4736` |

The base colors should normally be used on large areas or non-text graphic elements. Do not assume base colors have sufficient contrast for small text. Use the corresponding strong color for text placed on a soft background.

### 4.4 Functional status colors

Functional system feedback must remain separate from opinion-group identity. In particular, Juno Green must not automatically mean "agree" or "success," and Juno Orange must not automatically mean "disagree" or "error."

| Status              |      Soft |    Strong | Use                            |
| ------------------- | --------: | --------: | ------------------------------ |
| Information         | `#E4EAF5` | `#38527A` | Neutral notices and help       |
| Success             | `#E5F2E9` | `#245C42` | Completed system actions       |
| Warning             | `#FAEFD4` | `#6F4B00` | Warnings requiring attention   |
| Error / destructive | `#F8E2DE` | `#8B332A` | Errors and destructive actions |

Use functional status colors only for system state. Never assign them to opinion groups.

### 4.5 Extended data colors

Blue, Green, and Orange are the primary group palette. If a visualization genuinely requires more than three simultaneously distinguishable groups, the following colors may be introduced only as data colors:

| Family   |      Soft |      Base |    Strong |
| -------- | --------: | --------: | --------: |
| Ochre    | `#F8EFD7` | `#D6A84B` | `#6E5311` |
| Lavender | `#EEEAF5` | `#B9AECF` | `#54466F` |
| Teal     | `#E2EFEC` | `#86AAA3` | `#2F5E58` |

These are not primary brand colors. Do not use them decoratively on routine screens. When there are many groups, also use labels, numbering, shape, outline, or pattern differences.

### 4.6 Color-use restrictions

Do not:

- Map Green to agree, Blue to unsure, and Orange to disagree.
- Use color alone to distinguish voting actions.
- Use identity colors for destructive actions.
- Fill every card or section with a different brand color.
- Place small light-colored text on the base identity colors without testing contrast.
- Assign a permanent moral or political meaning to any identity color.
- Use red-versus-green comparisons for opposing viewpoints.

## 5. shadcn semantic token mapping

Juno should preserve shadcn's semantic component model. Foundation colors theme the component system; identity colors remain additional brand and visualization tokens.

### 5.1 Light theme

```css
:root {
	--background: #f3efe6;
	--foreground: #1b1c12;

	--card: #fcfaf5;
	--card-foreground: #1b1c12;
	--popover: #fcfaf5;
	--popover-foreground: #1b1c12;

	--primary: #1b1c12;
	--primary-foreground: #f3efe6;

	--secondary: #e7e3da;
	--secondary-foreground: #1b1c12;

	--muted: #ece8e0;
	--muted-foreground: #62635b;

	--accent: #e4eaf5;
	--accent-foreground: #38527a;

	--destructive: #8b332a;
	--destructive-foreground: #ffffff;

	--border: #d8d3c9;
	--input: #d8d3c9;
	--ring: #38527a;

	--radius: 0.75rem;
}
```

### 5.2 Dark theme

Dark mode should remain warm and olive-black rather than becoming blue-black or pure black.

```css
.dark {
	--background: #171810;
	--foreground: #f3efe6;

	--card: #202118;
	--card-foreground: #f3efe6;
	--popover: #202118;
	--popover-foreground: #f3efe6;

	--primary: #f3efe6;
	--primary-foreground: #1b1c12;

	--secondary: #2b2d23;
	--secondary-foreground: #f3efe6;

	--muted: #282a21;
	--muted-foreground: #b9baaf;

	--accent: #29384f;
	--accent-foreground: #e4eaf5;

	--destructive: #c65d50;
	--destructive-foreground: #ffffff;

	--border: #3a3b31;
	--input: #3a3b31;
	--ring: #b9c9e6;
}
```

### 5.3 Juno custom tokens

```css
:root {
	--juno-cream: #f3efe6;
	--juno-white: #fcfaf5;
	--juno-black: #1b1c12;
	--juno-gray: #62635b;
	--juno-border: #d8d3c9;

	--juno-blue-soft: #e4eaf5;
	--juno-blue: #b9c9e6;
	--juno-blue-strong: #38527a;

	--juno-green-soft: #e7ece3;
	--juno-green: #9baa8f;
	--juno-green-strong: #3e5849;

	--juno-orange-soft: #f4e3dc;
	--juno-orange: #c57e64;
	--juno-orange-strong: #7e4736;

	--status-success-soft: #e5f2e9;
	--status-success: #245c42;
	--status-warning-soft: #faefd4;
	--status-warning: #6f4b00;
	--status-error-soft: #f8e2de;
	--status-error: #8b332a;
}
```

Expose the custom tokens in Tailwind 4:

```css
@theme inline {
	--color-juno-cream: var(--juno-cream);
	--color-juno-white: var(--juno-white);
	--color-juno-black: var(--juno-black);
	--color-juno-gray: var(--juno-gray);
	--color-juno-border: var(--juno-border);

	--color-juno-blue-soft: var(--juno-blue-soft);
	--color-juno-blue: var(--juno-blue);
	--color-juno-blue-strong: var(--juno-blue-strong);
	--color-juno-green-soft: var(--juno-green-soft);
	--color-juno-green: var(--juno-green);
	--color-juno-green-strong: var(--juno-green-strong);
	--color-juno-orange-soft: var(--juno-orange-soft);
	--color-juno-orange: var(--juno-orange);
	--color-juno-orange-strong: var(--juno-orange-strong);

	--color-status-success-soft: var(--status-success-soft);
	--color-status-success: var(--status-success);
	--color-status-warning-soft: var(--status-warning-soft);
	--color-status-warning: var(--status-warning);
	--color-status-error-soft: var(--status-error-soft);
	--color-status-error: var(--status-error);
}
```

Do not replace component classes with hard-coded brand utilities when an appropriate shadcn semantic token exists. For example, use `bg-primary`, not `bg-juno-black`, for the standard primary button.

## 6. Layout and spacing

Use a 4px base scale, with most layout decisions landing on an 8px rhythm.

| Token | Value | Typical use                           |
| ----- | ----: | ------------------------------------- |
| 1     |   4px | Tight icon gaps                       |
| 2     |   8px | Compact internal spacing              |
| 3     |  12px | Control padding and small gaps        |
| 4     |  16px | Standard component padding            |
| 6     |  24px | Card sections and mobile page gutters |
| 8     |  32px | Major section separation              |
| 10    |  40px | Large section spacing                 |
| 12    |  48px | Desktop page sections                 |
| 16    |  64px | Major landing-page rhythm             |

### Content widths

- Participant-facing reading content: approximately 640–760px.
- Application content area: approximately 1120–1280px maximum.
- Mobile page gutters: 16–20px.
- Desktop page gutters: 24–48px depending on viewport.
- Avoid excessively wide discussion text.

## 7. Shape, radius, borders, and elevation

The interface should feel soft enough to be welcoming but structured enough to feel trustworthy.

### Radius

- Base radius: 12px.
- Buttons and inputs: 10–12px.
- Cards: 14–16px.
- Dialogs and large panels: 18–20px.
- Pills, tags, avatars, and compact status chips: fully rounded only when the component is genuinely pill-shaped.

Avoid making every rectangular surface fully rounded. Excessive rounding makes the product feel juvenile or like consumer fintech.

### Borders

- Standard border: 1px `juno-border`.
- Selected border: 2px or a 1px border plus focus ring.
- Do not use brand-color borders as the only selected-state indicator.

### Shadows

Use borders and surface contrast before shadows.

```css
--shadow-low: 0 1px 2px rgb(27 28 18 / 0.08);
--shadow-medium: 0 8px 24px rgb(27 28 18 / 0.1);
```

- `shadow-low`: menus, small floating cards, sticky elements.
- `shadow-medium`: dialogs and major overlays.
- Routine content cards should usually have no shadow.

## 8. Component behavior

### 8.1 Buttons

**Primary**

- Background: `primary`
- Text: `primary-foreground`
- Used for one main action per region.
- Examples: Join the conversation, Continue, Submit response.

**Secondary**

- Background: `secondary` or card surface
- Text: `secondary-foreground`
- Border when needed for separation.

**Outline**

- Transparent background
- Standard border
- Ink text

**Ghost**

- Used only for low-priority actions and compact toolbars.
- Hover uses `accent` / `accent-foreground`.

**Destructive**

- Reserved for genuine deletion or irreversible action.
- Must not be used for "I disagree."

Buttons should have a minimum target size of 44×44px. Important mobile actions may stretch to full width.

### 8.2 Voting controls

Agree, not sure/pass, and disagree must have equal visual weight before selection.

Required:

- Full text label
- Distinct icon
- Minimum 44px target height
- Visible keyboard focus
- Selected state using border/ring plus label/icon change
- Screen-reader-accessible selected state

Do not use Green for agree and Orange/red for disagree. A recommended default is three neutral outline controls. On selection, use the same `accent` background and `ring` color for all three; the icon and label communicate which action was selected.

### 8.3 Cards

- Use Warm White on the Cream background.
- Prefer a 1px border over a shadow.
- Standard padding: 16px mobile, 20–24px desktop.
- Keep card hierarchy shallow. Avoid placing cards inside cards unless functionally necessary.
- Discussion cards should foreground the statement or contribution, not metadata.

### 8.4 Inputs

- Minimum 44px height.
- Labels remain visible; placeholders are not labels.
- Use plain instructions and specific errors.
- Preserve entered data after validation errors.
- Focus uses a clearly visible Blue Strong ring.

### 8.5 Tags and chips

- Topic tags may use soft identity colors with strong matching text.
- Opinion-group chips must include a group name or number.
- Status chips use functional status colors, not identity colors.
- Avoid more than one or two tags per compact card.

### 8.6 Tabs

- Use text labels, not icons alone.
- Active state should combine weight, border/indicator, and accessible state—not color alone.
- Avoid large numbers of tabs; switch to navigation or filters when needed.

### 8.7 Navigation

- Participant-facing navigation should remain small and predictable.
- Prefer 4–5 primary destinations.
- Use icons with labels in mobile bottom navigation.
- Administrative complexity must not leak into the participant interface.

## 9. Opinion groups and data visualization

Visualization is Juno's distinctive product language, but it should feel explanatory rather than analytical.

### 9.1 Group assignment

- Assign group colors dynamically for each conversation.
- A group color does not persist as a person's identity across unrelated conversations.
- Always show group labels such as Group A, Group B, or a descriptive participant-approved name.
- Do not describe groups with judgmental labels.

### 9.2 Cluster shapes

- Use softly bounded fields, dots, and overlaps.
- Participants may be represented as dots within a group field.
- The user's position requires an additional outline, marker, or label—not color alone.
- Avoid force-directed "network hairballs," glowing nodes, particle effects, and 3D charts.

### 9.3 Shared ground

Shared-ground views should visually prioritize bridging statements rather than emphasizing distance between groups.

Recommended hierarchy:

1. Plain-language result heading.
2. Short explanation of why the result matters.
3. Shared statements with agreement values per group.
4. Optional group visualization.
5. Methodology disclosure and accessible table.

### 9.4 Data alternatives

Every chart must provide:

- A text summary.
- An accessible table or list where appropriate.
- Clear values, counts, and denominators.
- An explanation of missing or insufficient data.
- No reliance on hover for essential information.

## 10. Brand motifs and graphic language

The supporting graphic language may use:

- Unequal rounded segments arranged in loose circular or connective structures.
- Small dots representing participants.
- Gaps and negative space representing shared ground.
- Paths or bridges connecting distinct groups.
- Cropped large-scale segments as page framing devices.
- Restrained paper or print texture in editorial and marketing materials.

Keep these motifs secondary to content inside the application. They may be more expressive on the website, documentation, reports, event materials, and open-source community pages.

Avoid:

- Literal flowers and leaves.
- Decorative blobs without meaning.
- Repeating the complete logo mark as wallpaper throughout the product.
- Making every empty space contain a brand illustration.
- Tech-network graphics, orbit lines, glowing points, and AI imagery.

## 11. Imagery and illustration

### Photography

Prefer:

- Real intergenerational conversation.
- People listening as well as speaking.
- Community settings, public spaces, libraries, schools, neighborhood halls, and ordinary homes.
- Natural expressions and candid compositions.
- Diverse participation without tokenistic staging.

Avoid:

- Groups smiling at a laptop camera.
- Handshake imagery.
- Ballot boxes, flags, gavels, government buildings, and party symbolism.
- Highly staged corporate meetings.
- Images of technology as the hero.

### Illustration

- Use simple, flat, editorial illustration with restrained texture.
- People should feel varied and human, not like identical corporate characters.
- Illustration should explain a concept or lower anxiety, not merely decorate.

## 12. Iconography

- Use a consistent outline icon family.
- Recommended optical weight: approximately 1.75–2px at 24px.
- Standard sizes: 16, 20, and 24px.
- Critical actions must include text labels.
- Do not invent custom icons when a conventional symbol is clearer.
- Avoid excessively rounded, cute, or filled emoji-like iconography.

## 13. Motion

Motion should clarify cause and effect and help people understand how groups form or connect.

Recommended timing:

- Hover and press feedback: 100–150ms.
- Menus, accordions, and small panels: 160–220ms.
- Dialogs and larger transitions: 200–280ms.
- Visualization transitions: 300–500ms when needed for comprehension.

Recommended easing:

```css
--ease-standard: cubic-bezier(0.2, 0, 0, 1);
```

Requirements:

- Honor `prefers-reduced-motion`.
- Do not animate charts continuously.
- Avoid particles, bouncing controls, celebratory confetti, and spinning group marks.
- Never make a loading indicator resemble the Juno identity mark.

## 14. Accessibility requirements

Target WCAG 2.2 AA as the minimum implementation standard.

Required:

- Verify contrast for every foreground/background token pair.
- Do not use base Blue, Green, or Orange for small text without testing.
- Minimum 44×44px interactive targets for important controls.
- Fully visible keyboard focus.
- Logical heading hierarchy.
- Unique, descriptive page titles.
- Form labels that remain visible.
- Error summary and field-level errors.
- Screen-reader names for all icon buttons.
- No essential interaction that requires drag, hover, or fine pointer control.
- Charts with text summaries and accessible alternatives.
- Zoom and reflow testing at 200% and 400%.
- Reduced-motion support.
- High-contrast and forced-colors testing.

Test with actual users across ages and levels of digital confidence. Automated accessibility tests are necessary but not sufficient.

## 15. Voice and interface copy

The tone should be calm, direct, respectful, and nonjudgmental.

Prefer:

- Short sentences.
- Familiar verbs.
- Specific action labels.
- Explanations of what will happen next.
- Reassurance around privacy and anonymity where relevant.
- Neutral language when describing disagreement.

Examples:

- "Join the conversation"
- "Share your view"
- "See what connects the groups"
- "You can change your response later"
- "People in these groups answered similarly"
- "There is not enough information to form groups yet"

Avoid:

- "Submit data"
- "Run analysis"
- "View cluster"
- "Your ideological position"
- "Winning opinion"
- "Opposing side"

## 16. Responsive behavior

- Design participant journeys mobile-first.
- Keep one primary task per screen when practical.
- Voting controls stack vertically on narrow screens.
- Do not shrink cluster maps until labels become unreadable; switch to a simplified view or list.
- Keep important actions in a predictable location.
- Avoid horizontal scrolling except for explicitly scrollable data regions with clear affordances.
- Use progressive disclosure for methodology and advanced filtering.

## 17. Implementation guidance for the coding agent

### Phase 1: foundations

1. Inventory existing hard-coded colors, radii, spacing, shadows, and font declarations.
2. Replace existing global color values with shadcn semantic tokens.
3. Add Juno custom identity and functional status tokens.
4. Implement light and dark token sets.
5. Add the spacing, radius, and shadow tokens.
6. Confirm `components.json` uses CSS variables.

### Phase 2: component primitives

Update and visually test:

- Button variants
- Inputs, textareas, checkboxes, and radios
- Cards
- Dialogs and sheets
- Dropdowns and popovers
- Tabs
- Tags and badges
- Alerts and toasts
- Pagination
- Navigation
- Loading, empty, error, and success states

Do not overwrite customized shadcn components without reviewing the existing changes first.

### Phase 3: product-specific components

Create documented components for:

- Statement voting
- Conversation cards
- Participant/group chips
- Opinion-group legend
- Cluster visualization container
- Shared-ground statement card
- Participation progress
- Privacy/anonymity notice
- Methodology disclosure
- Accessible chart summary

### Phase 4: QA

Verify:

- Light and dark modes
- Keyboard navigation
- Focus visibility
- Screen-reader names and states
- Color contrast
- 200% and 400% zoom
- Mobile widths from 320px upward
- Long translations and text expansion
- Reduced motion
- Empty, loading, error, partial-data, and insufficient-data states
- Large conversations and large numbers

## 18. Definition of done

The redesign is ready when:

- All routine UI colors come from semantic tokens.
- Brand colors are available through named Juno utilities.
- No opinion or vote state relies on color alone.
- No identity color has an accidental positive/negative meaning.
- Participant-facing components are understandable without documentation.
- Opinion-group and shared-ground views have accessible text alternatives.
- Light and dark modes are complete.
- Keyboard and focus behavior are consistent.
- Component states are documented and covered in Storybook or an equivalent component gallery.
- Logo and typography can be inserted later without requiring a redesign of the token or component architecture.

## 19. External assets still required

The following should be supplied separately before final production release:

- Final vector logo files and one-color variants.
- Logo safe-area and minimum-size rules.
- Final font families, files, licensing, weights, and loading strategy.
- Approved tagline and product messaging.
- Final photography and illustration library.
- Validated accessibility contrast report.
