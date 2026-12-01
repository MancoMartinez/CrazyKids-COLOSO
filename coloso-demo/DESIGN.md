---
name: Crazy Kids · Recorrido visible
description: A guided commercial workspace with optical white, cool silver, and iris controls.
colors:
  paper: "#f3f5f8"
  surface: "#fff"
  ink: "#10162d"
  muted: "#65718a"
  line: "#e4e8f0"
  lilac: "#eeeaff"
  violet: "#523af0"
  violet-dark: "#412bd2"
  green: "#24704d"
typography:
  headline:
    fontFamily: "'Archivo Variable', -apple-system, sans-serif"
    fontSize: "32px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-.035em"
  title:
    fontFamily: "'Archivo Variable', -apple-system, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    letterSpacing: "-.03em"
  body:
    fontFamily: "'Archivo Variable', -apple-system, sans-serif"
    fontSize: "15px"
    lineHeight: 1.65
  label:
    fontFamily: "'Archivo Variable', -apple-system, sans-serif"
    fontSize: "14px"
rounded:
  tag: "6px"
  field: "9px"
  button: "10px"
  rail-item: "12px"
  panel: "16px"
  theater: "20px"
spacing:
  compact: "8px"
  inset: "16px"
  panel: "22px"
  roomy: "24px"
components:
  button-primary:
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "11px 16px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "11px 16px"
  field:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.field}"
    typography: "{typography.label}"
  navigation-item:
    rounded: "{rounded.rail-item}"
    padding: "10px 2px"
  status-chip:
    backgroundColor: "{colors.lilac}"
    rounded: "{rounded.tag}"
    padding: "5px 9px"
  context-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
    padding: "22px"
---

# Design System: Crazy Kids · Recorrido visible

## Overview

**Creative North Star: "Recorrido visible"**

Recorrido visible is the approved product world for the commercial adviser: optical white surfaces on cool silver, dark blue ink, and iris controls with contained depth. Familiar controls and an always visible journey keep conversation and commercial context together.

This system governs demo routes only. The proposal retains its existing identity. Preserve the original Crazy Kids logo and use initials for the fictional people; the approved composition is .impeccable/mocks/recorrido-a.png.

**Key Characteristics:**

- Optical white and cool silver surfaces.
- Iris controls with restrained depth.
- Continuous journey and readable commercial context.

This is an extraction of the implemented system, not a QA verdict. Source authority: `src/workspace.css`, `WorkspaceChrome.jsx`, `JourneyGuide.jsx`, `FlowVisual.jsx`, and `FlowExperience.jsx`.

## Colors

### Primary

Iris uses `violet` for emphasis, `violet-dark` for deeper accent vocabulary, and `lilac` for quiet contextual fills. Primary buttons use the implemented iris gradient recorded in the sidecar.

### Secondary

`green` identifies completed profile information. Completion is also expressed with words and icons.

### Neutral

Optical white `surface` supports reading; cool silver `paper` separates the workspace from its containers. Dark blue `ink` carries primary information, `muted` carries supporting copy, and `line` separates surfaces.

**The Route Boundary Rule.** This palette applies to demo routes; preserve the proposal's existing identity.

## Typography

Archivo Variable is the demo's shared heading, body, and control face, with the system fallbacks in the frontmatter. Its compact sans forms support a sophisticated working product.

The headline role comes from the flow heading; title comes from module page titles; body comes from the explanatory caption; label comes from standard controls. These are observed roles, not a mathematical scale. Conversation text is larger: desktop bubbles use (20px / 1.35), switch to (17px / 1.5) below the wide breakpoint, and (14px / 1.55) on mobile. Captions stop at (66ch). Time and stage numbers use tabular numerals.

## Layout

The desktop shell has a (106px) navigation rail and (80px) header, with a five-column journey band (117px high). The inbox uses a (1.81fr / 1fr) split with a (340px) context minimum and (14px) gap. These are the final CSS measurements; the surface brief's early measurements are directional.

At (1400px), header and conversation spacing compress. At (1100px), the rail becomes (90px), search becomes an icon control, and chapters become five columns. At (800px), the header is sticky (68px), the rail becomes a menu drawer, and conversation/profile switch through two explicit tabs. Most modules collapse to one column.

The mobile flow uses CSS ordering: heading, film, playback controls, explainer, chapters, reduced-motion note. Keep the controls immediately beneath the film. Standard panel insets vary by context; use the observed spacing vocabulary rather than forcing every container onto one padding.

## Elevation & Depth

Surfaces combine thin cool borders, faint ambient shadows, and restrained inset highlights. Primary actions carry stronger depth than reading panels. Panels use `0 3px 12px #202c4403`; primary buttons use `inset 0 1px 0 #ab9bff,0 3px 6px #4430be14`. Hover raises primary buttons by (1px); pressed controls move down and scale slightly.

The 3D preview uses physical white and iris tiles connected by particles. Its camera recalculates field of view against the preview aspect ratio so both tiles fit. This geometry is an interactive scene, not a raster.

## Shapes

Panels have softly curved corners; fields and buttons use tighter curves. Circular journey nodes, avatar initials, and playback controls provide a distinct small-scale vocabulary. Fine borders separate adjacent whites. Chat containers clip their interiors while messages retain their external identity markers.

## Components

### Buttons

Primary and dark variants share the iris gradient with white text, a thin iris border, and inset highlight. Standard controls have a (45px) minimum height; the profile completion action is (53px). Secondary buttons are white with a cool border and a faint shadow. Hover, focus, pressed, and disabled states remain distinct. Focus uses a (2px) outline with (3px) offset; disabled buttons lower opacity and remove shadow.

### Inputs / Fields

Fields use white, a cool border, and softly curved corners. Focus adds an iris border and small shadow. Keep native input and select semantics. The chat composer is a distinct bordered group with its own square send control.

### Navigation

The rail combines outlined icons and small labels, with a lilac active surface. Its active item exposes the current page. The five journey phases expose the current step, completed checks, and progress tracks. Clicking a phase navigates without performing its business operation.

### Chips

Compact rounded chips pair readable status text with restrained lilac, green, or amber fills. They communicate state rather than replace action buttons.

### Cards / Containers

White bordered cards hold profile details and module content. The preview card has a framed 3D stage, a circular play affordance, and a readable description. Hover or keyboard focus activates the preview animation.

### Flow player

Ten scenes span (70 seconds). Native range and speed controls accompany play/pause, reset, previous, and next. Seeking or selecting a chapter pauses playback. A hidden document pauses the timeline; hidden or offscreen visuals stop continuous rendering. Reduced motion removes continuous 3D movement and CSS animation while preserving steps and explanations. Canvas failure provides a text-and-icon fallback.

Short native Web Audio cues respect the explicit header mute control and document visibility. Audio failure never blocks an action.

## Do's and Don'ts

- Do scope this product world to demo routes.
- Do preserve the original logo and use initials for people.
- Do retain visible focus, explicit sound control, and reduced motion support.
- Do keep playback controls directly after the film on mobile.

- Don't apply this demo system to the proposal.
- Don't substitute a static image for the interactive flow.
- Don't let exploring stages execute commercial actions.
- Don't claim visual QA passed until the final review verdict exists.


## Internal operations surface

The operations surface uses separate role workspaces, not the commercial rail or station tabs. A 76px header identifies the user and area; a 215px text navigation column contains only that role's tasks. Adiela uses a document form, Administration a compact allocation table, and Warehouse a recipient/progress column beside large packing rows with 48–54px controls. The profile chooser lives outside the workspaces. White/silver/iris and Archivo remain shared. At 950px the sidebar becomes horizontal navigation; at 650px packing controls stack. Printable order copies preserve the paper document's field structure on A4.
