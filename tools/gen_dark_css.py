#!/usr/bin/env python3
"""Generate `static/css/dark.css` from the theme's other stylesheets.

The theme's `site.css` is generated (purged IBM styles + glue) and uses
opaque class names with hard-coded light colours, so a dark theme is derived
mechanically instead of being written by hand:

* every `--cds-*` token is re-declared with its Carbon g100 value
* every rule that contains a hard-coded light colour is re-emitted under
  `html.dark` with the colour mapped by context (text / background / border)
* footer rules are skipped: the footer already carries its own dark tokens

Run from the theme root:

    python3 tools/gen_dark_css.py

Re-run it after `site.css` or `overrides.css` change, then review the result.
"""

from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCES = [ROOT / "static/css/site.css", ROOT / "static/css/overrides.css"]
OUT = ROOT / "static/css/dark.css"

HEX = re.compile(r"#[0-9a-fA-F]{3,8}\b")
RGB = re.compile(r"rgba?\(([^)]*)\)")

# ---------------------------------------------------------------- colour maps
TEXT = {
    "#fff": "#161616", "#ffffff": "#161616",
    "#000": "#f4f4f4", "#000000": "#f4f4f4", "#161616": "#f4f4f4", "#121619": "#f4f4f4",
    "#393939": "#c6c6c6", "#525252": "#c6c6c6", "#4d5358": "#c6c6c6",
    "#6f6f6f": "#a8a8a8", "#878d96": "#a8a8a8",
    "#f4f4f4": "#161616", "#e0e0e0": "#f4f4f4",
    "#0f62fe": "#78a9ff", "#0043ce": "#a6c8ff", "#002d9c": "#a6c8ff",
    "#0e6027": "#a7f0ba",
}
BG = {
    "#fff": "#161616", "#ffffff": "#161616",
    "#f4f4f4": "#262626", "#f2f4f8": "#262626", "#e8e8e8": "#353535",
    "#e0e0e0": "#393939", "#dde1e6": "#393939", "#c1c7cd": "#525252", "#c6c6c6": "#525252",
    "#000": "#262626", "#000000": "#262626", "#161616": "#262626", "#121619": "#262626",
    "#defbe6": "#044317", "#b6f6c8": "#0b5c2b",
    "#d0e2ff": "#0043ce",
    "#0f62fe": "#0f62fe",
}
BORDER = {
    "#fff": "#161616", "#ffffff": "#161616",
    "#000": "#525252", "#000000": "#525252", "#161616": "#525252", "#121619": "#525252",
    "#4d5358": "#525252",
    "#e0e0e0": "#393939", "#dde1e6": "#393939", "#c1c7cd": "#525252",
    "#defbe6": "#044317",
    "#0f62fe": "#78a9ff",
}
# custom properties whose value must invert rather than follow the maps
CUSTOM_OVERRIDES = {
    "--cds-button-secondary": "#f4f4f4",
    "--cds-button-secondary-hover": "#c6c6c6",
    "--cds-button-secondary-active": "#a8a8a8",
}

TOKENS = """
  color-scheme: dark;
  --cds-background: #161616;
  --cds-background-inverse: #f4f4f4;
  --cds-layer: #262626;
  --cds-layer-01: #262626;
  --cds-layer-02: #393939;
  --cds-layer-03: #525252;
  --cds-layer-active: #525252;
  --cds-layer-active-01: #525252;
  --cds-layer-hover: #353535;
  --cds-layer-hover-01: #353535;
  --cds-layer-selected: #393939;
  --cds-layer-selected-01: #393939;
  --cds-layer-selected-hover: #4d4d4d;
  --cds-layer-selected-hover-01: #4d4d4d;
  --cds-layer-selected-inverse: #f4f4f4;
  --cds-layer-accent: #393939;
  --cds-layer-accent-01: #393939;
  --cds-field: #262626;
  --cds-field-01: #262626;
  --cds-field-hover: #353535;
  --cds-border-subtle: #393939;
  --cds-border-subtle-00: #525252;
  --cds-border-subtle-01: #525252;
  --cds-border-strong: #6f6f6f;
  --cds-border-strong-01: #6f6f6f;
  --cds-border-interactive: #78a9ff;
  --cds-border-inverse: #f4f4f4;
  --cds-text-primary: #f4f4f4;
  --cds-text-secondary: #c6c6c6;
  --cds-text-placeholder: #a8a8a8;
  --cds-text-helper: #8d8d8d;
  --cds-text-inverse: #161616;
  --cds-text-on-color: #ffffff;
  --cds-text-disabled: #6f6f6f;
  --cds-icon-primary: #f4f4f4;
  --cds-icon-secondary: #c6c6c6;
  --cds-icon-inverse: #161616;
  --cds-icon-on-color: #ffffff;
  --cds-icon-disabled: #6f6f6f;
  --cds-link-primary: #78a9ff;
  --cds-link-primary-hover: #a6c8ff;
  --cds-link-secondary: #78a9ff;
  --cds-link-secondary-hover: #a6c8ff;
  --cds-link-inverse: #0f62fe;
  --cds-link-visited: #78a9ff;
  --cds-focus: #ffffff;
  --cds-interactive: #78a9ff;
  --cds-support-error: #ff8389;
  --cds-support-success: #42be65;
  --cds-support-warning: #f1c21b;
  --cds-support-info: #4589ff;
  --cds-button-primary: #0f62fe;
  --cds-button-primary-hover: #0353e9;
  --cds-button-primary-active: #002d9c;
  --cds-button-secondary: #6f6f6f;
  --cds-button-secondary-hover: #525252;
  --cds-button-secondary-active: #393939;
  --cds-button-focus-color: #ffffff;
  --cds-background-brand: #0f62fe;
  --cds-background-active: rgba(255, 255, 255, 0.2);
  --cds-background-hover: rgba(255, 255, 255, 0.12);
  --cds-background-selected: rgba(255, 255, 255, 0.2);
  --cds-layer-active-01: #525252;
  --cds-shadow: rgba(0, 0, 0, 0.5);
  --cds-link-text-color: #78a9ff;
  --cds-link-hover-text-color: #a6c8ff;
  --cds-link-focus-text-color: #ffffff;
  --cds-focus-inset: #ffffff;
  --cds-border-subtle-selected-01: #6f6f6f;
  --cds-border-tile-01: #525252;
  --cds-button-disabled: #525252;
  --cds-field-hover-01: #353535;
  --cds-layer-accent-active-01: #525252;
  --cds-layer-accent-hover-01: #4d4d4d;
  --cds-layer-background-01: #262626;
  --cds-tag-background-gray: #525252;
  --cds-tag-border-gray: #525252;
  --cds-tag-color-gray: #e0e0e0;
  --cds-tag-hover-gray: #6f6f6f;
  --cds-tag-background-green: #044317;
  --cds-tag-border-green: #044317;
  --cds-tag-color-green: #a7f0ba;
  --cds-tag-hover-green: #0b5c2b;
  --cds-text-on-color-disabled: #8d8d8d;
"""

PREAMBLE = """/* Dark theme — GENERATED by tools/gen_dark_css.py, do not edit by hand.
 *
 * Carbon g100 token values plus a mechanical remap of every hard-coded light
 * colour in site.css / overrides.css, scoped to `html.dark`.
 */

html.dark {{
{tokens}}}

/* The masthead scopes its own light tokens in site.css, so it needs the dark
   set again. The mechanical remap further down can only fix the tokens whose
   value is an opaque colour: a translucent "dark on light" value such as
   `--cds-text-placeholder` is skipped, which left the search hint unreadable
   in dark mode. Re-declare the whole dark token set here so that nothing
   light leaks through; the remapped rule below still wins where it applies. */
html.dark .cds--masthead__l0 {{
{tokens}}}

/* the language-switch button is a black button on white: invert it */
html.dark ._8QzOq {{
  --cds-button-secondary: #f4f4f4;
  --cds-button-secondary-hover: #c6c6c6;
  --cds-button-secondary-active: #a8a8a8;
}}
html.dark .cds--btn--secondary,
html.dark .cds--btn--secondary:focus,
html.dark .cds--btn--secondary:hover {{
  color: #161616;
}}
"""

FOOTER_NOTE = """
/* the footer keeps its own dark tokens (c4d-footer) and is left untouched */
"""


DEFINED_TOKENS = set(re.findall(r"(--cds-[a-z0-9-]+)\s*:", TOKENS))
VAR_REF = re.compile(r"var\(\s*(--[a-z0-9-]+)\s*(?:,([^()]*(?:\([^()]*\)[^()]*)*))?\)", re.I)


def token_only(value: str) -> bool:
    """True when every colour in `value` is already covered by the dark token
    block (either it sits in the fallback of a token we redefine, or the value
    carries no colour at all). Such declarations are left alone: re-emitting
    them under `html.dark` would only add specificity conflicts with rules
    that scope their own tokens (the footer, for instance)."""
    def drop_covered(m: re.Match) -> str:
        return "" if m.group(1).lower() in DEFINED_TOKENS else m.group(0)

    rest = VAR_REF.sub(drop_covered, value)
    return not (HEX.search(rest) or RGB.search(rest))


def context(prop: str) -> dict[str, str] | None:
    p = prop.lower()
    if p.startswith("--"):
        if p.startswith("--cds-ai-"):
            return None
        if any(k in p for k in ("background", "layer", "field")):
            return BG
        if any(k in p for k in ("text", "icon", "link", "focus", "interactive", "support")):
            return TEXT
        if "border" in p or "outline" in p:
            return BORDER
        return None
    if p in ("color", "fill", "stroke", "caret-color", "-webkit-text-fill-color", "outline-color", "text-decoration-color"):
        return TEXT
    if p.startswith("background"):
        return BG
    if p.startswith(("border", "outline", "box-shadow", "column-rule", "text-decoration")):
        return BORDER
    return None


def remap_value(value: str, table: dict[str, str]) -> str:
    def hex_sub(m: re.Match) -> str:
        raw = m.group(0).lower()
        if len(raw) == 4:  # #abc
            raw = "#" + "".join(c * 2 for c in raw[1:])
        return table.get(raw, m.group(0))

    value = HEX.sub(hex_sub, value)

    def rgb_sub(m: re.Match) -> str:
        parts = [p.strip() for p in m.group(1).split(",")]
        if len(parts) < 3:
            return m.group(0)
        try:
            r, g, b = (int(float(p)) for p in parts[:3])
        except ValueError:
            return m.group(0)
        alpha = parts[3] if len(parts) > 3 else "1"
        if alpha not in ("1", "1.0"):
            return m.group(0)  # translucent overlays work on any background
        key = "#%02x%02x%02x" % (r, g, b)
        mapped = table.get(key)
        return f"rgb({mapped[1:3]}, {mapped[3:5]}, {mapped[5:7]})" if mapped else m.group(0)

    return RGB.sub(rgb_sub, value)


def split_selectors(selector: str) -> list[str]:
    out, depth, buf = [], 0, []
    for ch in selector:
        if ch in "([":
            depth += 1
        elif ch in ")]":
            depth -= 1
        if ch == "," and depth == 0:
            out.append("".join(buf).strip())
            buf = []
        else:
            buf.append(ch)
    if buf:
        out.append("".join(buf).strip())
    return [s for s in out if s]


def scope(selector: str) -> str | None:
    """Prefix a selector with `html.dark`, or return None to skip it."""
    if ":host(" in selector or selector.startswith("@"):
        return None
    if selector.startswith("html.dark"):
        return None  # already dark-scoped (rules in the theme layer)
    if "footer" in selector:
        return None
    if selector in (":root", "html"):
        return "html.dark"
    if selector.startswith(":root "):
        return "html.dark " + selector[len(":root "):]
    if selector.startswith("html "):
        return "html.dark " + selector[len("html "):]
    return "html.dark " + selector


def iter_rules(css: str):
    """Yield (at_stack, selector, body) for every style rule."""
    i, n = 0, len(css)
    stack: list[str] = []
    buf: list[str] = []
    while i < n:
        ch = css[i]
        if ch == "{":
            prelude = "".join(buf).strip()
            buf = []
            # find matching close brace
            depth, j = 1, i + 1
            while j < n and depth:
                if css[j] == "{":
                    depth += 1
                elif css[j] == "}":
                    depth -= 1
                j += 1
            body = css[i + 1 : j - 1]
            if prelude.startswith("@"):
                if prelude.lower().startswith(("@media", "@supports", "@layer", "@container")):
                    stack.append(prelude)
                    i += 1  # keep scanning inside the at-rule
                    continue
                i = j  # @font-face, @keyframes, ...: skip the whole block
                continue
            yield tuple(stack), prelude, body
            i = j
            continue
        if ch == "}":
            if stack:
                stack.pop()
            buf = []
            i += 1
            continue
        buf.append(ch)
        i += 1


def remap_body(body: str) -> str | None:
    changed = []
    for decl in body.split(";"):
        if ":" not in decl:
            continue
        prop, _, value = decl.partition(":")
        prop, value = prop.strip(), value.strip()
        if prop.lower() in CUSTOM_OVERRIDES:
            new = CUSTOM_OVERRIDES[prop.lower()]
        else:
            table = context(prop)
            if table is None or token_only(value):
                continue
            new = remap_value(value, table)
        if new != value:
            changed.append(f"{prop}:{new}")
    return ";".join(changed) if changed else None


def main() -> None:
    out = [PREAMBLE.format(tokens=TOKENS)]
    seen: set[str] = set()
    for src in SOURCES:
        for at_stack, selector, body in iter_rules(src.read_text()):
            if any("print" in a.lower() for a in at_stack):
                continue
            new_body = remap_body(body)
            if not new_body:
                continue
            sels = [s for s in (scope(s) for s in split_selectors(selector)) if s]
            if not sels:
                continue
            rule = ",".join(sels) + "{" + new_body + "}"
            if rule in seen:
                continue
            seen.add(rule)
            for a in at_stack:
                out.append(a + "{")
            out.append(rule)
            out.extend("}" for _ in at_stack)
    out.append(FOOTER_NOTE)
    OUT.write_text("\n".join(out) + "\n")
    print(f"wrote {OUT} ({OUT.stat().st_size} bytes, {len(seen)} remapped rules)")


if __name__ == "__main__":
    main()
