# Design

The look comes from the EquiLife logo: a calm seated figure with a thick navy outline on a flat sky-blue disc. Everything else stays quiet: flat colour, left-aligned text and few boxes. The one bold element is the home page, which opens with the first real GAD-7 question.

The values live in [index.css](frontend/src/index.css) and the building blocks in [ui/index.jsx](frontend/src/components/ui/index.jsx).

## Colour

| Name | Value | Used for |
|---|---|---|
| `ink`, `ink-soft` | `#14305a`, `#4a6080` | Text |
| `action`, `action-strong` | `#1b55a3`, `#123f7e` | Buttons and links, and their hover state |
| `sky`, `sky-soft` | `#55b9ef`, `#d9effb` | The brand, and the selected item |
| `page`, `surface` | `#f2f8fc`, `#ffffff` | Background, and areas on it |
| `line`, `edge` | `#cfdeeb`, `#7489a3` | Dividers, and the edges of controls |
| `mind`, `body`, `food` | `#6a55c2`, `#d9622b`, `#00897b` | One part of health each, and nothing else |
| `good`, `warn`, `bad` | `#1d6b3c`, `#7a4b00`, `#b3261e` | States, always together with words |

The three health colours were checked for colour blindness and for contrast on white.

## Type

Atkinson Hyperlegible Next, made by the Braille Institute for people who read with difficulty. It is served from the app itself, so no request goes to Google. The classes are `title`, `heading` and `subheading`.

## Building blocks

| Need | Use |
|---|---|
| Action | `Button`, `ButtonLink`, `IconButton`. One primary button for each area |
| Form | `Field`, `PasswordField`, `Stepper` |
| Window | `Dialog`, and `ConfirmDialog` before anything that cannot be undone |
| Data from the API | `useLoad` with `Loaded`, which handles loading, error with "Try again", and empty |
| Message | `useToast` after an action, `Notice` inside a page |
| Numbers | `Meter`, `Columns`, `TrendChart` |

## Rules

- Every screen works from 375 pixels wide. Phones have a bar at the bottom, larger screens a menu on the left.
- Text has a contrast of at least 4.5 to 1. Main controls are 44 pixels high.
- Everything works with a keyboard, and the focus is always visible.
- Animation is short, answers an action, and is off for people who ask for less motion.
- An empty screen says what to do next. An error says what happened and how to go on.
- Buttons say what they do, for example "Log food". Use sentence case and plain words.
