# MCS Design System — Tokens

Einzige Token-Quelle: `src/index.css` (`:root` + `@theme inline`).

## Surfaces

| Token | Verwendung |
| --- | --- |
| `--surface` / `bg-surface` | Weisse Flächen (aktives Segment) |
| `--surface-muted` / `bg-surface-muted` | Schalter-Container, ruhige Flächen |
| `--surface-sunken` / `bg-surface-sunken` | Vertiefte Flächen |

## Ink

| Token | Verwendung |
| --- | --- |
| `--ink` / `text-ink` | Primäre Schrift (aktives Segment) |
| `--ink-muted` / `text-ink-muted` | Gedämpfte Schrift (inaktive Segmente, Disabled) |

## Radii & Shadow

| Token | Verwendung |
| --- | --- |
| `--mcs-radius-md` / `rounded-md` | SegmentedControl, Paket-Chips |
| `--mcs-shadow-segment` / `shadow-segment` | Sehr dezenter Schatten des aktiven Segments |
| `--mcs-shadow-pop` / `shadow-pop` | Overlay / Popovers |

## Controls

| Token | Verwendung |
| --- | --- |
| `--control-min-height` | SegmentedControl `md` (Standard) |
| `--control-min-height-sm` | SegmentedControl `sm` (z. B. Incident) |
| `--segmented-padding` | Innenabstand des Schalter-Containers (2px) |
| `--segmented-motion` | Wechsel-Animation (150ms) |
| `--focus-ring` / `--focus-offset` | Sichtbarer Fokusring |

## SegmentedControl

Gemeinsamer Container (`surface-muted`), aktives Segment als weisse Fläche mit `shadow-segment`, inaktive Segmente ohne Hintergrund. Nur Token-Klassen — keine festen Farben, Radien oder Schatten im Komponentencode.
