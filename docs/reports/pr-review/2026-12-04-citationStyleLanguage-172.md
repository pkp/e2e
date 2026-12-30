# PR review: pkp/pkp-lib#12679, [A11Y] OJS Reader View - Citation format combo box causes unexpected focus jump and fails to select

- **Reviewed** round 2, 2026-12-29: pkp/citationStyleLanguage [#172](https://github.com/pkp/citationStyleLanguage/pull/172) `eae9fd77b1` (Godoy0722) and pkp/ops [#1633](https://github.com/pkp/ops/pull/1633) `45a1139e9b`, new for item 2. pkp/ojs [#6093](https://github.com/pkp/ojs/pull/6093) `05ae0d0092` (the plugin's pointer only) has not moved.
- **Model** claude-opus-5-6, parts on claude-opus-5-5

Items 1 and 2 are fixed: on OJS, OMP and OPS the button keeps the name
"More Citation Formats", its description reads "Citation Format Selected,
APA" at load and "… Chicago" after the choice, the chosen entry is bold
and marked `aria-current`, the focus returns to the button by keyboard
and mouse, and a refused fetch puts "… APA" back.

What is left is the order of the two merges, #172 before OPS #1633:
item 1 of [the review of 2026-12-29](2026-12-29-pkp-lib-14139.md).

Kept check: `shared/playwright/checks/sync/citationStyleLanguage-172/walk.js`,
on PKP's test dataset, signed out, OJS article 17, OMP book 5, OPS
preprint 2.
