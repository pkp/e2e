---
name: the-rich-text-editor
status: draft
---

# The rich-text editor

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Almost everything a journal writes for its readers and its users is
written in a **rich-text box**: a submission's title and abstract, the
journal's settings texts, an email template's body, a custom page's
content, a message to a reviewer. Each box carries a **toolbar**, a bar
of buttons ("Bold", "Italic", a link button, lists…) that format the
text as it will look, and every role that writes in such a box uses it,
by mouse or by keyboard. The applications build that editor on a
widely used component, TinyMCE, and add their own behavior on top of it:
the toolbar as a single stop on the Tab key that the arrow keys move
through, the one-line boxes of titles with their "Formatting" button,
the placeholders and tags of email templates and custom pages, how link
addresses are kept, and the editor in a right-to-left interface. This
spec owns that behavior, the same in every box, so that a change to the
component underneath that breaks it is caught. Which boxes a form has,
which buttons each bar offers, their word limits and what a saved text
does afterwards stay with the feature whose form holds the box.
<sup>a</sup>

The boxes come in two builds, which the reader tells apart by their
bars. The **newer forms** (most of Settings, the workflow's publication
pages, the submission wizard, the email templates, the decision and
discussion windows) give each box the buttons its form chooses. The
**older windows** (a Navigation item, a custom block, a static page, an
issue, the emails sent to a reviewer) start every bar with "Copy" and
"Paste" and end it with "Insert Tag" (both terms:
[→ rich-text box](GLOSSARY.md#rich-text-box)). The newer forms are where most writing
happens; both builds follow the rules below unless a rule names one.
<sup>a</sup>

## Actors & permissions

The editor gates nothing of its own: whoever a box's screen lets write
in the box gets the whole editor, with the same buttons and keys for
every role. Who reaches each screen is that screen's feature's.
<sup>b</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Write and format text in a rich-text box** (Rules 1–27) | • whoever the box's own screen lets write in it: an Author on the submission wizard's title, an Editor on a submission's "Title & Abstract" ([Publication metadata](U40-publication-metadata.md)), whoever opens the Settings pages on a settings text ([→ settings access](U07-journal-identity-and-about-pages.md#settings-access)), and so on <sup>b</sup> |
| **Insert a tag with "Insert Tag"** (Rule 20) | • whoever opens an older window whose box offers tags, such as the "Custom Page" item window of Settings › Website › "Setup" › "Navigation"; which tags each box offers is its feature's ([Custom pages & blocks](U09-custom-pages-and-blocks.md), its Rule 4) <sup>b</sup> |
| **Insert a placeholder with "Insert Content"** | • whoever writes an email template or a sending window's message: the window is described in [→ "Insert Content"](U34-editorial-decision-recording.md#insert-content), the placeholders each email offers in [Emails management](U56-emails-management.md), its Rule 14 <sup>b</sup> |
| **Put a picture in a box with "Insert/edit image"** | • whoever writes in a box whose bar has the button: [→ pictures](U09-custom-pages-and-blocks.md#image-upload) <sup>b</sup> |

## Fields & validation

**The boxes and their bars.** A button is named here, and on screen in
its tooltip and to a screen reader, by the name the editor gives it in
the interface language (English below). Which bar a given box has is its
form's; the rows give the kinds and an example of each. <sup>c</sup>

| Box | Its bar, left to right | Examples |
|-----|------------------------|----------|
| One-line box (newer forms) | One button, "Formatting", at the right end of the box; it opens "Bold", "Italic", "Underline", "Superscript", "Subscript" (Rules 10–15) | "Title" and "Subtitle" on a submission's "Title & Abstract"; the title on the first page of the submission wizard; a highlight's "Title" <sup>c</sup> |
| Multi-line box (newer forms) | The buttons its form chooses, in groups. A box whose form chooses none: "Bold", "Italic", "Superscript", "Subscript", "Insert/edit link". The "Abstract": "Bold", "Italic", "Superscript", "Subscript", "Insert/edit link", "Bullet list", "Numbered list". An email template's body adds "Insert Content", a sending window's message also "Attach Files" | Settings texts; "Abstract" on "Title & Abstract"; Settings › Workflow › "Emails", "Edit Template" <sup>c</sup> |
| Older window's box, short bar | "Copy", "Paste", "Bold", "Italic", "Underline", "Insert/edit link", "Remove link", "Source code", "Fullscreen", "Insert/edit image", "Insert Tag" | A custom block's "Content"; an issue's "Description" {OJS}; the message of "Email Reviewer" <sup>c</sup> |
| Older window's box, full bar | "Copy", "Paste", the "Paragraph" choice ("Paragraph", "Heading 2", "Heading 3"), "Bold", "Italic", "Underline", "Blockquote", "Bullet list", "Numbered list", "Superscript", "Subscript", "Insert/edit link", "Remove link", "Source code", "Fullscreen", "Insert/edit image", "Insert Tag" | The "Content" of a "Custom Page" item (Settings › Website › "Setup" › "Navigation", "Add item") <sup>c</sup> |

A chapter's "Abstract" on a press has a third older bar: the short one
with "Bullet list", "Numbered list", "Superscript" and "Subscript" after
"Underline". <sup>c</sup>

**The link window** (Rule 16), headed "Insert/Edit Link": "URL", "Text
to display", "Title", "Open link in..." ("Current window" or "New
window"), and "Cancel" and "Save" at its foot. None of its boxes is
required by the editor; a "URL" left empty inserts no link. <sup>g</sup>
<sup>td9</sup>

## Rules & state

**The toolbar as one stop on the Tab key**

1. **One stop per bar.** Every box's toolbar is a single stop on the
   Tab key: Tab reaches one button of the bar, and the next Tab leaves
   the bar. A multi-line box has its bar above the text, so Tab meets
   the bar first and the text second; a one-line box has its
   "Formatting" button after the text, so Tab meets the text first.
   On a submission's "Title & Abstract" page, Tab from "Prefix" goes to
   the Title's text, the Title's "Formatting", the Subtitle's text, the
   Subtitle's "Formatting", the Abstract's "Bold", the Abstract's text
   and then "Save"; Shift+Tab walks the same stops back. In an older
   window, Tab from "Path" in a "Custom Page" item goes to "Copy", then
   the "Content" text, then "Preview". <sup>d</sup> On a press and a
   preprint server whose installation runs the compiled scripts
   (Settings bullet 3), the older windows' bars keep the component's
   own keys, out of the Tab order ⚠ [A1](#a1).
2. **Which button is the stop.** The stop is the button of that bar
   reached last with the keys (Tab, Shift+Tab or the arrows), while it is on
   the bar; otherwise the bar's first button. Tabbing out and back in,
   or Shift+Tab from the box's text, lands on that button again; a
   page opened afresh starts every bar at its first button. <sup>d</sup>
   - 2a. **When the bar's width changes.** The bar keeps exactly one
     stop when buttons move into or out of "More" (Rule 8): a
     remembered button that moved into "More" hands the stop to the
     bar's first button, and takes it back when the window widens and
     it returns to the bar. <sup>d</sup>
3. **Arrows, Home and End.** On the bar, ArrowRight moves the focus to
   the next button and ArrowLeft to the previous one, across the gaps
   between the bar's groups, wrapping from the last button to the
   first and back. Home moves to the first button and End to the last,
   which is "More" when the bar has it. A button the editor has
   switched off is passed over. <sup>d</sup> <sup>td1</sup>
4. **Using a button.** Enter or Space on a button does what a click
   does, and the focus stays on the button, so several buttons can be
   used in a row: with words selected, Enter on "Bold", ArrowRight and
   Space on "Italic" make them bold and italic. A click with the mouse
   puts the focus back in the text instead, so typing goes on there:
   words typed after a click on "Bold" come out bold. In an older
   window, a click on a button while another button of the same bar
   has the focus leaves the focus on that other button, and what is
   typed next goes nowhere ⚠ [A2](#a2). <sup>d</sup>
5. **Leaving the bar.** Tab leaves the bar forward and Shift+Tab
   backward, from any of its buttons. Escape on a button returns the
   focus to the box's text: in an older window the window stays open
   <sup>td2</sup>; in a form inside the workflow panel ([→ the
   workflow panel](U24-workflow-screen-and-stage-access.md#workflow-entry))
   Escape also closes the whole panel and returns to the submission
   list, and anything typed and not saved is gone ⚠ [A3](#a3).
   <sup>d</sup>
6. **Alt+F10.** In the text, Alt+F10 moves the focus to the bar's
   first button as well, the component's own way in; from there the
   bar works as Rules 2–5 say. <sup>d</sup>
7. **What a screen reader hears.** Each bar is announced as one
   toolbar holding groups of buttons, and each button by its name in
   the Fields table. <sup>d</sup>

**"More": a bar too wide for its box**

8. **Buttons that do not fit.** When a box is too narrow for its bar (a
   narrow window, the browser zoomed in), the buttons that do not fit
   leave the bar for a popup, and a "More" button, three dots whose
   tooltip reads "Reveal or hide additional toolbar items", ends the
   bar as its last stop. The buttons come back as the window widens.
   <sup>f</sup> <sup>td3</sup>
9. **The popup.** Enter, Space or a click on "More" opens a popup under
   the bar holding the hidden buttons in their groups, the focus on the
   first. The arrows move within a group; Tab moves to the next group,
   and from the last group back to the first; the popup stays open.
   A button in the popup works as on the bar (Rule 4): "Insert/edit
   link" opens the link window (Rule 16). Escape closes the popup and
   leaves the focus on "More", and a second press of "More" closes it
   too. <sup>f</sup> <sup>td4</sup>

**One-line boxes**

10. **"Formatting".** A one-line box shows one button at its right end,
    "Formatting", at all times, whether or not the box has the focus.
    <sup>e</sup>
11. **The popup.** Enter, Space or a click on "Formatting" opens a
    popup under the box with "Bold", "Italic", "Underline",
    "Superscript" and "Subscript", the focus on "Bold". The arrows,
    Home and End move through all five as on a bar (Rule 3). Enter or
    Space on one formats the selected words and leaves the popup open,
    the focus on that button. <sup>e</sup>
12. **Leaving the popup.** Tab in the popup closes it and moves on to
    what follows "Formatting" (the next field); Shift+Tab closes it and
    returns to the box's text; Escape closes it and leaves the focus on
    "Formatting". <sup>e</sup>
13. **Closing it with the mouse.** A click that puts the focus anywhere
    else, in another box or field, closes the popup. Clicked open one
    after the other, the popups of two boxes both stay open
    ⚠ [A4](#a4). <sup>e</sup>
14. **One line only.** Enter, with or without Shift, does nothing in a
    one-line box: its text stays on one line. <sup>e</sup>
15. **What a one-line box keeps.** Bold, italic, underline, superscript
    and subscript, and no other formatting (Settings bullet 2). Ctrl+B,
    Ctrl+I and Ctrl+U do what the popup's first three buttons do. Text
    pasted from elsewhere keeps only those five: a link, a heading or a
    list in it is dropped and its words kept <sup>td5</sup>; two lines
    pasted become one line <sup>td6</sup>. <sup>e</sup>

**Links and lists** (in the boxes whose bar has these buttons)

16. **The link window.** "Insert/edit link" opens the link window
    (Fields), "Text to display" holding the selected words; reached by
    keyboard, the window opens with the focus in "URL". "Save", or
    Enter in "URL", inserts the link and returns the focus to the text.
    On a link, the same button opens the window filled in, and "Remove
    link" (older windows) turns the link back into plain words.
    <sup>g</sup> <sup>td7</sup>
17. **Addresses kept as typed.** An address is saved as it was typed: a
    short address such as "/about" stays short and a full one stays
    full. In a newer form's box, an address that holds a placeholder
    ("{$...}") is cut down to the placeholder alone, so
    "https://doi.org/{$submissionDoi}" is saved as "{$submissionDoi}"
    ⚠ [A5](#a5). <sup>g</sup> <sup>td8</sup>
18. **Lists.** "Bullet list" or "Numbered list" turns the paragraph the
    cursor is in, or the selected paragraphs, into a list. Enter starts
    a new item, Enter on an empty item ends the list, and the same
    button pressed again turns the items back into paragraphs. What a
    saved list becomes is the form's ([Publication
    metadata](U40-publication-metadata.md) for the "Abstract").
    <sup>h</sup> <sup>td10</sup>

**Placeholders and tags**

19. **Placeholders in the newer forms.** Text of the shape
    "{$recipientName}", the placeholders of email templates, shows in a
    newer form's box as a small grey label in capitals, and is one
    piece: the cursor steps over it, and Backspace or Delete beside it
    removes it whole. It is saved as it was written. "Insert Content"
    puts one in as a label at once ([→ "Insert
    Content"](U34-editorial-decision-recording.md#insert-content)).
    <sup>i</sup> <sup>td11</sup>
20. **"Insert Tag" in the older windows.** The last button of an older
    window's bar, "Insert Tag", opens a menu of the tags the box
    offers, each with its value, such as "Principal Contact Name ("Site
    Admin")". A box that offers none shows one greyed item, "No tags are
    available.". A chosen tag sits in the text as a grey label reading
    the menu item, one piece as in Rule 19. It is saved as the tag
    itself ("{$contactName}") and shows as the label again when the
    window is opened next. "Insert Tag" and "No tags are available."
    read in English whatever the interface language ⚠ [A6](#a6).
    <sup>j</sup> <sup>td12</sup>

**Language and direction**

21. **The editor's own words.** The buttons' names, "More" and the link
    window follow the interface language ([→ "Change
    Language"](U57-languages-and-locales.md#change-language)): in
    French "Bold" reads "Gras", "Italic" "Italique" and "Insert/edit
    link" "Insérer/modifier lien", and "Formatting" reads "Mise en
    forme". <sup>k</sup> <sup>td13</sup>
22. **A right-to-left interface.** In an interface whose language runs
    from right to left, such as Arabic ([→ right-to-left
    pages](U57-languages-and-locales.md#what-follows)), every bar runs
    from right to left: its first button ("Bold" on the "Abstract") is
    at the right end. The arrows follow the screen: ArrowLeft moves to
    the next button, leftwards, and ArrowRight back, wrapping at both
    ends; Home moves to the rightmost button and End to the leftmost.
    <sup>k</sup> <sup>td14</sup>
23. **Which way the text runs.** In the newer forms a box writes in the
    interface's direction, whatever language the box is for: in an
    English interface the Arabic box of a two-language field writes
    from left to right ⚠ [A7](#a7). In an older window a box writes in
    its own language's direction, whatever the interface's.
    <sup>k</sup> <sup>td15</sup>

**What the editor leaves out**

24. **No menu bar and no status line.** A box has no menu bar above its
    toolbar and no status line under its text (no word count, no
    position line, no link to the component's maker); the word count
    under the "Abstract" is the form's own line ([Publication
    metadata](U40-publication-metadata.md)). No notice about the
    component's licence or a key shows over any box. <sup>l</sup>
25. **The browser's own menu.** A right-click in the text opens the
    browser's own menu, with its spelling suggestions, and the browser
    underlines misspelt words as in any text box. <sup>l</sup>
26. **Characters kept as typed.** Accented letters, dashes and other
    characters are saved as themselves: "é" stays "é" and is never
    turned into a code such as "&eacute;", as "Source code" shows.
    <sup>l</sup> <sup>td16</sup>
27. **An older window's empty box.** On a journal whose forms take two
    or more languages, an older window's empty box shows its language's
    name ("English") in grey until the cursor enters it. <sup>m</sup>
    <sup>td17</sup>

## Side effects

None. The editor sends no email, writes no notification and saves
nothing on its own: a box's text is saved by its form's own "Save". A
picture put in a box is uploaded at once ([→
pictures](U09-custom-pages-and-blocks.md#image-upload)). <sup>b</sup>

## Settings that modify behavior

1. **The interface language** ([→ "Change
   Language"](U57-languages-and-locales.md#change-language); the
   journal's primary language, English on a new journal). French:
   Rule 21. A language that runs from right to left: Rules 22–23.
   <sup>k</sup>
2. **"allowed_title_html"** (the installation's configuration file,
   section "[security]"; "b,i,u,sup,sub", the five kinds of Rule 15).
   The list is what a one-line box keeps: a kind taken off it is not
   kept, whether pasted or made with the popup, and a kind added to it
   is kept when pasted. The popup offers its five buttons whatever the
   list holds. <sup>n</sup>
3. **"enable_minified"** (the installation's configuration file, section
   "[general]"; Off in the file a new installation starts from, On on
   the test installs). On, the older windows' editors run from the
   application's compiled scripts: on a journal as Rules 1–7 say, on a
   press and a preprint server with the component's own keys
   [A1](#a1). Off, all three apps follow Rules 1–7. The newer forms
   are the same at both ends. <sup>n</sup>
4. **"TinyMCE Plugin"** (Settings › Website › "Plugins"; always on).
   Its box cannot be unticked ([Plugins management](U62-plugins-management.md),
   its Rule 10), so no installation runs without the editor.
   <sup>n</sup>

## Cross-feature interactions

- [Publication metadata](U40-publication-metadata.md) owns "Title &
  Abstract" and the other publication pages: which boxes they have, the
  "Abstract"'s word limit and what a saved title, abstract or list
  becomes; this spec owns how the boxes' bars and one-line boxes behave.
- [Custom pages & blocks](U09-custom-pages-and-blocks.md) owns the
  older windows' "Content" boxes, the tags each offers and what a tag
  shows on the page, "Copy" and "Paste" on the older bars, and picture
  uploads into any box; this spec owns "Insert Tag" and the tag as one
  piece.
- [Editorial decision recording](U34-editorial-decision-recording.md)
  owns the "Insert Content" and "Attach Files" windows;
  [Emails management](U56-emails-management.md) the placeholders each
  email offers and the "Edit Template" window; this spec owns the
  placeholder as one piece in the box.
- [Languages & locales](U57-languages-and-locales.md) owns "Change
  Language", installing a language and the right-to-left pages; this
  spec owns the bars and boxes in them.
- [Workflow screen & stage access](U24-workflow-screen-and-stage-access.md)
  owns the workflow panel and its closing; Rule 5 says when Escape on
  a bar closes it.
- [Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)
  owns the Navigation item window; [Highlights](U11-highlights.md) and
  [Submission wizard](U21-submission-wizard.md) own their one-line
  titles; [Plugins management](U62-plugins-management.md) owns the
  "TinyMCE Plugin" row.

## Canonical scenarios

The scenarios run on a scratch journal with a throwaway Journal Manager
and a scratch submission, and on the seeded journal with a ready
account where the interface changes language. <sup>s1</sup>

## Coverage

| Who, state or setting | Class | Runs in | Why not |
|-----------------------|-------|---------|---------|
| Journal Manager writing on "Title & Abstract" by keyboard: the stops, the arrows, Enter and Space, leaving the bar (Actors row 1; Rules 1–6) | main | planned | |
| The same by mouse: a click on a button, typing on in the text (Actors row 1; Rule 4) | main | planned | |
| An Author, an Editor or a Reviewer writing in a box of their own screens (Actors row 1) | variant | | Nothing new to test |
| Journal Manager in an older window's box, the "Custom Page" item's "Content", by keyboard (Actors row 1; Rules 1–5) | main | planned | |
| The remembered stop: back on the last used button after Tab out and Shift+Tab (Rule 2) | state | planned | |
| The window narrowed with the remembered button moved into "More", then widened (Rule 2a) | guard | planned | |
| A bar too wide for its box: "More" and its popup (Rules 8–9) | state | planned | |
| A one-line box's "Formatting" popup by keyboard and by mouse (Rules 10–13) | main | planned | |
| Enter refused in a one-line box; only the five kinds of formatting kept, typed or pasted (Rules 14–15) | guard | planned | |
| Two "Formatting" popups open at once (Rule 13; A4) | variant | | Register carries it |
| Escape on a bar in an older window: back to the text, the window open (Rule 5) | guard | planned | |
| Escape on a bar inside the workflow panel (Rule 5; A3) | variant | | Register carries it |
| An older window's bar: a click while another button has the focus (Rule 4; A2) | variant | | Register carries it |
| A press's and a preprint server's older windows on the compiled scripts (Rule 1; A1; Settings bullet 3) | variant | | Register carries it |
| Alt+F10 into the bar (Rule 6) | variant | | Nothing new to test |
| The bar as one toolbar of groups to a screen reader (Rule 7) | guard | planned | |
| The link window: insert, edit and remove a link (Rule 16) | main | planned | |
| An address saved as typed (Rule 17) | guard | planned | |
| An address holding a placeholder cut to the placeholder (Rule 17; A5) | variant | | Register carries it |
| "Bullet list" and "Numbered list" (Rule 18) | main | planned | |
| A placeholder in a newer form's box as one piece, saved as written (Rule 19) | guard | planned | |
| "Insert Tag": a tag chosen, saved and shown again as its label (Actors row 2; Rule 20) | main | planned | |
| A box with no tags: "No tags are available." (Rule 20) | variant | | Owned by another feature |
| The interface in French: the editor's own words (Rule 21; Settings bullet 1) | state | planned | |
| "Insert Tag" and its empty item in English in a French interface (Rule 20; A6) | variant | | Register carries it |
| The interface in a right-to-left language: the bars and the arrows (Rule 22; Settings bullet 1) | state | planned | |
| A box's writing direction against its language (Rule 23; A7) | variant | | Register carries it |
| No menu bar, no status line, no licence notice (Rule 24) | guard | planned | |
| The browser's own menu and spelling marks (Rule 25) | guard | planned | |
| Characters saved as typed (Rule 26) | guard | planned | |
| An older window's empty box on a two-language journal (Rule 27) | state | planned | |
| "allowed_title_html" changed (Settings bullet 2) | state | | Rarely met |
| "enable_minified" Off (Settings bullet 3) | variant | | Nothing new to test |
| "TinyMCE Plugin" always on (Settings bullet 4) | guard | | Owned by another feature |
| "Insert Content", "Attach Files" and pictures in a box (Actors rows 3–4) | variant | | Owned by another feature |

## Findings register

Verdicts are the author's judgment (claude, 2026-12-14), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A6](#a6) | "Insert Tag" and "No tags are available." stay in English in every interface language | 🐞 | minor | — |
| [A1](#a1) | On a press and a preprint server the older windows' bars are not a Tab stop | ❓ | minor | — |
| [A2](#a2) | In an older window, a click on a button while another button has the focus loses the typing that follows | ❓ | user-visible | — |
| [A3](#a3) | Escape on a toolbar button closes the whole workflow panel | ❓ | user-visible | — |
| [A4](#a4) | Two "Formatting" popups can be open at once | ❓ | minor | — |
| [A5](#a5) | A link address that holds a placeholder is cut down to the placeholder | ❓ | minor | — |
| [A7](#a7) | A newer form's box writes in the interface's direction, not its language's | ❓ | minor | — |

### All apps

<a id="a1"></a>
**A1 — On a press and a preprint server the older windows' bars are not a Tab stop** · ❓ · minor.
On a press or a preprint server whose installation runs the compiled
scripts (Settings bullet 3), as the test installs do, Tab from "Path" in
a "Custom Page" item goes straight into the "Content" text: no button of
its bar is a Tab stop, and the arrows, Home and End do not move along
it. The bar is reached with Alt+F10 alone, where the arrows move within
a group and Tab moves from group to group. A journal's older windows,
and every newer form, follow Rules 1–7.
Question: should the older windows' bars follow Rules 1–7 on every
application? Lean: yes; the change that made the bars one stop meant
all three, and only the press's and the preprint server's compiled
scripts lack it.
Basis: probe, 2026-12-14. <sup>f-a1</sup>

<a id="a2"></a>
**A2 — In an older window, a click on a button while another button has the focus loses the typing that follows** · ❓ · user-visible.
In an older window's box, with the focus on a button of the bar (after
Shift+Tab from the text, say), a click on another button such as
"Bold" leaves the focus on the first button; the words typed next go
nowhere, and the text keeps only what was there before. In the newer
forms the same click puts the focus in the text and the words come out
bold (Rule 4).
Question: should a click on a button always put the focus back in the
text? Lean: yes; that is how the newer forms and the bars before the
one-stop change behave, and a mouse user expects to type on.
Basis: probe, 2026-12-14. <sup>f-a2</sup>

<a id="a3"></a>
**A3 — Escape on a toolbar button closes the whole workflow panel** · ❓ · user-visible.
On a page of the workflow panel, such as a submission's "Title &
Abstract", Escape on a button of a box's bar closes the whole panel and
returns to the submission list: anything typed and not saved is gone.
In an older window the same Escape returns to the text and the window
stays open. The panel closed the same way before, but only after
Alt+F10; now every keyboard user reaches the bar with Tab.
Question: should Escape on a toolbar button only return the focus to
the text, leaving the panel open? Lean: yes; Escape on a toolbar is the
way back to the text, as in the older windows, and closing a panel
with unsaved text is the costlier reading.
Basis: probe, 2026-12-14. <sup>f-a3</sup>

<a id="a4"></a>
**A4 — Two "Formatting" popups can be open at once** · ❓ · minor.
On "Title & Abstract", with the focus in "Prefix", a click on the
Title's "Formatting" and then on the Subtitle's leaves both popups open,
one over each box; a click elsewhere closes both.
Question: should opening one box's popup close another's? Lean: yes;
one popup at a time is what the keyboard path gives, and two popups
cover the form.
Basis: probe, 2026-12-14. <sup>f-a4</sup>

<a id="a5"></a>
**A5 — A link address that holds a placeholder is cut down to the placeholder** · ❓ · minor.
In a newer form's box, a link whose "URL" holds a placeholder after
other text, such as "https://doi.org/{$submissionDoi}", is saved with
the placeholder alone as its address ("{$submissionDoi}"), and the
email or page it ends up in links to the placeholder's value without
the "https://doi.org/" in front. A "URL" that is the placeholder alone
is kept as it is.
Question: should an address that holds a placeholder be kept whole?
Lean: yes; the cut serves an address the browser filled in in front of
a bare placeholder, and drops what a writer typed on purpose.
Basis: code. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — "Insert Tag" and "No tags are available." stay in English in every interface language** · 🐞 · minor.
With the interface in French, an older window's "Insert Tag" button
still has the tooltip "Insert Tag", and a box with no tags still lists
"No tags are available.", while every other button of the bar reads in
French (Rule 21). The application carries translatable texts for both
("Select Tag", "No tags are available for this field."), which the
button does not use.
Basis: code. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — A newer form's box writes in the interface's direction, not its language's** · ❓ · minor.
On a journal whose forms take English and Arabic, with the interface in
English, the Arabic box of a newer form's field (the "Abstract" in
Arabic, say) writes from left to right, its text starting at the left;
with the interface in Arabic, the English box writes from right to
left. An older window's box writes in its own language's direction.
Question: should a box write in its own language's direction? Lean:
yes; the box holds that language's text whatever the interface, as the
older windows already do.
Basis: code. <sup>f-a7</sup>

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

The spec describes the editor at the heads of the pull requests that
make each toolbar one Tab stop (pkp/pkp-lib#9355): pkp/ui-library#991
at `6bfdf3b5a7`, pkp/pkp-lib#13374 at `c77266acd9` and pkp/ojs#5852 at
`b8635e897a` (the submodule bumps and a rebuilt `js/pkp.min.js`); OMP
`a97675df4` and OPS `ee7b1ef39e` at their tips with the two shared
heads (they have no PR of their own). It is the PR head, before its
merge, and the spec lives on the companion branch `i9355` until the
PRs merge. "Seen in the PR review" below means the drives of the
review of 2026-12-14 at those heads (kept scripts
`shared/playwright/checks/sync/pkp-lib-9355/toolbar-keys.js`,
`drawer-rtl.js`, `escape.js`, `legacy-click.js`), on a scratch
journal's "Title & Abstract" page (manager) and its Settings › Website
› "Setup" › "Navigation", "Add item", "Custom Page", the window
1280 × 900 unless a note says otherwise; they are no claim check of
this spec.

<a id="fn-a"></a>
**a — the two builds.** The newer forms' boxes are ui-library
`src/components/Form/fields/FieldRichTextarea.vue` (multi-line; the
email bodies through `FieldPreparedContent.vue`, the discussion
messages through `managers/DiscussionManager/DiscussionMessages.vue`)
and `FieldRichText.vue` (one-line, extends the first), built on
`@tinymce/tinymce-vue` ^6.1.0 and `tinymce` ^7.9.3 (the apps'
`package.json`; 7.9.3 installed). The older windows' boxes are a
`{fbvElement type="textarea" rich=…}` (`lib/pkp/templates/form/textarea.tpl`
gives it the class `richContent`, plus `extendedRichContent` or
`fullRichContent`), turned into editors by
`lib/pkp/js/classes/Handler.js::initializeTinyMCE()` with the settings
of `lib/pkp/js/controllers/SiteHandler.js::initializeTinyMCE()`, on the
component that `plugins/generic/tinymce/TinyMCEPlugin.php::registerJS()`
loads from `lib/pkp/lib/vendor/tinymce/tinymce/tinymce(.min).js`
(pkp-lib `composer.json` `tinymce/tinymce` ^7.6; 7.9.3 installed) on
every editorial page. Older templates with `rich`: the Navigation
item's `customNMIType.tpl` (`rich="full"`), OMP's `chapterForm.tpl`
(`rich="extended"`), and `rich=true` in the custom block, static page,
OJS issue and section windows, the reviewer emails
(`emailReviewerForm.tpl` and its siblings), the participant
notification and others. The plugin is the same file in all three apps
(`plugins/generic/tinymce`, a submodule, `3d4434b`). Code read
2026-12-14.

<a id="fn-b"></a>
**b — no gate of its own.** Neither build checks a role: the forms
render `FieldRichText` / `FieldRichTextarea` (lib/pkp
`classes/components/forms/FieldRichText.php`, `FieldRichTextarea.php`)
and the older templates their textareas, behind each screen's own
access check; `TinyMCEPlugin` registers on `TemplateManager::display`
for the `backend` context. A picture goes to
`{journal}/api/v1/_uploadPublicFile` through `images_upload_handler`
(both builds), the moment it is put in the box. Code read 2026-12-14.

<a id="fn-c"></a>
**c — the bars.** `FieldRichText.php`: `toolbar` "bold italic underline
superscript subscript", sent as `formatToolbar` with `toolbar`
"formatgroup" and `i18nFormattingLabel` `common.formatting`
("Formatting"). `FieldRichTextarea.php`: default `toolbar` "bold italic
superscript subscript | link", `plugins` ["link"]. `TitleAbstractForm`
(lib/pkp `classes/components/forms/publication/`): the abstract and the
plain-language summary "bold italic superscript subscript | link |
bullist numlist" with ["link", "lists"]. `FieldPreparedContent.vue`
appends "| pkpInsert" (`common.insertContent`, "Insert Content") when
the field has prepared content; `Composer.vue` adds `pkpAttachFiles`
(`common.attachFiles`). Older bars (`SiteHandler.js`): `toolbar` "copy
paste | bold italic underline | link unlink code fullscreen | image |
pkpTags", `richToolbar` "copy paste | bold italic underline | bullist
numlist | superscript subscript | link unlink code fullscreen | image |
pkpTags", `fullToolbar` "copy paste | blocks | bold italic underline |
blockquote bullist numlist | superscript subscript | link unlink code
fullscreen | image | pkpTags", `block_formats` "Paragraph=p; Heading
2=h2; Heading 3=h3"; `Handler.js` picks `fullToolbar` for
`fullRichContent`, `richToolbar` for `extendedRichContent`. The names
are the component's English ones ("Insert/edit link", "Remove link",
"Source code", "Fullscreen", "Insert/edit image", "Blockquote", "Bullet
list", "Numbered list"; the blocks list reads "Block Paragraph" to a
screen reader and shows "Paragraph"), "Insert Tag" the `pkpTags`
tooltip. Seen in the PR review: the "Abstract"'s seven buttons in three
groups, the Title's and Subtitle's "Formatting" alone, the "Custom
Page" item's seventeen in eight groups, on all three apps.

<a id="fn-d"></a>
**d — one stop per bar.** `applyToolbarKeyboardPattern()`, in
ui-library `FieldRichTextarea.vue` (called from the editor's
`init_instance_callback`, which `FieldRichText` and
`FieldPreparedContent` inherit) and in pkp-lib `SiteHandler.js` (called
from `triggerTinyMCEInitialized()`): `role="toolbar"` on
`.tox-toolbar__primary` and `role="group"` on each
`.tox-toolbar__group` (Rule 7); the items are
`.tox-toolbar__group > .tox-tbtn:not([disabled])` and
`.tox-split-button:not([disabled])`, one of them `tabindex="0"`, the
rest `-1`; `lastUsed` follows `focusin` on the bar; a
`MutationObserver` (child list, subtree, the `disabled` attribute)
re-sets the stop when the component moves groups or disables a button
(Rule 2a). A capture `keydown` on the editor's container: Tab stops the
component's own handler and lets the browser move on; ArrowRight and
ArrowLeft (swapped when the bar's computed `direction` is `rtl`, Rule
22), Home and End move with wrapping. `execCommand` is wrapped to add
`skip_focus` while a button has the focus: in ui-library only when the
last input was a key (`keydown` and `pointerdown` listeners on the
document), in pkp-lib whenever a button has the focus (A2). Escape and
Alt+F10 are the component's own: its toolbar Escape focuses the editor
and does not stop the key (A3). Seen in the PR review, all three apps:
Tab from "Prefix" as Rule 1 and Shift+Tab back the same 14 stops; the
arrows through the seven buttons, wrapping; Home "Bold", End "Numbered
list"; Shift+Tab from the text back to the button last moved to; Enter
on "Bold" kept the focus there and bolded the selected words, Space on
"Italic" made them italic too; after Tab out, "Italic" was the stop;
Alt+F10 landed on "Bold"; a click on "Bold" put the focus in the text
and the words typed next came out bold. The "Custom Page" item, OJS
with the rebuilt `js/pkp.min.js`: from "Path", "Copy", the text,
"Preview", "Save"; the arrows from "Copy" to "Paste", "Block
Paragraph", "Bold"…; End "Insert Tag". Narrowed to 560 px with "Bullet
list" the stop, "Bold" took it; widened, "Bullet list" had it again.
The screen reader roles were read from the page, not heard.

<a id="fn-e"></a>
**e — one-line boxes.** `FieldRichText.vue` `compiledInit`:
`toolbar_location: 'bottom'` (the bar after the text in the page, and
`.tox .tox-editor-container { flex-direction: row }` puts it at the
right), `toolbar_groups.formatgroup` (icon `text-color`, tooltip
`i18nFormattingLabel`, the five buttons joined into one group so the
arrows reach all of them); the PR removed the CSS that hid
`.tox-editor-header` until the field had the focus (Rule 10); a
`keyDown` handler drops key code 13 (Enter, Shift+Enter too);
`forced_root_block: 'div'` with a `PostProcess` handler that strips
every `<div>`; `formats` make bold, italic, underline, subscript and
superscript `b`, `i`, `u`, `sub`, `sup`; `valid_elements` from the
`validElements` prop (Settings bullet 2), `invalid_elements`
"em,strong,br", `extended_valid_elements` "b,i"; `plugins` empty, so
no link. `leavePopupToolbar()`, a capture `keydown` on the document
per one-line field: Tab inside `.tox-tinymce-aux` while this field's
"Formatting" is open clicks it shut, focuses it and lets the browser
move on (Rule 12); `closeToolbar()` on the editor's `blur`. Seen in the
PR review, all three apps: Tab to the Title's "Formatting", Enter, the
popup "Bold, Italic, Underline, Superscript, Subscript" with the focus
on "Bold"; ArrowRight "Italic", "Underline"; Enter there underlined the
selected title, the focus and the popup stayed; Tab closed it into the
Subtitle's text, Shift+Tab into the Title's text, Escape onto
"Formatting"; a click on "Formatting" with the focus in "Prefix" opened
it with the focus on "Bold"; a click in the Abstract or on "Prefix"
closed it; the three boxes' bars showed without the focus.

<a id="fn-f"></a>
**f — "More".** No option of the applications sets `toolbar_mode`, so
the component's default, "floating", applies: the overflow button
(tooltip and name "Reveal or hide additional toolbar items") opens the
hidden groups in a popup in `.tox-tinymce-aux`. Round 1 of the PR
closed the popup on every Tab; round 2 dropped that, so the
component's own Tab between the popup's groups runs. Seen in the PR
review at 560 px wide, OJS and OMP: the "Abstract" bar kept "Bold",
"Italic", "Superscript", "Subscript" and "More"; End reached "More";
Enter opened "Insert/edit link | Bullet list, Numbered list" with the
focus on "Insert/edit link"; the arrows kept it there (a group of one);
Tab went to "Bullet list" with the popup open, Tab again back to
"Insert/edit link"; Enter on it opened the link window. On OPS the
"Abstract" bar did not overflow at that width; the "Custom Page"
item's bar overflowed on all three.

<a id="fn-g"></a>
**g — links.** The component's `link` plugin (7.9.3): "Insert/Edit
Link" with "URL", "Text to display", "Title", "Open link in..."
("Current window", "New window"), "Cancel", "Save"; no `link_*`
option is set by the applications. Newer forms (`FieldRichTextarea.vue`
`compiledInit`): `relative_urls: false`, `remove_script_host: false`,
`convert_urls: true` and an `urlconverter_callback` that returns the
first `{$name}` in the address when it holds one and the address
unchanged otherwise; the component's `convertURL()` calls a callback
instead of its own conversion, so no address is made relative or
absolute (Rule 17, A5). `FieldRichText.vue` deletes
`url_converter_callback`, a key the init does not have, so the one-line
boxes keep the callback (they have no link button). Older windows:
`convert_urls: false` (with the upload URL also `relative_urls: false`,
`remove_script_host: false`). Seen in the PR review, all three apps:
Enter on "Insert/edit link" opened the window with the focus in "URL";
Enter there inserted the link and returned the focus to the text.

<a id="fn-h"></a>
**h — lists.** The component's `lists` plugin, loaded where a form
passes it (the "Abstract": ["link", "lists"]) and in every older box
(`plugins` "fullscreen, link, lists, code, image, -pkpTags"). No list
option is set by the applications, so the component's defaults apply,
`lists_indent_on_tab` among them. Code read 2026-12-14.

<a id="fn-i"></a>
**i — placeholders in the newer forms.** `FieldRichTextarea.vue`
`compiledInit`: `noneditable_regexp: /\{\$[\w]+\}/g` and
`noneditable_class: 'mceNonEditable pkpTag'`; the component wraps each
match in a non-editable element when content is loaded or inserted and
writes the text back as it was on save. `content_css` is the plugin's
`styles/content.css` (with `lib/pkp/styles/mailables/style.css`), whose
`span.pkpTag` is 10 px, bold, upper case, grey (#777).
`FieldPreparedContent.vue::insert()` calls the editor's
`insertContent()`. [Emails management](U56-emails-management.md)'s note
o saw "{$RECIPIENTNAME}" as a grey tag in an "Edit Template" body
(2026-09-26). Code read 2026-12-14.

<a id="fn-j"></a>
**j — "Insert Tag".** `plugins/generic/tinymce/plugins/pkpTags/plugin.js`:
`addMenuButton('pkpTags', { icon: 'non-breaking', tooltip: 'Insert Tag', … })`,
its items from `TinyMCEHelper.js::getVariableMap()` (the textarea's
`data-variables`); with none, one disabled item 'No tags are
available.'; a chosen item inserts
`TinyMCEHelper.js::getVariableElement()`, a
`span.pkpTag.mceNonEditable` with `data-symbolic` and the item's text.
`SiteHandler.js::triggerTinyMCESetup()`: on `BeforeSetContent` a
`{$name}` (letters only) the box offers becomes that label, on
`GetContent` each `.pkpTag` becomes `{$name}` again (so "Source code"
shows the tag). The two English texts are written into `plugin.js`
(since pkp/pkp-lib#6826, the TinyMCE 5 port); the plugin's locale files
carry `plugins.generic.tinymce.pkpTags.listTags` ("Select Tag"; fr_CA
"Sélectionner une étiquette") and `.noneAvailable` ("No tags are
available for this field."; fr_CA "Aucune étiquette n'est disponible
pour ce champ."), which nothing reads (A6). The labels' texts are
[Custom pages & blocks](U09-custom-pages-and-blocks.md)'s (its note j).
Seen in the PR review on the "Custom Page" item: End reached "Insert
Tag"; Enter on it left the focus on the button. Code read 2026-12-14.

<a id="fn-k"></a>
**k — language and direction.** `TinyMCEPlugin::getTinyMCELocale()`
picks the component's language file for the interface language: the
exact file, else a preference (pt, zh_Hans, zh_Hant), else the first
file of the same language, so fr_CA gets `langs/fr_FR.js` ("Gras",
"Italique", "Insérer/modifier lien"); it is passed as
`tinymceParams.language` and `language_url`, which both builds read.
lib/pkp `locale/fr_CA/common.po` `common.formatting` "Mise en forme".
The interface direction is `<body dir>` (`templates/layouts/backend.tpl`,
`currentLocaleLangDir`). Newer forms: `isRTL` reads it and sets the
editor's `directionality` and, through
`.pkpFormField--richTextarea--rtl`, `direction: rtl` on the whole
editor, whatever the field's language (A7); `FieldText.vue` does the
same for plain boxes. Older windows: `textarea.tpl` prints `dir="rtl"`
on a rich box whose language runs right to left
(`locale_direction`), and `triggerTinyMCESetup()` copies it into the
shared settings object's `directionality` (td15); the component's
Arabic, Persian and Hebrew files carry `_dir: rtl`. The arrows: note d.
Seen in the PR review on all three apps with the editors' direction set
as a right-to-left page sets it (no right-to-left language was
installed): the "Abstract" bar read, left to right, "Numbered list" …
"Italic", "Bold"; from "Bold", ArrowRight went to "Numbered list",
"Bullet list", "Insert/edit link", and ArrowLeft back to "Bullet list",
"Numbered list", "Bold".

<a id="fn-l"></a>
**l — what the editor leaves out.** Newer forms (`compiledInit`) and
older windows (`SiteHandler.js` defaults) alike: `menubar: false`,
`statusbar: false`, `contextmenu: false`, `browser_spellcheck: true`,
`entity_encoding: 'raw'`, `license_key: 'gpl'` (the Vue component also
gets `license-key="gpl"`), `sandbox_iframes: false`. An older box with
a `wordCount` attribute would turn the status line on for the plugin's
`pkpWordcount` counter, but no template passes one and the counter
calls an interface the component no longer has (a dead piece,
`docs/tracking/UNASSIGNED.md`). Code read 2026-12-14.

<a id="fn-m"></a>
**m — an older box's grey language name.** `textarea.tpl` gives each
box of a multilingual field `placeholder` = the language's name;
`triggerTinyMCESetup()` adds, on the editor's `init`, a
`span.mcePlaceholder` with that text beside the editor, hidden while
the box has content, on `activate`, and shown again on `deactivate`
when it is empty. A single-language box has no `placeholder`. Code read
2026-12-14.

<a id="fn-n"></a>
**n — settings.** `FieldRichText::getConfig()` sends `validElements`
from `Config::getVar('security', 'allowed_title_html', 'b,i,u,sup,sub')`;
`config.TEMPLATE.inc.php` sets `allowed_title_html = "b,i,u,sup,sub"`
and `enable_minified = Off`; the test installs' config
(`shared/playwright/make-test-config.js`) sets `enable_minified` On, so
the editorial pages load `js/pkp.min.js` instead of the separate
`lib/pkp/js/` files. OJS's `js/pkp.min.js` was rebuilt in pkp/ojs#5852
(`c2acd8290a`, "pkp/pkp-lib#9355 Update pkp.min.js") and holds
`applyToolbarKeyboardPattern`; OMP's and OPS's do not (searched
2026-12-14). `TinyMCEPlugin::getCanDisable()` returns false and its
`settings.xml` enables it on install. Code read 2026-12-14.

<a id="fn-td1"></a>
**td1** — to drive: as Journal Manager, open Settings › Website ›
"Setup" › "Navigation", "Add item", choose "Custom Page", type "Plain
words" in "Content" with no link in it, Shift+Tab to "Copy", then
press End and ArrowLeft until "Insert/edit link": record whether the
greyed-out "Remove link" is a stop on the way or is passed over; do the
same on OMP and OPS once their older bars follow Rule 1 (A1).

<a id="fn-td2"></a>
**td2** — to drive: as Journal Manager, in the "Custom Page" item
window of Settings › Website › "Setup" › "Navigation", type "Escape
test" in "Content", Shift+Tab to "Copy" and press Escape: record where
the focus is (the text or elsewhere) and whether the "Add item" window
is still open with the words in it.

<a id="fn-td3"></a>
**td3** — to drive: as Journal Manager, open a scratch submission's
"Title & Abstract" with the browser window 1280 pixels wide, then 560
pixels wide: record per app which of the "Abstract"'s buttons stay on
the bar and whether "More" shows (OPS's bar did not overflow at 560 in
the PR review; if it never does, record the width at which the
"Custom Page" item's "Content" bar shows "More" instead), and that all
the buttons are back on the bar at 1280.

<a id="fn-td4"></a>
**td4** — to drive: as Journal Manager on "Title & Abstract" at 560
pixels wide (the bar with "More", td3), Tab to the "Abstract"'s bar,
End to "More", Enter, then Escape: record whether the popup closes,
where the focus is ("More" or elsewhere), and whether the workflow
panel is still open; then click "More" twice and record that the
second click closes the popup.

<a id="fn-td5"></a>
**td5** — to drive: as Journal Manager on "Title & Abstract", type
"strong linked" in the "Abstract", make "strong" bold with "Bold" and
"linked" a link with "Insert/edit link" ("URL" "https://example.org"),
select both words, Ctrl+C, click into the Title's text at its end,
Ctrl+V and press "Save": record what the Title shows after a reload,
"strong" bold or plain, "linked" plain words or a link.

<a id="fn-td6"></a>
**td6** — to drive: as Journal Manager on "Title & Abstract", type
"first line" in the "Abstract", Enter, "second line", select both
lines, Ctrl+C, click into the Title's text at its end, Ctrl+V and press
"Save": record the Title after a reload: "… first line second line",
"… first linesecond line", only "first line", or two lines.

<a id="fn-td7"></a>
**td7** — to drive: as Journal Manager on "Title & Abstract", in the
"Abstract" select a word made a link earlier and press "Insert/edit
link": record that the window opens with "URL" and "Text to display"
filled; then in the "Custom Page" item's "Content", put the cursor in
a linked word and press "Remove link": record that the word stays and
is no longer a link.

<a id="fn-td8"></a>
**td8** — to drive: as Journal Manager, in Settings › Workflow ›
"Emails", open a template's "Edit Template", select a word of its body,
press "Insert/edit link", type "https://doi.org/{$submissionDoi}" in
"URL", "Save" the link window and then the template; reopen it, put
the cursor in the word and press "Insert/edit link": record the "URL"
(the whole address or "{$submissionDoi}" alone). Then on "Title &
Abstract" make a word of the "Abstract" a link to "/about", press
"Save", reload and reopen the link window: record "/about" or a full
address.

<a id="fn-td9"></a>
**td9** — to drive: as Journal Manager on "Title & Abstract", select a
word of the "Abstract", press "Insert/edit link", leave "URL" empty and
press "Save": record whether a link is inserted and whether the window
shows a message or closes.

<a id="fn-td10"></a>
**td10** — to drive: as Journal Manager on "Title & Abstract", in an
empty "Abstract" press "Bullet list", type "one", Enter, "two", Enter,
Enter, "after": record that "after" is a plain paragraph under a
two-item list; then put the cursor in "two" and press Tab: record
whether the item moves in under "one" (a list inside the list) or the
focus leaves the box (to "Save"); then press "Bullet list" on "one" and
record that the items turn back into paragraphs.

<a id="fn-td11"></a>
**td11** — to drive: as Journal Manager in a template's "Edit Template"
(Settings › Workflow › "Emails"), type "Hello {$contextName} there" by
hand into the body: record whether "{$contextName}" shows as a grey
label at once, after the cursor leaves the box, or only after "Save"
and reopening; with the cursor right after the label press ArrowLeft
once and record where the cursor lands (before the label or inside
it), then Backspace after the label and record whether the whole
placeholder goes; undo, "Save", reopen and record the label still
reads as the placeholder.

<a id="fn-td12"></a>
**td12** — to drive: as Journal Manager in the "Custom Page" item
window, Tab to the "Content" bar, End to "Insert Tag", Enter: record
whether the menu opens, where the focus is, and whether ArrowDown moves
through the five tags and Enter on "Principal Contact Name (…)"
inserts it; "Save" the item, reopen its "Edit": record that the label
reads as the menu item; press "Source code" and record that it shows
"{$contactName}". Then with the interface in French ("Change
Language", "Français (Canada)") record the tooltip of "Insert Tag" and,
in a custom block's "Content", the menu's one item (A6).

<a id="fn-td13"></a>
**td13** — to drive: as a Journal Manager of the seeded journal,
choose "Français (Canada)" under "Change Language" and open a
submission's "Title & Abstract": record the tooltips of the
"Abstract"'s buttons ("Gras", "Italique", "Exposant", "Indice",
"Insérer/modifier lien", the two list buttons) and the Title's
"Formatting" ("Mise en forme"), and in the link window its heading and
boxes.

<a id="fn-td14"></a>
**td14** — to drive: with Arabic installed on the site and ticked
under "UI" on a scratch journal, as its Journal Manager in Arabic open
a scratch submission's "Title & Abstract": record the order of the
"Abstract"'s buttons from left to right; Shift+Tab from its text to the
first button and record where it sits; press ArrowLeft three times,
ArrowRight three times, Home and End and record each button reached;
then the same in the "Custom Page" item's "Content" bar; then type
"نص" in the Abstract and record that it starts at the right.

<a id="fn-td15"></a>
**td15** — to drive: on a scratch journal with English and Arabic
under "Forms" (Arabic installed), with the interface in English: as
Journal Manager open the "Custom Page" item window and type "abc" in
the Arabic "Content" box and in the English one: record which way each
writes (the text starting at the right or at the left); then on a
scratch submission in both languages type "abc" in the Arabic
"Abstract" of "Title & Abstract" and record the same (A7).

<a id="fn-td16"></a>
**td16** — to drive: as Journal Manager in the "Custom Page" item
window, type "café – naïve" in "Content" and press "Source code":
record whether it reads "café – naïve" or shows codes such as
"&eacute;"; "Save", reopen and record the same.

<a id="fn-td17"></a>
**td17** — to drive: on a scratch journal with English and French
under "Forms", as Journal Manager open the "Custom Page" item window:
record whether the empty "Content" box shows "English" in grey, and the
French one "French" (or its French name), and whether the grey name
goes once the cursor is in the box and comes back when the box is left
empty.

<a id="fn-f-a1"></a>
**f-a1 — A1 evidence.** Seen in the PR review, round 2, on OMP
`a97675df4` and OPS `ee7b1ef39e` with lib/pkp at `c77266acd9` and the
test installs' `enable_minified = On`: in the "Custom Page" item
window, Tab from "Path" went into the "Content" text and on to
"Preview"; the bar kept `role="group"`, its eight groups
`role="toolbar"` and every button `tabindex="-1"`; Shift+Tab from the
text went back to "Path". The apps' `js/pkp.min.js` predates the
pkp-lib change (note n). OJS, with the rebuilt file, followed Rules 1–7
(note d).

<a id="fn-f-a2"></a>
**f-a2 — A2 evidence.** pkp-lib `SiteHandler.js`'s `execCommand`
wrapper adds `skip_focus` whenever `toolbar.contains(document.activeElement)`;
the component keeps a click from moving the focus, so a click on
another button leaves it on the focused one. ui-library's wrapper adds
it only after a key (`isUsingKeyboard`). Seen in the PR review, round
2, OJS at pkp/ojs#5852 with the rebuilt `js/pkp.min.js`: "Legacy plain"
typed, Shift+Tab ("Copy"), a click on "Bold", " clicked" typed: the
focus stayed on "Copy" and the text stayed "Legacy plain"; a click on
"Bold" from the text put the focus in the text and " clicked" came out
bold; with the ui-library check copied into the page, the first case
did the same.

<a id="fn-f-a3"></a>
**f-a3 — A3 evidence.** Seen in the PR review, round 2: OJS
(`escape.js`), a scratch submission's "Title & Abstract" in the
workflow panel, words typed in the "Abstract", Shift+Tab to "Bold" and
Escape: the panel closed and the address went back to the dashboard's
list; the same after Enter on "Bold", and after Alt+F10 in place of
Shift+Tab; OMP and OPS likewise in `toolbar-keys.js`'s `commands` leg
(the editor gone after Escape). At the base (ui-library `964319d1ba`)
Alt+F10 and Escape closed the panel too. A listener that answers Escape
on a toolbar button with the editor's focus and stops the key there
(the review's `fix-escape.diff`) kept the panel open with the focus in
the text. The "Custom Page" item: Escape on "Copy" put the focus in
the text (td2 for the window).

<a id="fn-f-a4"></a>
**f-a4 — A4 evidence.** Seen in the PR review, rounds 1 and 2, all
three apps (`toolbar-keys.js` `mouse` leg): the focus in "Prefix", a
click on the Title's "Formatting" then on the Subtitle's left two
popups listed; a click on the page's heading closed both.
`FieldRichText.vue::closeToolbar()` runs on the editor's `blur`, which
an editor whose popup was opened by a click without the focus never
gets.

<a id="fn-f-a5"></a>
**f-a5 — A5 evidence.** `FieldRichTextarea.vue` `compiledInit`'s
`urlconverter_callback` replaces any address that matches
`/\{\$(\w*)\}/` with the match alone; its comment ("removes script_host
from smarty variables") is about the address the browser builds in
front of a bare `{$name}`. The older windows set `convert_urls: false`
and keep any address. Code read 2026-12-14; td8 drives it.

<a id="fn-f-a6"></a>
**f-a6 — A6 evidence.** Note j: `plugin.js` writes 'Insert Tag' and
'No tags are available.' into the menu, and the plugin's locale keys
for the same texts are read by nothing (a grep of the plugin, lib/pkp
and the app finds the keys only in `locale/*/locale.po`). Code read
2026-12-14; td12 drives it.

<a id="fn-f-a7"></a>
**f-a7 — A7 evidence.** Note k: the newer forms' `isRTL` reads the
page's direction only; the field's `localeKey` plays no part. The
older windows' `textarea.tpl` prints `dir="rtl"` per box from the
box's language. Code read 2026-12-14; td15 drives it.

<a id="fn-s1"></a>
**s1 — the scenarios' install.** A scratch journal with a throwaway
Journal Manager and a scratch submission with a title, subtitle and
abstract (`createContext`, `createSubmission`); "Title & Abstract" is
opened from the dashboard
(`dashboard/editorial?workflowSubmissionId={id}&workflowMenuKey=publication_{publicationId}_titleAbstract`),
the "Custom Page" item window from Settings › Website › "Setup" ›
"Navigation" (`NavigationChromePages.js` `NavigationTab.addItem()`).
The French interface runs on `publicknowledge` (fr_CA is a UI
language there) with a ready manager account (`seed-facts.md`); a
right-to-left interface needs Arabic installed on the site, which
`scenarios.md` "Field shapes not built yet" says is done on screen and
taken off in a `finally`; a second form language is
`context.supportedFormLocales`. A narrow window is the browser's
viewport (560 × 900). Accounts and passwords: `users.md`.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| A newer form's multi-line box (e.g. "Abstract") | the workflow panel's Publication › "Title & Abstract" (`dashboard/editorial?workflowSubmissionId={id}&workflowMenuKey=publication_{pid}_titleAbstract`); Settings texts; Settings › Workflow › "Emails", "Edit Template" | PLUG-028 |
| A one-line box ("Title", "Subtitle") | "Title & Abstract"; the submission wizard's first page (`submission`); Settings › Website › "Highlights", "Add Highlight" | PLUG-028 |
| An older window's box (full bar) | Settings › Website › "Setup" › "Navigation", "Add item", "Custom Page", "Content" (`management/settings/website`) | PLUG-028 |
| An older window's box (short bar) | "Custom Block Manager", "Add Block", "Content"; an issue's "Description" {OJS}; "Email Reviewer" | PLUG-028 |
| The component and its language files | `lib/pkp/lib/vendor/tinymce/tinymce/` (older windows), `js/build.js` (newer forms), `plugins/generic/tinymce/langs/{language}.js` | PLUG-028 |
| The "TinyMCE Plugin" row | Settings › Website › "Plugins" › "Installed Plugins" | PLUG-028 |

## Reference — code anchors

- ui-library: `src/components/Form/fields/FieldRichTextarea.vue`
  (`applyToolbarKeyboardPattern()`, `compiledInit`, `isRTL`),
  `FieldRichText.vue` (`compiledInit`, `leavePopupToolbar()`,
  `closeToolbar()`), `FieldPreparedContent.vue` (`addInsertButton()`,
  `insert()`), `src/components/Composer/Composer.vue` (`bodyInit`),
  `src/managers/DiscussionManager/DiscussionMessages.vue`.
- pkp-lib, newer forms: `classes/components/forms/FieldRichText.php`,
  `FieldRichTextarea.php`, `classes/components/forms/publication/TitleAbstractForm.php`,
  `classes/components/forms/highlight/HighlightForm.php`,
  `classes/components/forms/submission/StartSubmission.php`,
  `classes/template/PKPTemplateManager.php` (`tinyMceContentCSS`,
  `tinyMceOneLineContentCSS`).
- pkp-lib, older windows: `js/controllers/SiteHandler.js`
  (`initializeTinyMCE()`, `triggerTinyMCEInitialized()`,
  `applyToolbarKeyboardPattern()`, `triggerTinyMCESetup()`),
  `js/classes/Handler.js` (`initializeTinyMCE()`),
  `js/classes/TinyMCEHelper.js`, `templates/form/textarea.tpl`,
  `templates/controllers/grid/navigationMenus/customNMIType.tpl`,
  `templates/layouts/backend.tpl`.
- The apps: `plugins/generic/tinymce/` (`TinyMCEPlugin.php`,
  `plugins/pkpTags/plugin.js`, `plugins/pkpWordcount/plugin.js`,
  `styles/content.css`, `styles/content_oneline.css`, `langs/`,
  `locale/`), `js/pkp.min.js`, `package.json` (`tinymce`,
  `@tinymce/tinymce-vue`); OMP `templates/controllers/grid/users/chapter/form/chapterForm.tpl`.
- Configuration: `config.TEMPLATE.inc.php` (`allowed_title_html`,
  `enable_minified`).
