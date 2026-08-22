---
name: Demeter
description: A sun-warmed, evidence-first guide to where a city actually eats.
colors:
  sun-vermilion: "#D44728"
  sun-deep: "#A82F1C"
  paper-daylight: "#F3EFE5"
  paper-shadow: "#E5DED0"
  ink-soil: "#181611"
  ink-soft: "#625D53"
  rule-stone: "#C9C0B1"
  local-cedar: "#315F49"
  uncertain-wheat: "#A68142"
typography:
  display:
    fontFamily: "Demeter Display, Georgia, serif"
    fontSize: "clamp(4rem, 12vw, 11rem)"
    fontWeight: 380
    lineHeight: 0.84
    letterSpacing: "-0.05em"
  headline:
    fontFamily: "Demeter Display, Georgia, serif"
    fontSize: "clamp(2.75rem, 6vw, 6rem)"
    fontWeight: 400
    lineHeight: 0.96
    letterSpacing: "-0.04em"
  body:
    fontFamily: "Demeter Display, Georgia, serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Demeter Mono, SFMono-Regular, Consolas, monospace"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0.12em"
rounded:
  none: "0px"
  score: "999px"
spacing:
  xs: "8px"
  sm: "16px"
  md: "24px"
  lg: "48px"
  xl: "96px"
components:
  button-primary:
    backgroundColor: "{colors.ink-soil}"
    textColor: "{colors.paper-daylight}"
    rounded: "{rounded.none}"
    padding: "14px 18px"
  button-primary-hover:
    backgroundColor: "{colors.sun-deep}"
    textColor: "{colors.paper-daylight}"
    rounded: "{rounded.none}"
    padding: "14px 18px"
  input-search:
    backgroundColor: "{colors.paper-daylight}"
    textColor: "{colors.ink-soil}"
    rounded: "{rounded.none}"
    padding: "16px 0"
---

# Design System: Demeter

## 1. Overview

**Creative North Star: "The City Under the Sun"**

Demeter feels like a precise paper map opened on a city sidewalk at noon. A large vermilion sun moves behind the existing pixel-art goddess, then resolves into the selected-location marker used throughout the product. Warm paper, black ink, topographic contours, and disciplined rules create a tactile editorial identity without sacrificing clarity.

The design is expressive where the brand introduces itself and quiet where people compare restaurants. It rejects empty faux-luxury layouts, generic card walls, dashboard chrome, decorative glass, and copy that uses mythology as a substitute for meaning. The map is the product centerpiece. Every restaurant leads with a clear Demeter Score, practical details, and plain-language context.

**Key Characteristics:**

- A committed vermilion sun as the single memorable brand gesture.
- Existing black pixel artwork, never recolored or smoothed into generic illustration.
- Paper texture, contour lines, and grid rules that create depth without clutter.
- Monumental display type balanced by small, precise mono labels.
- Gapless ledgers and split layouts instead of repetitive floating cards.
- Scroll motion that moves from city scale to restaurant scale.

## 2. Colors

The palette is warm daylight with one strong sun color and a compact, accessible data palette.

### Primary

- **Sun Vermilion** (#D44728): The red sun, primary calls to action, active map location, key progress, and limited emphasis.
- **Sun Deep** (#A82F1C): Hover, pressed, and high-contrast vermilion states.

### Secondary

- **Local Cedar** (#315F49): Demeter Scores of 70 or higher in the current Nashville release. It is never used as general decoration.
- **Uncertain Wheat** (#A68142): Medium-confidence or mixed evidence data only.

### Neutral

- **Paper Daylight** (#F3EFE5): The main canvas.
- **Paper Shadow** (#E5DED0): Secondary surfaces, selected rows, and topographic layers.
- **Ink Soil** (#181611): Primary text, borders, and core controls.
- **Ink Soft** (#625D53): Supporting text that still meets contrast requirements at body sizes.
- **Rule Stone** (#C9C0B1): Dividers, map boundaries, and inactive controls.

### Named Rules

**The One Sun Rule.** Vermilion is a committed identity color, but every viewport has one visual sun or active red focal point. Do not scatter red across unrelated labels.

**The Map Marker Rule.** Ink and cedar markers must remain visible over every approved map tile. Vermilion marks the selected place, never a routine active filter or typed search term.

## 3. Typography

**Display Font:** Demeter Display (with Georgia fallback)  
**Body Font:** Demeter Display (with Georgia fallback)  
**Label/Mono Font:** Demeter Mono (with SFMono-Regular and Consolas fallbacks)

**Character:** The display face is generous, imperfect, and literary. The mono face supplies cartographic precision. Their contrast is the identity; adding a third font weakens it.

### Hierarchy

- **Display** (380, `clamp(4rem, 12vw, 11rem)`, 0.84): One decisive statement per major page or scroll chapter.
- **Headline** (400, `clamp(2.75rem, 6vw, 6rem)`, 0.96): Section titles and restaurant names.
- **Title** (400, `clamp(1.75rem, 3vw, 2.75rem)`, 1.05): List titles, feature names, and selected map places.
- **Body** (400, 1.125rem, 1.55): Explanations, capped at 68 characters per line.
- **Label** (600, 0.75rem, 0.02em): Short metadata only. Interactive labels use sentence case at 0.875rem or larger. Never use it for paragraphs.

### Named Rules

**The Plain Noun Rule.** Display language may be evocative, but labels and actions use familiar nouns and verbs: Map, Search restaurants, Cuisine, Neighborhood, Directions, Website, Report a listing issue.

**The Internal-Term Rule.** Praxis, baseline, legacy, provider status, model, review-first, and raw analysis state are publisher vocabulary. They never appear on a consumer-facing route.

## 4. Elevation

The system is flat by default. Depth comes from overlapping paper planes, contour density, scale, crop, and motion. Shadows are reserved for the sticky selected-place panel and map controls, where separation from geographic content is functional.

### Shadow Vocabulary

- **Map Lift** (`0 18px 48px rgba(24, 22, 17, 0.16)`): Selected restaurant panel over the map.
- **Paper Edge** (`0 10px 30px rgba(24, 22, 17, 0.08)`): Sticky sheet transitions only.

### Named Rules

**The Flat-by-Default Rule.** A surface does not receive a shadow unless it overlaps moving or geographic content.

## 5. Components

### Buttons

- **Shape:** Square editorial edges (0px), never pill-shaped.
- **Primary:** Ink Soil background, Paper Daylight text, 14px by 18px padding, uppercase mono label.
- **Hover / Focus:** Transition to Sun Deep so small Paper Daylight labels remain AA legible; use a 2px Sun Vermilion focus outline and 4px offset.
- **Secondary / Ghost:** Transparent background, 1px Ink Soil rule, with the same 44px minimum height.

### Chips

- **Style:** Compact square filter tabs with a 1px rule and plain-language labels.
- **State:** Selected chips invert to Ink Soil or use Sun Vermilion when the state represents the current location. Include `aria-pressed`.

### Cards / Containers

- **Corner Style:** Square.
- **Background:** Paper Daylight or Paper Shadow.
- **Shadow Strategy:** Flat except for map overlays.
- **Border:** 1px Rule Stone or Ink Soil; never a thick colored side stripe.
- **Internal Padding:** Varies from 16px in dense ledgers to 48px in narrative panels.

### Inputs / Fields

- **Style:** Transparent paper surface, bottom rule or full 1px border, square edges, 16px vertical rhythm.
- **Focus:** Ink Soil text with a Sun Vermilion focus outline that does not shift layout.
- **Error / Disabled:** Plain-language message beside the field; never color alone.

### Navigation

Sticky paper header, compact mono labels, clear active state, and one high-contrast map action. Mobile navigation opens as an inline paper sheet with 44px rows and closes after navigation.

### Red Sun Hero

The sun is a CSS circle with subtle paper grain and a faint orbital rule. It moves more slowly than the Demeter image during scroll, creating parallax without distorting the artwork. The final hero chapter turns the sun into a map locator behind the Nashville search.

### Demeter Score

Every published listing has a score from 0 to 100 classified into three canonical bands: Local-leaning fit at 70–100, Mixed fit at 40–69, and Visitor-leaning fit at 0–39. Evidence is separate and labeled High evidence (75–100), Moderate evidence (50–74), or Limited evidence (0–49). Map and directory rows show the exact score, score band, and evidence level for comparison. Restaurant detail pages pair them with a one-sentence interpretation and evidence themes when available. The interface always states that the score estimates audience fit; it does not measure food quality, local ownership, value, or authenticity.

## 6. Do's and Don'ts

### Do:

- **Do** keep the existing Demeter pixel artwork sharp, unoptimized, and black against Paper Daylight or Sun Vermilion.
- **Do** use Sun Vermilion (#D44728) for one primary focal point in each viewport.
- **Do** write complete, literal labels and error messages.
- **Do** show practical listing data before methodology.
- **Do** use 16px body text, 14px interactive labels, and 12px metadata as minimum functional sizes.
- **Do** use transforms and opacity for motion with exponential ease-out curves.
- **Do** make every route work without animation and on a 320px-wide screen.

### Don't:

- **Don't** use vague agrarian poetry such as "the table is the harvest," "pressing a note," or repeated use of "field" as a substitute for map, guide, evidence, account, or contribution.
- **Don't** use faux-luxury beige minimalism with oversized empty areas and too little useful information.
- **Don't** use generic SaaS card grids, dashboard chrome, gradient text, decorative glass, neon accents, or purple AI gradients.
- **Don't** publish a restaurant until its AI score has passed completeness, identity, and range checks.
- **Don't** use red as a normal search, selected-filter, or error-adjacent fill.
- **Don't** use tourist-shaming language.
- **Don't** ship fake authentication, dead controls, animations that delay the task, or hundreds of unpaged list rows.
- **Don't** use `border-left` or `border-right` thicker than 1px as a colored accent.
- **Don't** use em dashes in interface copy.

## 7. Appearance Modes

Demeter keeps the daylight palette as its explicit light mode and the existing
ink-forward palette as its explicit dark mode. The theme toggle lives in the
global header, stores the visitor's choice locally, and applies the choice
before the page paints so navigation and content do not flash between modes.

The map follows the selected mode. Light mode uses the original pale map tiles;
dark mode uses a neutral black-and-gray treatment on the original map tiles,
avoiding both a white canvas and an unreadable black basemap. Restaurant score
markers retain their tier meaning in both modes, with brighter dark-mode marker
colors so score differences stay visible without relying on the map background.
