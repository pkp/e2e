---
name: the-rich-text-editor
status: verified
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
component underneath that breaks it is caught. <sup>a</sup>

Which boxes a form has, which buttons each bar offers, their word
limits and what a saved text does afterwards stay with the feature
whose form holds the box (Cross-feature interactions). <sup>o</sup>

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

**The boxes and their bars.** A button is named here, and to a screen
reader, by the name the editor gives it in the interface language
(English below). Its tooltip shows that name followed by its key where
it has one: "Bold (Ctrl+B)", "Insert/edit link (Ctrl+K)"; "Formatting"
and "Insert Tag" show the name alone. Which bar a given box has is its
form's; the rows give the kinds and an example of each. <sup>c</sup>

| Box | Its bar, left to right | Examples |
|-----|------------------------|----------|
| One-line box (newer forms) | One button, "Formatting", at the right end of the box; it opens "Bold", "Italic", "Underline", "Superscript", "Subscript" (Rules 10–15) | "Title" and "Subtitle" on a submission's "Title & Abstract"; the title on the first page of the submission wizard; a highlight's "Title" <sup>c</sup> |
| Multi-line box (newer forms) | The buttons its form chooses, in groups. A box whose form chooses none: "Bold", "Italic", "Superscript", "Subscript", "Insert/edit link". The "Abstract": "Bold", "Italic", "Superscript", "Subscript", "Insert/edit link", "Bullet list", "Numbered list". An email template's body: "Bold", "Italic", "Superscript", "Subscript", "Insert/edit link", "Blockquote", "Bullet list", "Numbered list", "Insert Content". A decision's email page ("Notify Authors"): "Bold", "Italic", "Superscript", "Subscript", "Insert/edit link", "Attach Files", "Insert Content" | Settings texts; "Abstract" on "Title & Abstract"; Settings › Workflow › "Emails", "Edit Template"; "Notify Authors" of "Decline Submission" <sup>c</sup> |
| Older window's box, short bar | "Copy", "Paste", "Bold", "Italic", "Underline", "Insert/edit link", "Remove link", "Source code", "Fullscreen", "Insert/edit image", "Insert Tag" | A custom block's "Content"; an issue's "Description" {OJS}; the message of "Email Reviewer" <sup>c</sup> |
| Older window's box, full bar | "Copy", "Paste", the "Paragraph" choice ("Paragraph", "Heading 2", "Heading 3"), "Bold", "Italic", "Underline", "Blockquote", "Bullet list", "Numbered list", "Superscript", "Subscript", "Insert/edit link", "Remove link", "Source code", "Fullscreen", "Insert/edit image", "Insert Tag" | The "Content" of a "Custom Page" item (Settings › Website › "Setup" › "Navigation", "Add item") <sup>c</sup> |

A chapter's "Abstract" on a press has a third older bar: the short one
with "Bullet list", "Numbered list", "Superscript" and "Subscript" after
"Underline". <sup>c</sup>

**The link window** (Rule 16), headed "Insert/Edit Link": "URL", "Text
to display", "Title", "Open link in..." ("Current window" or "New
window"), and "Cancel" and "Save" at its foot. None of its boxes is
required by the editor: "Save" with "URL" empty closes the window with
no message and inserts no link. <sup>g</sup> <sup>td9</sup>

## Rules & state

### The toolbar as one stop on the Tab key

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
     it returns to the bar, as long as no key reached the narrowed bar
     in between: after a Shift+Tab onto the narrowed bar, the widened
     bar's stop is its first button, "Bold", instead. Narrowing the
     window so that the remembered button moves into "More" also takes
     the focus out of the box's text ⚠ [A10](#a10). <sup>d</sup>
3. **Arrows, Home and End.** On the bar, ArrowRight moves the focus to
   the next button and ArrowLeft to the previous one, across the gaps
   between the bar's groups, wrapping from the last button to the
   first and back. Home moves to the first button and End to the last,
   which is "More" when the bar has it. A button the editor greys out,
   such as "Remove link" with no link at the cursor, stays a stop for
   the arrows; Enter on it does nothing. <sup>d</sup> <sup>td1</sup>
4. **Using a button.** Enter or Space on a button does what a click
   does, and the focus stays on the button, so several buttons can be
   used in a row: with words selected, Enter on "Bold", ArrowRight and
   Space on "Italic" make them bold and italic. A click with the mouse
   puts the focus back in the text instead, so typing goes on there:
   words typed after a click on "Bold" come out bold. A click does
   this in both builds, also while another button of the bar has the
   focus. <sup>d</sup>
5. **Leaving the bar.** Tab leaves the bar forward and Shift+Tab
   backward, from any of its buttons. Escape on a button returns the
   focus to the box's text and closes nothing around it: an older
   window, or the workflow panel around a form such as "Title &
   Abstract" ([→ the workflow
   panel](U24-workflow-screen-and-stage-access.md#workflow-entry)),
   stays open with the typing in it, and on a Settings page the focus
   just goes back into the text. On a press and a preprint server,
   Escape on a button of an older window's bar, with words in the box,
   has the browser ask "The data on this form has changed. Do you wish
   to continue without saving?", as closing the window does
   ⚠ [A1](#a1). <sup>d</sup> <sup>td2</sup>
6. **Alt+F10.** In the text, Alt+F10 moves the focus to the bar's
   first button as well, the component's own way in; from there the
   bar works as Rules 2–5 say. <sup>d</sup>
7. **What a screen reader hears.** Each bar is announced as one
   toolbar holding groups of buttons, and each button by its name in
   the Fields table. On a press and a preprint server whose
   installation runs the compiled scripts (Rule 1), the older
   windows' bars are announced the other way round, as a group
   holding toolbars ([A1](#a1)). <sup>d</sup>
   - **The box's name.** A box's text and its bar are both named
     after the box's label, the word "Required" added where the box
     must be filled in: the Title's text is "Title Required", its bar
     "Title Required", where before every box's text was a frame
     called "Rich Text Area". The words under a box (its description,
     the count of languages filled in such as "1/2 languages
     completed", an error such as "This field is required.") are the
     description of the editor's frame, the box drawn around its bar
     and its text: they are read once, on entering that box, and the
     bar and the text themselves carry no description, so moving
     between them reads nothing more. In an older window
     the "Content" box's text and bar are named "Content". <sup>q</sup>
   - **The label.** A click on a box's label puts the focus in its
     text, as a click on any other field's label does: on "Abstract",
     in the Abstract's text; in an older window, on "Content", in the
     "Content" text. <sup>q</sup>

### "More": a bar too wide for its box

8. **Buttons that do not fit.** When a box is too narrow for its bar (a
   narrow window, the browser zoomed in), the buttons that do not fit
   leave the bar for a popup, and a "More" button, three dots whose
   tooltip reads "Reveal or hide additional toolbar items", ends the
   bar as its last stop. The buttons come back as the window widens.
   <sup>f</sup> <sup>td3</sup>
9. **The popup.** Enter, Space or a click on "More" opens a popup under
   the bar holding the hidden buttons in their groups, the focus on the
   first, and a second press of "More" closes it. On a journal's
   "Abstract", the first click on a page opened afresh only puts the
   focus on "More", and the popup opens on the second ⚠ [A6](#a6).
   <sup>f</sup>
   - 9a. **Inside the popup.** The arrows move within a group; Tab
     moves to the next group, and from the last group back to the
     first; the popup stays open. A button in the popup works as on the
     bar (Rule 4): "Insert/edit link" opens the link window (Rule 16).
     Escape closes the popup and leaves the focus on "More".
     <sup>f</sup> <sup>td4</sup>

### One-line boxes

10. **"Formatting".** A one-line box shows one button at its right end,
    "Formatting", at all times, whether or not the box has the focus.
    <sup>e</sup>
11. **The popup.** Enter, Space or a click on "Formatting" opens a
    popup just above the box, at its right end, with "Bold", "Italic",
    "Underline", "Superscript" and "Subscript", the focus on "Bold".
    ArrowRight and ArrowLeft move through all five, wrapping; Home and
    End leave the focus where it is. Enter or Space on one formats the
    selected words and leaves the popup open, the focus on that
    button. <sup>e</sup>
12. **Leaving the popup.** Tab in the popup closes it and moves on to
    what follows "Formatting" (the next field); Shift+Tab closes it and
    returns to the box's text; Escape closes it and leaves the focus on
    "Formatting". <sup>e</sup>
13. **Closing it with the mouse.** A popup opened with the keys, or
    with a click while its box had the focus, closes on a click
    anywhere else. One clicked open while the focus was elsewhere (in
    "Prefix", say) closes only on a click into another rich-text box: a
    click on "Prefix" or on the page leaves it open, and the popups of
    two boxes clicked open one after the other both stay open
    ⚠ [A2](#a2). <sup>e</sup>
14. **One line only.** Enter, with or without Shift, does nothing in a
    one-line box: its text stays on one line. <sup>e</sup>
15. **What a one-line box keeps.** Bold, italic, underline, superscript
    and subscript, and no other formatting (Settings bullet 2). Ctrl+B,
    Ctrl+I and Ctrl+U do what the popup's first three buttons do. A
    format switched on with nothing selected, by these keys or by the
    popup's "Bold", shows on the words typed next, but the title then
    cannot be saved ⚠ [A7](#a7). <sup>e</sup>
    - 15a. **Pasted text.** Text pasted from elsewhere keeps only those
      five kinds. Bold and italic copied from a multi-line box are
      dropped, though they look alike, and so is a link, a heading or
      a list. Their words are kept: a heading's and a list's run on
      with no space <sup>td5</sup>; two paragraphs become one line,
      joined by a space <sup>td6</sup>. <sup>e</sup>

### Links and lists (in the boxes whose bar has these buttons)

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
    ⚠ [A3](#a3). <sup>g</sup> <sup>td8</sup>
18. **Lists.** "Bullet list" or "Numbered list" turns the paragraph the
    cursor is in, or the selected paragraphs, into a list. Enter starts
    a new item and Enter on an empty item ends the list. The same
    button pressed again turns the item the cursor is in back into a
    paragraph, or every selected item when the list is selected. Tab
    in an item moves it in under the item before, as a list inside the
    list; the focus stays in the box. What a saved list becomes is the
    form's ([Publication metadata](U40-publication-metadata.md) for the
    "Abstract"). <sup>h</sup> <sup>td10</sup>

### Placeholders and tags

19. **Placeholders in the newer forms.** Text of the shape
    "{$recipientName}", the placeholders of email templates, shows in a
    newer form's box as a small grey label in capitals, and is one
    piece: ArrowLeft from right after it selects the whole label, and
    Backspace or Delete beside it, or with it selected, removes it
    whole. It is saved as it was written. <sup>i</sup>
    <sup>td11</sup>
    - 19a. **Typed by hand.** A placeholder typed by hand stays plain
      text, and Backspace after it removes only the "}", until the box
      is next loaded (the form opened again after its "Save", or the
      page reloaded): then it shows as a label. On a decision's email
      page, one typed into the letter turns into its value as the "}"
      is typed, and the cursor jumps to the start of the letter
      ⚠ [A8](#a8).
      <sup>i</sup> <sup>td11</sup>
    - 19b. **"Insert Content".** In "Edit Template", "Insert Content"
      puts a placeholder in as a label at once; on a decision's email
      page it puts in the placeholder's value as plain text ([→ "Insert
      Content"](U34-editorial-decision-recording.md#insert-content)).
      <sup>i</sup> <sup>td11</sup>
20. **"Insert Tag" in the older windows.** The last button of an older
    window's bar, "Insert Tag", opens a menu of the tags the box
    offers, each with its value, such as "Principal Contact Name ("Site
    Admin")". A box that offers none lists one entry, "No tags are
    available.", in the menu's ordinary text; pressing it closes the
    menu and puts nothing in the text. "Insert Tag" and "No tags are
    available." read in English whatever the interface language
    ⚠ [A4](#a4). <sup>j</sup> <sup>td12</sup>
    - 20a. **The tag in the text.** A chosen tag sits in the text as a
      small grey label in capitals reading the menu item ("PRINCIPAL
      CONTACT NAME ("SITE ADMIN")"), one piece as in Rule 19. It is
      saved as the tag itself ("{$contactName}") and shows as the label
      again when the window is opened next. <sup>j</sup>
      <sup>td12</sup>
    - 20b. **By keyboard.** Enter on "Insert Tag" opens the menu with
      its first entry highlighted and the focus left on the button. The
      first ArrowDown moves the focus into the menu, onto that first
      entry; each ArrowDown after it moves the highlight down, from the
      last entry back to the first. Space puts the highlighted tag in
      and returns the focus to the text.
      <sup>j</sup> <sup>td12</sup>

### Language and direction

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
    ends; Home moves to the rightmost button and End to the leftmost
    (the older windows of a press and a preprint server: [A1](#a1)).
    <sup>k</sup> <sup>td14</sup>
23. **Which way the text runs.** In the newer forms a box writes in the
    interface's direction, whatever language the box is for: in an
    English interface the Arabic box of a two-language field writes
    from left to right ⚠ [A5](#a5). An older window's box also writes
    in the interface's direction when the window first opens, its
    Arabic box included. Once a window with an Arabic box has opened,
    every older box opened again on that page writes from right to
    left, an English one included, until the page is reloaded
    ⚠ [A9](#a9). <sup>k</sup> <sup>td15</sup>

### What the editor leaves out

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
    name in grey ("English", and "French" for the French box in an
    English interface) for as long as it is empty, the cursor in it or
    not. The name goes with the first character typed and comes back
    when the box is emptied. <sup>m</sup> <sup>td17</sup>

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
   [A1](#a1). <sup>n</sup>
   - Off, the older windows run from the separate script files, which
     hold the one-stop bar of Rules 1–7 in all three apps, and the
     newer forms load the same scripts as at the other end. This end
     is read from the code: no test installation runs with it Off.
     <sup>p</sup>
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
  owns a decision's email pages and their "Insert Content" and "Attach
  Files" windows;
  [Emails management](U56-emails-management.md) the placeholders each
  email offers and the "Edit Template" window; this spec owns the
  placeholder as one piece in the box.
- [Languages & locales](U57-languages-and-locales.md) owns "Change
  Language", installing a language and the right-to-left pages; this
  spec owns the bars and boxes in them.
- [Workflow screen & stage access](U24-workflow-screen-and-stage-access.md)
  owns the workflow panel and its closing; Rule 5 says that Escape on
  a bar leaves it open.
- [Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)
  owns the Navigation item window; [Highlights](U11-highlights.md) and
  [Submission wizard](U21-submission-wizard.md) own their one-line
  titles; [Plugins management](U62-plugins-management.md) owns the
  "TinyMCE Plugin" row.

## Canonical scenarios

The scenarios run on a scratch journal with a throwaway Journal Manager,
with a scratch submission where they open "Title & Abstract"; where the
interface changes language, the scratch journal has French or Arabic
added under "UI". <sup>s1</sup>

1. **A newer form's bar, by keyboard and by mouse**

   Given: Journal Manager, on the "Title & Abstract" page of a scratch
   submission (its workflow, then "Publication", then "Title &
   Abstract"), opened afresh, whose Title reads "Rich text title",
   Subtitle "Rich text subtitle" and Abstract "Rich text abstract.".

   - **The tooltips**: point at the "Abstract"'s "Bold": the tooltip
     reads "Bold (Ctrl+B)"; at its "Insert/edit link": "Insert/edit link
     (Ctrl+K)"; at the Title's "Formatting": "Formatting" (Fields).
   - **The Tab walk**: click into "Prefix" and press Tab seven times: the
     focus goes to the Title's text, the Title's "Formatting", the
     Subtitle's text, the Subtitle's "Formatting", the "Abstract"'s
     "Bold", the "Abstract"'s text, then "Save". Press Shift+Tab seven
     times: the same stops back to "Prefix". On the page opened afresh
     the "Abstract"'s stop is "Bold", its first button (Rules 1, 2).
   - **The arrows, Home and End**: press Tab five times, to the
     "Abstract"'s "Bold", then ArrowRight seven times: "Italic",
     "Superscript", "Subscript", "Insert/edit link", "Bullet list",
     "Numbered list", then "Bold" again. ArrowLeft: "Numbered list".
     Home: "Bold". End: "Numbered list" (Rule 3).
   - **The remembered stop**: press ArrowLeft, to "Bullet list", then
     Tab: the focus is in the "Abstract"'s text; Shift+Tab: "Bullet list"
     again. Press Tab twice, to "Save", and Shift+Tab twice: "Bullet
     list" once more (Rule 2).
   - **By mouse**: click at the end of the "Abstract"'s text, click
     "Bold" and type " clicked": the focus stays in the text and
     " clicked" comes out bold. Press Shift+Tab: the focus is on "Bullet
     list", still the button last reached with the keys; click "Italic"
     and type " again": " again" goes into the text after " clicked"
     (Rules 2, 4).
   - **Using a button by keyboard**: press Ctrl+Home, and
     Shift+Ctrl+ArrowRight twice to select "Rich text";
     Shift+Tab ("Bullet list"), Home ("Bold") and Enter: "Rich text"
     turns bold and the focus stays on "Bold". ArrowRight ("Italic") and
     Space: "Rich text" is bold and italic, the focus on "Italic"
     (Rule 4).
   - **Escape**: press Escape: the focus is back in the "Abstract"'s
     text, and the workflow panel around "Title & Abstract" stays open,
     the "Abstract" reading "Rich text abstract. clicked again" as before
     (Rule 5).
   - **What a screen reader hears**: a screen reader announces the
     "Abstract"'s bar as one toolbar holding groups of buttons, and its
     first button as "Bold". It announces the Title's text and the
     Title's bar as "Title Required" (Rule 7).
   - **The label**: click into "Prefix", then on the label "Abstract":
     the focus is in the Abstract's text (Rule 7).
   - **What the editor leaves out**: none of the page's three boxes has
     a menu bar above its bar or a status line under its text, and no
     notice about a licence or a key shows over any of them (Rule 24).
   - **An error read out**: click into the Title's text, press Ctrl+A
     and Delete, then "Save": "This field is required." shows under the
     Title, and a screen reader is given it as the description of the
     box drawn around the Title's bar and text, which had none before;
     the Title's text itself still has no description (Rule 7).
   - **The browser's own menu**: click at the end of the "Abstract"'s
     text, type " recieve" and right-click on "recieve": the browser's
     own menu opens, with its spelling suggestions, and the browser
     underlines the misspelt word (Rule 25).
   - **Control**: press Shift+Tab, onto "Italic", the button last
     reached with the keys, then Tab: the focus goes into the
     "Abstract"'s text, not on to "Superscript": Tab leaves the bar from
     any of its buttons, and only the arrows move along it (Rules 1, 5).

2. **A title's "Formatting" popup, one line and five kinds**

   Given: Journal Manager, on the "Title & Abstract" page of a scratch
   submission, opened afresh, whose Title reads "Rich text title",
   Subtitle "Rich text subtitle" and Abstract "Rich text abstract.".

   - **"Formatting" at all times**: click into "Prefix": the Title and
     the Subtitle each show "Formatting" at the box's right end
     (Rule 10).
   - **One line only**: click at the end of the Title's text and type
     " one", press Enter, type "two", press Shift+Enter and type "three":
     the Title reads "Rich text title onetwothree", on one line
     (Rule 14).
   - **The popup by keyboard**: press Ctrl+A, selecting the whole title,
     then Tab: the focus is on the Title's "Formatting" (Rule 1). Press
     Enter: a popup opens just above the Title, at its right end, with
     "Bold", "Italic", "Underline", "Superscript" and "Subscript", the
     focus on "Bold". ArrowRight five times: "Italic", "Underline",
     "Superscript", "Subscript", then "Bold" again; ArrowLeft:
     "Subscript"; Home, then End: the focus stays on "Subscript".
     ArrowLeft twice, to "Underline", and Enter: the title is underlined,
     the popup stays open and the focus stays on "Underline" (Rule 11).
   - **Leaving the popup**: press Escape: the popup closes, the focus on
     "Formatting". Press Space: the popup opens again, the focus on
     "Bold"; Shift+Tab: it closes and the focus is in the Title's text.
     Press Tab, then Enter, then Tab: the popup closes and the focus is
     in the Subtitle's text (Rules 11, 12).
   - **The keys**: click into the Title's text, press Ctrl+A, then
     Ctrl+I: the title is italic as well as underlined. As everywhere in
     this scenario the words are selected first: a format switched on
     with nothing selected is left out [A7](#a7) (Rule 15).
   - **Closing it with the mouse**: click into the Title's text, then on
     its "Formatting": the popup opens, the focus on "Bold"; click
     "Prefix": the popup closes. Click into the Title's text, press Tab
     and Enter: the popup opens; click "Prefix": it closes (Rules 11, 13).
   - **Pasted text**: in the "Abstract", press Ctrl+A and type "first
     line", press Enter and type "second line"; press Ctrl+A, click
     "Bold", and copy with Ctrl+C. Click at the end of the Subtitle's
     text, type a space and paste with Ctrl+V: the Subtitle reads "Rich
     text subtitle first line second line", on one line, and the pasted
     words are not bold (Rule 15a).
   - **Saved**: press "Save" and reload the page: the Title reads "Rich
     text title onetwothree", italic and underlined, and the Subtitle
     "Rich text subtitle first line second line", on one line, with no
     bold (Rules 14, 15, 15a).
   - **Control**: the Subtitle's own words were never selected for a
     format: after the reload "Rich text subtitle" is neither italic nor
     underlined, the popup's buttons having formatted the selected words
     alone (Rule 11).

3. **Links and a placeholder in the "Abstract"**

   Given: Journal Manager, on the "Title & Abstract" page of a scratch
   submission, opened afresh, whose Abstract reads "Rich text
   abstract.".

   - **A link by keyboard**: double-click "abstract" in the "Abstract",
     press Shift+Tab ("Bold") and ArrowRight four times ("Insert/edit
     link"), then Enter: the window "Insert/Edit Link" opens with "URL",
     "Text to display" holding "abstract", "Title", "Open link in..."
     offering "Current window" and "New window", and "Cancel" and "Save"
     at its foot, the focus in "URL". Type "/about" and press Enter: the
     window closes, "abstract" is a link and the focus is back in the
     text (Fields; Rule 16).
   - **A link by mouse**: double-click "Rich", click "Insert/edit link",
     type "https://example.org/full" in "URL" and press "Save": "Rich"
     is a link (Rule 16).
   - **An empty "URL"**: double-click "text", click "Insert/edit link"
     and press "Save" with "URL" empty: the window closes with no
     message, and "text" stays plain words (Fields).
   - **A link opened again**: click into "abstract" and click
     "Insert/edit link": the window opens filled in, "URL" reading
     "/about" and "Text to display" "abstract"; press "Cancel"
     (Rule 16).
   - **A placeholder typed**: click at the end of the text and type
     " Hello {$contextName}": it stays plain text as typed. Press
     Backspace: only the "}" goes; type "}" again, then " there"
     (Rule 19a).
   - **Saved and loaded again**: press "Save" and reload the page. Click
     into "abstract" and click "Insert/edit link": "URL" reads "/about";
     press "Cancel". The same on "Rich": "https://example.org/full";
     press "Cancel" (Rule 17). "{$contextName}" now shows between
     "Hello" and "there" as a small grey label in capitals (Rules 19,
     19a).
   - **One piece**: click between the label and " there", so the cursor
     is right after the label, and press ArrowLeft once: the whole
     label is selected. Press Delete: the label goes whole. Press "Save"
     and reload: "Hello" and "there" with no
     label between them (Rule 19).
   - **Control**: the "Abstract"'s bar offers no "Remove link"; that
     button is on the older windows' bars only (Fields; Rule 16).

4. **Lists in the "Abstract"**

   Given: Journal Manager, on the "Title & Abstract" page of a scratch
   submission whose Abstract reads "Rich text abstract.".

   - **Selected paragraphs numbered**: click at the end of the
     "Abstract"'s text, press Enter and type "p2"; press Ctrl+A and click
     "Numbered list": "Rich text abstract." and "p2" are a two-item
     numbered list. Press Ctrl+A and click "Numbered list" again: both
     are paragraphs once more (Rule 18).
   - **A list typed**: click at the end of "p2", press Enter, click
     "Bullet list" and type "one", Enter, "two", Enter, "three", then
     Enter twice and "after": "one", "two" and "three" are a bulleted
     list, and "after" is a plain paragraph under it (Rule 18).
   - **An item moved in**: click at the end of "three" and press Tab:
     "three" moves in under "two", as a list inside the list, and the
     focus stays in the box: type "!" and it reads "three!" (Rule 18).
   - **One item back**: click into "one" and click "Bullet list": "one"
     alone turns back into a paragraph, and "two" is still an item of
     the list (Rule 18).
   - **Control**: click into "after", a paragraph, and press Tab: the
     focus leaves the box for "Save"; Tab moves in a list item only
     (Rules 1, 18).

5. **An older window's box: the bar by mouse, links, characters and a tag**

   Given: Journal Manager, on a scratch journal whose forms take English
   and French, in the "Custom Page" item window (Settings › Website ›
   "Setup" › "Navigation", "Add item", "Custom Page") with "Editor page"
   typed in "Title" and "editor-page" in "Path".

   - **The bar**: the bar above "Content" holds, left to right, "Copy",
     "Paste", the "Paragraph" choice, "Bold", "Italic", "Underline",
     "Blockquote", "Bullet list", "Numbered list", "Superscript",
     "Subscript", "Insert/edit link", "Remove link", "Source code",
     "Fullscreen", "Insert/edit image" and "Insert Tag"; there is no menu
     bar above it, no status line under the text and no notice about a
     licence or a key over the box (Fields; Rule 24).
   - **The empty box**: the empty English "Content" box shows "English"
     in grey, and the French one "French". Click into the English box:
     "English" stays; type "A": the name goes; press Backspace: "English"
     shows again (Rule 27).
   - **By mouse**: type "Legacy plain" in the English "Content", click
     "Bold" and type " clicked": the focus stays in the text and
     " clicked" comes out bold (Rule 4).
   - **Alt+F10, then a click**: press Alt+F10: the focus is on "Copy",
     the bar's first button. Click "Italic" and type " again": " again"
     goes into the text after " clicked" (Rules 4, 6).
   - **Escape**: press Alt+F10, then Escape: the focus is back in the
     text, and the window stays open with "Legacy plain clicked again" in
     "Content"; type " more": it goes into "Content" (Rule 5). On a press
     and a preprint server the Escape has the browser ask "The data on
     this form has changed. Do you wish to continue without saving?";
     "Cancel" leaves the window open and the focus in the text
     [A1](#a1).
   - **Links**: double-click "Legacy" and click "Insert/edit link": the
     window "Insert/Edit Link" opens, "Text to display" holding "Legacy";
     type "/about" in "URL" and press "Save": "Legacy" is a link. Make
     "plain" a link to "https://example.org/about" and "more" a link to
     "https://example.org/more" the same way. Click into "more" and
     click "Remove link": "more" is plain words again, and "Legacy" and
     "plain" are still links (Rule 16).
   - **Characters**: click at the end of the text and type " café –
     naïve"; click "Source code": the code it shows holds "café – naïve"
     as typed, never a code such as "&eacute;" in place of "é"; close it
     (Rule 26).
   - **"Insert Tag" by mouse**: click at the end of the text and click
     "Insert Tag": a menu lists the box's tags, each with its value,
     among them "Principal Contact Name ("Site Admin")". Choose it: it
     sits at the cursor as a small grey label in capitals reading
     "PRINCIPAL CONTACT NAME ("SITE ADMIN")". Press Backspace right after
     it: the label goes whole. Choose it again from "Insert Tag" (Rules
     19, 20, 20a).
   - **Saved and opened again**: press "Save", then the "Settings" arrow
     at the left of "Editor page" in "Navigation Menu Items", then
     "Edit": "Content" shows the tag as the grey label again. Click into
     "Legacy" and click "Insert/edit link": "URL" reads "/about"; press
     "Cancel". The same on "plain": "https://example.org/about"; press
     "Cancel". "Source code" still shows "café – naïve" (Rules 17, 20a,
     26).
   - **Control**: in the window opened again, "more" is plain words:
     "Remove link" took its link alone (Rule 16).

6. **The editor in French**

   Given: Journal Manager, on a scratch journal with French added under
   "UI", the interface in English, and a scratch submission whose
   Abstract reads "Rich text abstract.".

   - **The bars in French**: choose French under "Change Language" in
     the initials menu ([→ "Change
     Language"](U57-languages-and-locales.md#change-language)) and open
     the submission's "Title & Abstract": on the "Abstract"'s bar "Bold"
     reads "Gras", "Italic" "Italique" and "Insert/edit link"
     "Insérer/modifier lien", and the Title's "Formatting" reads "Mise en
     forme" (Rule 21).
   - **The link window in French**: double-click "abstract" in the
     "Abstract" and click "Insérer/modifier lien": the link window opens
     with its heading, its boxes and its buttons in French; close it with
     its cancel button (Rule 21).
   - **Control**: choose English under "Change Language": the same
     buttons read "Bold", "Italic", "Insert/edit link" and "Formatting"
     again (Rule 21; Settings bullet 1).

7. **A right-to-left interface**

   Given: Journal Manager, on a site with Arabic installed and a scratch
   journal with English and Arabic under "UI", "Forms" and
   "Submissions", the interface switched to Arabic under "Change
   Language", and a scratch submission.

   - **The "Abstract"'s bar**: open the submission's "Title & Abstract":
     the "Abstract"'s bar runs from right to left, its first button,
     "Bold", at the right end and "Numbered list" at the left end, each
     button named in Arabic (Rules 21, 22).
   - **The arrows follow the screen**: click into the "Abstract"'s text
     and press Shift+Tab: the focus is on "Bold". ArrowLeft twice:
     "Italic", then "Superscript", moving leftwards; ArrowRight twice:
     "Italic", then "Bold". ArrowRight again: "Numbered list", the
     leftmost, wrapping; ArrowLeft: "Bold", wrapping back. End: "Numbered
     list"; Home: "Bold" (Rule 22).
   - **An older window's bar** {OJS}: open Settings › Website › "Setup" ›
     "Navigation", "Add item", "Custom Page": the bar above "Content"
     runs from right to left, "Copy" at the right end and "Insert Tag",
     the last button, at the left (its name not read here [A4](#a4));
     click into the English "Content" and press Shift+Tab: "Copy"; End:
     "Insert Tag"; Home: "Copy"; ArrowLeft: "Paste", the next button
     leftwards (Rule 22). The older windows of a press and a preprint
     server keep the component's own keys [A1](#a1).
   - **Control**: choose English under "Change Language" and open "Title
     & Abstract" again: the "Abstract"'s bar runs from left to right,
     "Bold" at its left end, and ArrowRight from "Bold" goes to "Italic"
     (Rules 3, 22).

8. **"More" on a narrow "Abstract" bar** {OJS OMP}

   Given: Journal Manager, on the "Title & Abstract" page of a scratch
   submission, opened afresh in a browser window 1280 pixels wide, the
   "Abstract"'s bar holding its seven buttons and no "More".

   - **The remembered button moves into "More"**: click into the
     "Abstract"'s text, press Shift+Tab ("Bold") and ArrowRight four
     times ("Insert/edit link"), then Tab, back into the text. Narrow the
     window to 560 pixels wide: the bar ends with "More", three dots
     whose tooltip reads "Reveal or hide additional toolbar items", and
     "Insert/edit link" has left the bar for the popup "More" opens
     (Rules 8, 9a). The focus has left the text for the workflow panel
     ⚠ [A10](#a10): click at the end of the "Abstract"'s text, which
     leaves the remembered button as it was (Rule 4).
   - **Widened**: with no key pressed on the narrow bar, widen the
     window to 1280 pixels: "More" goes and the seven buttons are back;
     Shift+Tab: the focus lands on "Insert/edit link" again (Rules 2a,
     8).
   - **The popup by keyboard**: press Tab, back into the text, narrow
     the window to 560 pixels again and click at the end of the
     "Abstract"'s text [A10](#a10). Press Shift+Tab: the focus lands on
     the bar's first button, at its left end (Rule 2a). End: the focus
     is on "More" (Rule 3). Press Enter: a popup opens under the bar
     holding the
     buttons that left it, in their groups, the focus on the first. The
     arrows move the focus within its group only; Tab moves it to the
     next group, and from the last group back to the first, the popup
     staying open. Press Escape: the popup closes and the focus is on
     "More" (Rules 9, 9a).
   - **By mouse**: click "More": the popup opens (on a journal, the keys
     having been on the bar [A6](#a6)); click "More" again: it closes
     (Rule 9).
   - **A button in the popup**: click into the "Abstract"'s text and
     press Shift+Tab: the focus is on "More", the button last reached
     with the keys; press Space: the popup opens. Move the focus to
     "Insert/edit link" with Tab, group by group, and press Enter: the
     window "Insert/Edit Link" opens; press "Cancel" (Rules 2, 9, 9a,
     16).
   - **Control**: widen the window to 1280 pixels, click into the
     "Abstract"'s text and press Shift+Tab: the focus is on "Bold", the
     bar's first button, not "Insert/edit link": the button last
     reached with the keys was the narrow bar's "More", which has gone.
     End: the focus is on "Numbered list", the last of the seven
     buttons, and the bar has no "More" (Rules 2a, 3, 8).

   A preprint server does not run this scenario. <sup>s1</sup>

9. **An older window's bar by keyboard** {OJS}

   Given: Journal Manager, on a scratch journal, in the "Custom Page"
   item window (Settings › Website › "Setup" › "Navigation", "Add item",
   "Custom Page") just opened, "Content" empty.

   - **The Tab walk**: click into "Path" and press Tab: the focus is on
     "Copy"; Tab: in the "Content" text; Tab: on "Preview". Shift+Tab
     twice: back on "Copy" (Rules 1, 5).
   - **The arrows, Home and End**: press ArrowRight three times:
     "Paste", the "Paragraph" choice, then "Bold", across the gaps
     between the groups. Home: "Copy"; ArrowLeft: "Insert Tag",
     wrapping; ArrowRight: "Copy", wrapping back; End: "Insert Tag"
     (Rule 3).
   - **A greyed-out button**: press ArrowLeft four times: "Insert/edit
     image", "Fullscreen", "Source code", then "Remove link", greyed out
     with no link at the cursor, the focus on it. Press Enter: nothing
     happens. ArrowLeft: "Insert/edit link" (Rule 3).
   - **Using a button**: press Tab, into the "Content" text, type "Keyed
     words" and select them with Ctrl+A. Press Shift+Tab: the focus is on
     "Insert/edit link", the button last reached with the keys. Home, then
     ArrowRight three times ("Bold"), and Enter: "Keyed words" turn bold
     and the focus stays on "Bold"; ArrowRight ("Italic") and Space: the
     words are bold and italic, the focus on "Italic" (Rules 2, 4).
   - **"Insert Tag" by keyboard**: click at the end of "Keyed words",
     press Shift+Tab ("Italic"), then End ("Insert Tag") and Enter: the
     menu of tags opens, its first entry highlighted, the focus left on
     "Insert Tag". Press ArrowDown: the focus moves into the menu, onto
     the first entry, still highlighted. Press ArrowDown through every
     other entry: after the last, the highlight comes back to the first.
     With "Principal Contact Name ("Site Admin")" highlighted,
     press Space: the tag goes into the text as a grey label reading
     "PRINCIPAL CONTACT NAME ("SITE ADMIN")", and the focus is back in the
     text (Rules 20, 20a, 20b).
   - **What a screen reader hears**: a screen reader announces the bar
     as one toolbar holding groups of buttons, and the "Content" text
     and its bar as "Content" (Rule 7).
   - **The label**: click into "Path", then on the label "Content": the
     focus is in the "Content" text (Rule 7).
   - **Control**: press Shift+Tab, onto "Insert Tag", the button last
     reached with the keys, then Tab: the focus goes into the "Content"
     text, not along the bar (Rules 1, 5).

   A press and a preprint server do not run this scenario: their older
   windows keep the component's own keys [A1](#a1). Scenario 5 drives
   their older bar by mouse.

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - "allowed_title_html" changed in the installation's configuration
    file, a kind taken off the list or added to it (Settings bullet 2;
    Rule 15)
- **Nothing new to test**:
  - an Author, an Editor or a Reviewer writing in a box of their own
    screens (Actors row 1): the same bar, stops and keys as the Journal
    Manager's in scenarios 1 and 2
  - Escape on a bar on a Settings page (Rule 5): the focus back in the
    text, as scenario 1 reads on "Title & Abstract", with no window or
    panel around the form to stay open
- **Register carries it**:
  - A1 (a press's and a preprint server's older windows on the compiled
    scripts: the bar no Tab stop, the arrows, Home and End not along it,
    the bar heard as a group of toolbars, right to left, Escape on it
    asking the window's close question; Rules 1, 5, 7, 22; Settings
    bullet 3)
  - A2 (a "Formatting" popup clicked open from another field, left open
    by a click elsewhere, and two open at once; Rule 13)
  - A3 (a link address holding a placeholder cut down to the
    placeholder; Rule 17)
  - A4 ("Insert Tag" and "No tags are available." in English in a
    French or Arabic interface; Rule 20)
  - A5 (a newer form's box writing in the interface's direction, not its
    language's; Rule 23)
  - A6 (one click on a journal's "More" on a page opened afresh; Rule 9)
  - A7 (a title formatted while typing, then saved; Rule 15)
  - A8 (a placeholder typed into a decision's letter; Rule 19a)
  - A9 (an older box opened again after an Arabic box, writing right to
    left; Rule 23)
  - A10 (the focus out of the "Abstract"'s text when the window
    narrows, and the Shift+Tab after it staying on the workflow panel;
    Rule 2a)
- **No seed**:
  - "enable_minified" Off, the older windows run from the separate
    script files (Settings bullet 3)
- **Owned by another feature**:
  - a box with no tags, its one entry "No tags are available." (Rule 20;
    *Custom pages & blocks*, scenario 4)
  - the "TinyMCE Plugin" row's box that cannot be unticked (Settings
    bullet 4; *Plugins management*, scenario 1)
  - "Insert Content" and "Attach Files" on an email's box (Actors row 3;
    Rule 19b; *Editorial decision recording*, scenario 2; *Emails
    management*, scenario 3)
  - a picture put in a box with "Insert/edit image" (Actors row 4; Side
    effects; *Custom pages & blocks*, scenario 5)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-14), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A4](#a4) | "Insert Tag" and "No tags are available." stay in English in every interface language | 🐞 | minor | — |
| [A7](#a7) | A title formatted while typing cannot be saved: "No new line allowed." | 🐞 | user-visible | — |
| [A8](#a8) | A placeholder typed into a decision's letter turns into its value and sends the cursor to the start | 🐞 | user-visible | — |
| [A9](#a9) | An older window's box writes in the direction meant for the box opened before it | 🐞 | minor | — |
| [A10](#a10) | Narrowing the window takes the focus out of the "Abstract"'s text | 🐞 | minor | — |
| [A1](#a1) | On a press and a preprint server the older windows' bars are not a Tab stop | ❓ | minor | — |
| [A2](#a2) | A "Formatting" popup clicked open from another field stays open, two at once | ❓ | minor | — |
| [A3](#a3) | A link address that holds a placeholder is cut down to the placeholder | ❓ | minor | — |
| [A5](#a5) | A newer form's box writes in the interface's direction, not its language's | ❓ | minor | — |
| [A6](#a6) | On a journal's narrow "Abstract" bar, the first click on "More" opens nothing | ❓ | minor | — |

### All apps

<a id="a1"></a>
**A1 — On a press and a preprint server the older windows' bars are not a Tab stop** · ❓ · minor.
On a press or a preprint server whose installation runs the compiled
scripts (Settings bullet 3), as the test installs do, Tab from "Path" in
a "Custom Page" item goes straight into the "Content" text: no button of
its bar is a Tab stop, and the arrows, Home and End do not move along
it. The bar is reached with Alt+F10 alone, where the arrows move only
within a group ("Copy" and "Paste" in the first) and Tab moves from
group to group. A screen reader hears each group of buttons as a
toolbar of its own. In a right-to-left interface the bar runs right to
left, but Home and End stay on "Copy". Escape on one of the bar's
buttons, with words in the box, returns the focus to the text but also
has the browser ask "The data on this form has changed. Do you wish to
continue without saving?", the question closing the window asks;
"Cancel" leaves the window open with the words. A journal's older
windows, and every newer form, follow Rules 1–7 and 22.
Question: should the older windows' bars follow Rules 1–7 on every
application? Lean: yes; the change that made the bars one stop meant
all three, and only the press's and the preprint server's compiled
scripts lack it.
Basis: probe; test run, 2026-12-14. <sup>f-a1</sup>

<a id="a2"></a>
**A2 — A "Formatting" popup clicked open from another field stays open, two at once** · ❓ · minor.
On "Title & Abstract", with the focus in "Prefix", a click on the
Title's "Formatting" opens its popup, and a click on "Prefix" or on the
page's heading leaves it open; a click on the Subtitle's "Formatting"
then leaves both popups open, one above each box. Only a click into
another rich-text box, such as the "Abstract", closes them. A popup
opened with the keys closes on any click elsewhere (Rule 13).
Question: should a click outside a popup always close it, and opening
one popup close another? Lean: yes; that is what a popup opened with
the keys does, and a popup left open covers the form.
Basis: probe, 2026-12-14. <sup>f-a2</sup>

<a id="a3"></a>
**A3 — A link address that holds a placeholder is cut down to the placeholder** · ❓ · minor.
In a newer form's box (an email template's body, the "Abstract" on
"Title & Abstract"), a link whose "URL" holds a placeholder after other
text is saved with the placeholder alone as its address:
"https://doi.org/{$submissionDoi}" becomes "{$submissionDoi}", and
"https://example.org/sub/{$submissionId}" becomes "{$submissionId}". A
decision's email page then shows the link pointing at the
placeholder's value alone (the submission's number, say), and the
email the author gets links there too; a placeholder the email does
not fill reaches the author as the address "{$submissionDoi}". A
"URL" that is the placeholder alone is kept, and the older windows
keep every address whole.
Question: should an address that holds a placeholder be kept whole?
Lean: yes; the cut serves an address the browser filled in in front of
a bare placeholder, and drops what a writer typed on purpose.
Basis: probe, 2026-12-14. <sup>f-a3</sup>

<a id="a4"></a>
**A4 — "Insert Tag" and "No tags are available." stay in English in every interface language** · 🐞 · minor.
With the interface in French, an older window's "Insert Tag" button
still has the tooltip "Insert Tag", and a box with no tags still lists
"No tags are available.", while every other button of the bar reads in
French (Rule 21); in Arabic the button reads "Insert Tag" too. The
application carries translatable texts for both ("Select Tag", "No tags
are available for this field."), which the button does not use.
Basis: probe, 2026-12-14. <sup>f-a4</sup>

<a id="a5"></a>
**A5 — A newer form's box writes in the interface's direction, not its language's** · ❓ · minor.
On a journal whose forms take English and Arabic, with the interface in
English, the Arabic box of a newer form's field (the "Abstract" in
Arabic, say) writes from left to right, its text starting at the left;
with the interface in Arabic, the English box writes from right to
left.
Question: should a box write in its own language's direction? Lean:
yes; the box holds that language's text whatever the interface.
Basis: probe, 2026-12-14. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — On a journal's narrow "Abstract" bar, the first click on "More" opens nothing** · ❓ · minor.
On a submission's "Title & Abstract" with the window 560 pixels wide,
on a page opened afresh, the first click on the "Abstract" bar's
"More" only puts the focus on it; the popup opens on the second click,
and the third closes it. Once the keys have been on the bar, one click
opens it. A press's "More" opens on the first click.
Question: should one click always open the popup? Lean: yes; Enter and
Space open it at once, and a mouse user who sees nothing happen clicks
again.
Basis: probe, 2026-12-14. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — A title formatted while typing cannot be saved: "No new line allowed."** · 🐞 · user-visible.
On "Title & Abstract", words typed into the Title after switching a
format on with nothing selected (Ctrl+B, Ctrl+I or Ctrl+U, or the
popup's "Bold" with the cursor in the box) show formatted, but "Save"
is then refused. "No new line allowed." shows under the Title, which
holds no new line, and the form reports "The form was not saved
because 1 error(s) were encountered. Please correct these errors and
try again."; the stored title stays as it was. Formatting applied to
selected words saves. The editor did the same before the change that
made each toolbar one Tab stop.
Basis: probe, 2026-12-14. <sup>f-a7</sup>

<a id="a8"></a>
**A8 — A placeholder typed into a decision's letter turns into its value and sends the cursor to the start** · 🐞 · user-visible.
On a decision's email page ("Notify Authors" of "Decline Submission",
say), typing "{$contextName}" into the letter turns it into the
journal's name as the "}" is typed, and the cursor jumps to the start
of the letter: what is typed next lands before "Dear …", not after the
name where the writer was typing.
Basis: probe, 2026-12-14. <sup>f-a8</sup>

<a id="a9"></a>
**A9 — An older window's box writes in the direction meant for the box opened before it** · 🐞 · minor.
On a journal whose forms take English and Arabic, with the interface in
English, a "Custom Page" item's Arabic "Content" box writes from left
to right when the window first opens. Once a window with an Arabic box
has opened, every older box opened again on that page writes from
right to left, the English one included, until the page is reloaded.
The older windows are meant to write each box in its own language's
direction; the direction lands on the next box opened instead.
Basis: probe, 2026-12-14. <sup>f-a9</sup>

<a id="a10"></a>
**A10 — Narrowing the window takes the focus out of the "Abstract"'s text** · 🐞 · minor.
On a submission's "Title & Abstract", on a journal or a press, with the
cursor in the "Abstract"'s text, narrowing the browser window so that
the bar's button last reached with the keys moves into "More" (Rule 8)
takes the focus out of the text: the workflow panel as a whole has it,
no field or button in it. The writer expects the cursor to stay where
it was. A Shift+Tab pressed next stays on the panel instead of reaching
the bar's stop; after a click back into the text it reaches the stop as
Rule 2a says. On a journal "Bold" stays on the narrow bar, so the focus
stays in the text when "Bold" was the button last reached; on a press
every button moves into "More", so any button reached with the keys
does it. A page opened afresh, no button reached, keeps the focus in
the text. The editor did the same before the change that made each
toolbar one Tab stop.
Basis: test run, 2026-12-14. <sup>f-a10</sup>


---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

The spec describes the editor at the heads of the pull requests that
make each toolbar one Tab stop (pkp/pkp-lib#9355), as of their third
round: pkp/ui-library#991 at `ccfbc0cfd6`, pkp/pkp-lib#13374 at
`1d60879757` and pkp/ojs#5852 at `4d42c4f9e6` (the submodule bumps and
a rebuilt `js/pkp.min.js`); OMP `a97675df4` and OPS `ee7b1ef39e` at
their tips with the two shared heads (they have no PR of their own).
It is the PR head, before its merge, and the spec lives on the
companion branch `i9355` until the PRs merge. "Seen in the PR review"
below means the review's drives of 2026-12-14 (kept scripts
`shared/playwright/checks/sync/pkp-lib-9355/toolbar-keys.js`,
`drawer-rtl.js`, `escape.js`, `legacy-click.js`) on a scratch
journal's "Title & Abstract" page (manager) and its Settings › Website
› "Setup" › "Navigation", "Add item", "Custom Page", the window
1280 × 900 unless a note says otherwise: round 2 at ui-library
`6bfdf3b5a7`, pkp-lib `c77266acd9` and OJS `b8635e897a`, and round 3
at the heads above, where `toolbar-keys.js` and `drawer-rtl.js` read
as at round 2. "Live-probed 2026-12-14" means the spec's own check at
the round-2 heads, every read twice on all three apps unless a note
says otherwise, on scratch journals with throwaway accounts and the
test installs' `enable_minified = On` (kept scripts
`shared/playwright/checks/U77/K1/k1.js`, `K2/k2.js`, `K3/k3.js`).
Round 3 changed only what Escape on a toolbar button does (both
builds) and what a click on an older bar's button does (pkp-lib); the
review drove both again at round 3 (note d).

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
2026-12-14. Live-probed 2026-12-14 (Purpose): every box sampled had a
bar, the newer ones ("Title & Abstract", Settings › Journal
"Masthead", "Edit Template", "Notify Authors" of "Decline Submission",
the submission wizard's title) starting with "Bold", the older ones
(the "Custom Page" item, a custom block, an issue's description on a
journal) running from "Copy", "Paste" to "Insert Tag"; the component
read 7.9.3 on all three apps.

<a id="fn-b"></a>
**b — no gate of its own.** Neither build checks a role: the forms
render `FieldRichText` / `FieldRichTextarea` (lib/pkp
`classes/components/forms/FieldRichText.php`, `FieldRichTextarea.php`)
and the older templates their textareas, behind each screen's own
access check; `TinyMCEPlugin` registers on `TemplateManager::display`
for the `backend` context. A picture goes to
`{journal}/api/v1/_uploadPublicFile` through `images_upload_handler`
(both builds), the moment it is put in the box. Code read 2026-12-14.
Live-probed 2026-12-14 (Actors; Side effects): "Title & Abstract" had
the same three bars, stops and Tab walk for the Journal Manager, an
assigned Section Editor and the Author; typing in the "Abstract" sent
no request in 2.5 seconds, no email reached the manager or the author
and no notification was written; "Insert/edit image" › "Upload" in the
"Custom Page" item sent the picture 70–135 ms after it was picked,
before any "Save".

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
Live-probed 2026-12-14 (Fields): the tooltips on hover "Bold
(Ctrl+B)" and "Insert/edit link (Ctrl+K)" on the newer and the older
bars, the accessible names "Bold" and "Insert/edit link", and
"Formatting" and "Insert Tag" with the name alone; "Edit Template"'s
body "Bold", "Italic", "Superscript", "Subscript" | "Insert/edit link"
| "Blockquote", "Bullet list", "Numbered list" | "Insert Content", and
"Notify Authors" of "Decline Submission" "Bold", "Italic",
"Superscript", "Subscript" | "Insert/edit link" | "Attach Files" |
"Insert Content", on all three apps; the one-line, short and full
older rows and a chapter's "Abstract" on a press as the table says.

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
rest `-1` (the component greys a button such as "Remove link" with
`aria-disabled` and the class `tox-tbtn--disabled`, not the `disabled`
attribute, so it stays among the items, Rule 3); `lastUsed` follows
`focusin` on the bar; a
`MutationObserver` (child list, subtree, the `disabled` attribute)
re-sets the stop when the component moves groups or disables a button
(Rule 2a). A capture `keydown` on the editor's container: Tab stops the
component's own handler and lets the browser move on; ArrowRight and
ArrowLeft (swapped when the bar's computed `direction` is `rtl`, Rule
22), Home and End move with wrapping; since round 3, Escape focuses
the editor and stops the key there, so a window or panel around the
form never receives it (Rule 5). `execCommand` is wrapped to add
`skip_focus` while a button has the focus and the last input was a
key: in ui-library through `keydown` and `pointerdown` listeners on the
document, in pkp-lib since round 3 through the bar's `keydown` and a
`pointerdown` listener on the editor's container (Rule 4). Alt+F10 is
the component's own. Until round 3 the component's own Escape focused
the editor and left the key to the page, so the workflow panel closed
(and, live-probed 2026-12-14, the "Edit Template" window, its focus on
the list's "Edit" button); before pkp/pkp-lib#9355 (ui-library
`964319d1ba`, the review's run of the base) Alt+F10 and Escape closed
the panel the same way. Until round 3 pkp-lib's wrapper also added
`skip_focus` whenever a button had the focus, so on a journal a click
on "Bold" while "Copy" had the focus left the focus on "Copy" and the
typing went nowhere. "Edit Template" was not driven again at round 3;
its box runs the same listener. Seen in the PR review, all three apps:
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
`lastUsed` follows any `focusin` on the bar, so a key that reaches
the narrowed bar replaces the remembered button (Rule 2a): live-probed
2026-12-14 (`k1.js`), a journal and a press, Shift+Tab onto the
narrowed bar ("Bold" on a journal, "More" on a press), Tab out and
widened: the stop "Bold"; with no key between, "Bullet list". Test
run 2026-12-14, a journal: the same, the widened bar's Shift+Tab
landing on "Bold" where "Insert/edit link" had been reached before
the narrowing.
The screen reader roles were read from the page, not heard. Seen in
the PR review, round 3, all three apps: Escape on the "Abstract"'s
"Bold" (after Shift+Tab, after Enter on it, after Alt+F10) put the
focus in the text with the workflow panel open; in the "Custom Page"
item, "Legacy plain" typed, Shift+Tab ("Copy" on a journal), a click
on "Bold" and " clicked" typed: the focus in the text and " clicked"
bold (on a press and a preprint server, whose older bars keep the
component's keys, the click did the same at both rounds). Live-probed
2026-12-14 (Rules 1–7; Actors row 1): the Tab walk of Rule 1 and back
for the Journal Manager, an assigned Section Editor and the Author;
the remembered stop after Tab out, after Tab to "Save" and back, and
unmoved by a click on another button; Rule 2a on a journal and a press
(a preprint server's "Abstract" shows no "More", note f); a greyed
"Remove link" a stop for ArrowRight and ArrowLeft on a journal's
"Custom Page" bar (td1); Escape on "Bold" on Settings › Journal
"Masthead" put the focus in the text; Alt+F10 on "Bold" even with
"Italic" the remembered stop, on "Formatting" in the Title and on
"Copy" in the older window; the "Abstract" read as a `toolbar` of
three `group`s and seven buttons, a journal's "Custom Page" bar as a
toolbar of eight groups (a press's and a preprint server's: f-a1).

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
move on (Rule 12); `closeToolbar()` on the editor's `blur`, which an
editor whose popup was clicked open while another field had the focus
never gets (Rule 13, A2). Seen in the
PR review, all three apps: Tab to the Title's "Formatting", Enter, the
popup "Bold, Italic, Underline, Superscript, Subscript" with the focus
on "Bold"; ArrowRight "Italic", "Underline"; Enter there underlined the
selected title, the focus and the popup stayed; Tab closed it into the
Subtitle's text, Shift+Tab into the Title's text, Escape onto
"Formatting"; a click on "Formatting" with the focus in "Prefix" opened
it with the focus on "Bold"; a click in the Abstract closed it; the
three boxes' bars showed without the focus. Live-probed 2026-12-14
(Rules 10–15): "Formatting" at the box's right end without the focus;
the popup's top edge 38 px above the box's top edge, the Title's and
the Subtitle's alike; ArrowRight and ArrowLeft wrapped through the
five; Home and End left the focus where it was; a popup opened with
the keys, or clicked open from the Title's own text, closed on a click
on "Prefix" or the heading, one clicked open from "Prefix" or the
"Abstract" only on a click into another rich-text box; " one", Enter,
"two", Shift+Enter, "three" saved as "… onetwothree"; Ctrl+B, Ctrl+I
and Ctrl+U made `<b>`, `<i>`, `<u>`; Ctrl+K opened no link window; an
Alt+Shift+1 heading saved as plain text; the five kinds pasted as HTML
kept, `<s>`, `<em>`, `<strong>`, `<a>` and a styled `<span>` dropped
with their words kept (td5, td6 for the copies from the "Abstract").

<a id="fn-f"></a>
**f — "More".** No option of the applications sets `toolbar_mode`, so
the component's default, "floating", applies: the overflow button
(tooltip and name "Reveal or hide additional toolbar items") opens the
hidden groups in a popup in `.tox-tinymce-aux`. Round 1 of the PR
closed the popup on every Tab; round 2 dropped that, so the
component's own Tab between the popup's groups runs. Which buttons
stay on a narrow bar depends on the box's width on each app's page.
Seen in the PR review (rounds 2 and 3) and live-probed 2026-12-14 at
560 and 300 px wide: a journal's "Abstract" bar kept "Bold", "Italic",
"Superscript", "Subscript" and "More", and Enter on "More" opened
"Insert/edit link | Bullet list, Numbered list" with the focus on
"Insert/edit link", the arrows keeping it there (a group of one), Tab
going to "Bullet list" with the popup open and Tab again back to
"Insert/edit link", Enter or Space on it opening the link window; a
press's kept "More" alone, its popup holding all seven buttons in
three groups with the focus on "Bold", the arrows going to "Italic"
and "Superscript", Tab to "Insert/edit link", "Bullet list" and back
to "Bold"; a preprint server's "Abstract" stayed 364 px wide with all
seven buttons and no "More", the page scrolling sideways. The "Custom
Page" item's bar showed "More" at 800 px and narrower, and not at
900 px or wider, on all three apps; its tooltip on hover read "Reveal
or hide additional toolbar items". Enter on "Bullet list" in the popup
made the list and kept the focus and the popup (a journal).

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
absolute (Rule 17, A3). `FieldRichText.vue` deletes
`url_converter_callback`, a key the init does not have, so the one-line
boxes keep the callback (they have no link button). Older windows:
`convert_urls: false` (with the upload URL also `relative_urls: false`,
`remove_script_host: false`). Seen in the PR review, all three apps:
Enter on "Insert/edit link" opened the window with the focus in "URL";
Enter there inserted the link and returned the focus to the text.
Live-probed 2026-12-14 (Fields; Rules 16–17): the window's fields in
both builds, "Open link in..." on "Current window", none required;
opened by the mouse or by Enter the focus in "URL", "Save" and Enter in
"URL" alike inserting the link (td7, td8, td9).

<a id="fn-h"></a>
**h — lists.** The component's `lists` plugin, loaded where a form
passes it (the "Abstract": ["link", "lists"]) and in every older box
(`plugins` "fullscreen, link, lists, code, image, -pkpTags"). No list
option is set by the applications, so the component's defaults apply,
`lists_indent_on_tab` among them, which makes Tab in an item nest it
(Rule 18). Code read 2026-12-14; live-probed 2026-12-14: td10.

<a id="fn-i"></a>
**i — placeholders in the newer forms.** `FieldRichTextarea.vue`
`compiledInit`: `noneditable_regexp: /\{\$[\w]+\}/g` and
`noneditable_class: 'mceNonEditable pkpTag'`; the component wraps each
match in a non-editable element when content is loaded or inserted,
never as text is typed (Rule 19a), and writes the text back as it was
on save. `content_css` is the plugin's
`styles/content.css` (with `lib/pkp/styles/mailables/style.css`), whose
`span.pkpTag` is 10 px, bold, upper case, grey (#777).
`FieldPreparedContent.vue::insert()` calls the editor's
`insertContent()` with the chosen item's value: on "Edit Template" the
placeholder itself, on a decision's email page the value the letter
will carry (Rule 19b). [Emails management](U56-emails-management.md)'s note
o saw "{$RECIPIENTNAME}" as a grey tag in an "Edit Template" body
(2026-09-26). Code read 2026-12-14. Live-probed 2026-12-14: td11; the
label in "Edit Template" 10 px, bold, upper case, grey
(rgb 119, 119, 119), reading "{$CONTEXTNAME}".

<a id="fn-j"></a>
**j — "Insert Tag".** `plugins/generic/tinymce/plugins/pkpTags/plugin.js`:
`addMenuButton('pkpTags', { icon: 'non-breaking', tooltip: 'Insert Tag', … })`,
its items from `TinyMCEHelper.js::getVariableMap()` (the textarea's
`data-variables`); with none, one item 'No tags are available.' with
`disabled: true` and an `onAction` that does nothing, but the
component's menu items (7.9.3) read `enabled`, not `disabled`, so the
entry shows and acts as an ordinary one (Rule 20); a chosen item
inserts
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
pour ce champ."), which nothing reads (A4). The labels' texts are
[Custom pages & blocks](U09-custom-pages-and-blocks.md)'s (its note j).
Seen in the PR review on the "Custom Page" item: End reached "Insert
Tag"; Enter on it left the focus on the button. Code read 2026-12-14.
Live-probed 2026-12-14: td12.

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
editor, whatever the field's language (A5); `FieldText.vue` does the
same for plain boxes. Older windows: `textarea.tpl` prints `dir="rtl"`
on a rich box whose language runs right to left
(`locale_direction`), and `triggerTinyMCESetup()` copies it into the
shared settings object's `directionality` during that box's own setup,
after its editor took its settings, so it reaches only the editors set
up after it on the page and stays for all of them (A9, td15); the
component's
Arabic, Persian and Hebrew files carry `_dir: rtl`. The arrows: note d.
Seen in the PR review on all three apps with the editors' direction set
as a right-to-left page sets it (no right-to-left language was
installed): the "Abstract" bar read, left to right, "Numbered list" …
"Italic", "Bold"; from "Bold", ArrowRight went to "Numbered list",
"Bullet list", "Insert/edit link", and ArrowLeft back to "Bullet list",
"Numbered list", "Bold". Live-probed 2026-12-14 (Rules 21–23; Settings
bullet 1): td13, td14, td15; on a journal whose primary language is
French, a browser preferring German opened its Login page in French
and the manager's "Title & Abstract" read "Mise en forme", "Gras" and
the rest; a new journal's bars read English.

<a id="fn-l"></a>
**l — what the editor leaves out.** Newer forms (`compiledInit`) and
older windows (`SiteHandler.js` defaults) alike: `menubar: false`,
`statusbar: false`, `contextmenu: false`, `browser_spellcheck: true`,
`entity_encoding: 'raw'`, `license_key: 'gpl'` (the Vue component also
gets `license-key="gpl"`), `sandbox_iframes: false`. An older box with
a `wordCount` attribute would turn the status line on for the plugin's
`pkpWordcount` counter, but no template passes one and the counter
calls an interface the component no longer has (a dead piece,
`docs/tracking/UNASSIGNED.md`). Code read 2026-12-14. Live-probed
2026-12-14 (Rules 24–26): no menu bar, status line, promotion or
notice on any bar driven (the three of "Title & Abstract" in English,
French and Arabic, "Edit Template", "Notify Authors", the "Custom
Page" item, a custom block, the submission wizard's title); the word
count under the seeded journal's "Abstract" ("Décompte de mots :
3/500") a line of the form outside the editor; a right-click in the
"Abstract" and the "Custom Page" "Content" opened no editor menu and
was not held back, the text marked for the browser's spelling check
(the test browser draws neither its menu nor its underlines); td16.

<a id="fn-m"></a>
**m — an older box's grey language name.** `textarea.tpl` gives each
box of a multilingual field `placeholder` = the language's name, which
the component shows as its own placeholder in the empty text, with the
cursor in it or not, until a character is typed. A single-language box
has no `placeholder`. `triggerTinyMCESetup()` also adds, on the
editor's `init`, a `span.mcePlaceholder` meant to hide on `activate`,
but no read found one on the page. Code read 2026-12-14; live-probed
2026-12-14: td17.

<a id="fn-n"></a>
**n — settings.** `FieldRichText::getConfig()` sends `validElements`
from `Config::getVar('security', 'allowed_title_html', 'b,i,u,sup,sub')`;
`config.TEMPLATE.inc.php` sets `allowed_title_html = "b,i,u,sup,sub"`
and `enable_minified = Off`; the test installs' config
(`shared/playwright/make-test-config.js`) sets `enable_minified` On, so
the editorial pages load `js/pkp.min.js` instead of the separate
`lib/pkp/js/` files. OJS's `js/pkp.min.js` was rebuilt in pkp/ojs#5852
(`c2acd8290a` and, at round 3, `bef56169ea`, "pkp/pkp-lib#9355 Update
pkp.min.js") and holds `applyToolbarKeyboardPattern`; OMP's and OPS's
do not (searched 2026-12-14). `TinyMCEPlugin::getCanDisable()` returns
false and its `settings.xml` enables it on install. Code read
2026-12-14. Live-probed 2026-12-14 (Settings bullets 1–4): bullet 1 as
note k; bullet 2's default end on all three apps (an HTML paste into
the Title kept `<b>`, `<i>`, `<u>`, `<sup>`, `<sub>`, the popup's
"Underline" made `<u>`), its other end emulated by rewriting the
page's own answer to `validElements` "b,i,sup,sub,s" (the pasted `<u>`
dropped and `<s>` kept, the popup still offering five buttons, its
"Underline" leaving no mark); bullet 3's On end, all three test
installs loading `js/pkp.min.js` and none of the separate files;
bullet 4's "TinyMCE Plugin" row ticked and greyed for the Journal
Manager and the Site Administrator, unchanged after a press and a
reload.

<a id="fn-td1"></a>
**td1 — a greyed-out button.** Live-probed 2026-12-14, a journal: in
the "Custom Page" item's "Content" with no link at the cursor,
ArrowRight and ArrowLeft stopped on the greyed "Remove link", and Enter
on it changed nothing and opened nothing. A press's and a preprint
server's older bars keep the component's keys ([A1](#a1)), so the
arrows do not reach it there.

<a id="fn-td2"></a>
**td2 — Escape in an older window.** Live-probed 2026-12-14, all
three apps (the bar reached with Alt+F10 on a press and a preprint
server): "Escape test" typed in the "Custom Page" item's "Content",
Escape on "Copy": the focus in the text, the "Add item" window open
with the words in it, and typing went on there; the same after Enter
on "Bold". Seen in the PR review, round 3: the same on a journal.
On a press and a preprint server that probe's browser-dialog handler
answered every question "Cancel" without recording it; the test run of 2026-12-14
(a press) and the review's `escape.js` at round 3 (a press and a
preprint server) show the Escape on "Copy" asking the window's close
question ([A1](#a1), note f-a1).

<a id="fn-td3"></a>
**td3 — the bar's width.** Live-probed 2026-12-14, all three apps: at
1280 px all seven "Abstract" buttons on the bar and no "More"; at 560
and 300 px as note f says, all seven back at 1280; the "Custom Page"
item's bar with "More" at 800 px and narrower. Zooming the browser was
not driven apart from the window's width.

<a id="fn-td4"></a>
**td4 — leaving "More".** Live-probed 2026-12-14, a journal and a
press (a preprint server's "Abstract" shows no "More"): at 560 px,
End to "More", Enter, then Escape: the popup closed, the focus on
"More", the workflow panel open; Space on "More" opened it too. On a
press one click on "More" opened the popup and a second closed it; on
a journal see [A6](#a6).

<a id="fn-td5"></a>
**td5 — a paste from the "Abstract".** Live-probed 2026-12-14, all
three apps: "strong linked" typed in the "Abstract", "strong" made bold
with "Bold" and "linked" a link to "https://example.org", both words
copied and pasted with Ctrl+V at the end of the Title: plain words
"strong linked" on the page, after "Save" and after a reload. A pasted
heading, list, struck-through word and superscript kept only the
superscript, the other words run together ("Headitemstruck").

<a id="fn-td6"></a>
**td6 — two lines pasted.** Live-probed 2026-12-14, all three apps:
"first line", Enter, "second line" in the "Abstract", copied and pasted
at the end of the Title: "… first line second line" after "Save" and
after a reload.

<a id="fn-td7"></a>
**td7 — a link edited and removed.** Live-probed 2026-12-14, all three
apps: with the cursor on "gamma", a link to "/about" in the
"Abstract", "Insert/edit link" opened the window with "URL" "/about"
and "Text to display" "gamma" (the same in an older box); in the
"Custom Page" item's "Content", "Remove link" with the cursor in a
linked word left it as plain words and the other links in place, in
two runs. The newer "Abstract" bar has no "Remove link".

<a id="fn-td8"></a>
**td8 — addresses.** Live-probed 2026-12-14, all three apps: on
"Title & Abstract" the "Abstract" kept "/about" and
"https://example.org/full" as typed after "Save" and after a reload,
the window on the link reading "URL" "/about"; in the "Custom Page"
item "/about", "https://example.org/about" and
"https://doi.org/{$contactName}" stayed whole after "Save" and "Edit".
The cut placeholder addresses: note f-a3.

<a id="fn-td9"></a>
**td9 — an empty "URL".** Live-probed 2026-12-14, all three apps, a
newer and an older box: "Save" with "URL" empty closed the window with
no message, inserted no link and left the focus in the text.

<a id="fn-td10"></a>
**td10 — lists.** Live-probed 2026-12-14, all three apps, the
"Abstract": "Bullet list" in an empty box, "one", Enter, "two", Enter,
Enter, "after": a two-item list and "after" a plain paragraph under
it, the focus in the text after the button; "p1" and "p2" selected and
"Numbered list": a two-item numbered list; Tab in "two" moved it in
under "one", the focus still in the box; "Bullet list" with the cursor
in "one" turned "one" alone back into a paragraph, and with the whole
list selected every item.

<a id="fn-td11"></a>
**td11 — a placeholder typed and inserted.** Live-probed 2026-12-14,
all three apps: in "Edit Template", "Hello {$contextName} there" typed
by hand stayed plain text in the box, after the cursor left it and
after "Save" on the same page, and Backspace after it removed only the
"}"; opened again, it showed as a label, one ArrowLeft from right
after it put the start of the selection before it, Backspace after it
and Delete before it removed it whole and undo brought it back; the
save carried "Hello
{$contextName} there". "Insert Content" there put a label in at once
and closed its window. The "Abstract" the same: plain when typed, a
label after "Save" and a reload. On "Notify Authors" of "Decline
Submission", "Insert Content" listed values such as the journal's
name and "Site Admin", and put the value in as plain text. The
probe's read of the cursor after one ArrowLeft took the selection's
start only, which cannot tell a cursor before the label from the
label selected. Test run 2026-12-14, a journal's "Abstract", two runs:
a click right after the label left a cursor there, and one ArrowLeft
selected the whole label (the component's own handling of a
non-editable element); Delete then removed it whole. The press's and
the preprint server's suites read the selection's start, before the
label, as the probe did.

<a id="fn-td12"></a>
**td12 — "Insert Tag".** Live-probed 2026-12-14, all three apps: in
the "Custom Page" item the menu listed "Principal Contact Name ("Site
Admin")", "Principal Contact Email ("admin@mail.test")", "Support
Contact Name ("")", "Support Contact Phone ("")" and "Support Contact
Email ("")"; Enter on "Insert Tag" opened it with the focus left on the
button, ArrowDown moved the highlight through the five and from the
last to the first (test run 2026-12-14, a journal, two runs: the first
entry highlighted as the menu opened, and after one ArrowDown the
focus on that entry with the highlight still on it; the component's
own menu, the same in all three apps), and Space put the highlighted
tag in and returned
the focus to the text (on a press and a preprint server the bar was
reached with Alt+F10 and Tab from group to group, [A1](#a1)). Enter on
the highlighted entry did the same in four runs on a journal and every
run on a press and a preprint server, and in two runs on a journal
closed the menu without putting anything in; that point is unsettled.
The chosen tag read "PRINCIPAL CONTACT NAME ("SITE ADMIN")", grey
(rgb 119, 119, 119);
Backspace right after it removed it whole; after "Save" and "Edit" it
showed as the label again and "Source code" showed "{$contactName}".
A custom block's "Content" (and "Email Reviewer" on a journal and a
press) listed one entry, "No tags are available.", dark and not marked
disabled; pressing it closed the menu and put nothing in. In French
the button and that entry read in English ([A4](#a4)).

<a id="fn-td13"></a>
**td13 — French.** Live-probed 2026-12-14, all three apps, a scratch
journal with French under "UI", the interface switched to "Français
(Canada)": the "Abstract" bar "Gras", "Italique", "Exposant",
"Indice", "Insérer/modifier lien", "Liste à puces", "Liste
numérotée"; the Title's "Mise en forme" and its popup "Gras",
"Italique", "Souligné", "Exposant", "Indice"; the link window
"Insérer/modifier lien" with "URL", "Texte à afficher", "Titre",
"Ouvrir le lien dans...", "Annuler", "Enregistrer"; "More" named
"Affichez ou masquez les éléments supplémentaires de la barre
d'outils" on a journal and a press; the older bars in French but for
"Insert Tag".

<a id="fn-td14"></a>
**td14 — right to left.** Live-probed 2026-12-14, all three apps,
Arabic installed on the site and a scratch journal with English and
Arabic under "UI", "Forms" and "Submissions", the interface in Arabic:
the "Abstract" bar right to left, "غامق" (Bold) at the right end and
"قائمة مرقمَّة" (Numbered list) at the left; Shift+Tab from the text
to "غامق"; ArrowLeft three times leftwards ("مائل", "مرتفع", "منخفض")
and ArrowRight three times back; both ends wrapping; Home "غامق", End
"قائمة مرقمَّة"; "نص" typed ending at the box's right edge; the Title's
"التنسيق" ("Formatting") at its right end. A journal's "Custom Page"
bar the same, "نسخ" (Copy) at the right and "Insert Tag" at the left;
a press's and a preprint server's: [A1](#a1).

<a id="fn-td15"></a>
**td15 — writing direction.** Live-probed 2026-12-14, all three
apps, the journal of td14: with the interface in English the Arabic and
the English "Abstract" wrote left to right, and in Arabic both right
to left ([A5](#a5)). The "Custom Page" item's Arabic "Content" box,
marked `dir="rtl"` on its textarea, wrote left to right when the
window first opened in English, and both boxes right to left when the
window was opened again without a reload; in Arabic both right to left
([A9](#a9)).

<a id="fn-td16"></a>
**td16 — characters.** Live-probed 2026-12-14, all three apps: "café –
naïve" typed in the "Custom Page" item's "Content" read
`<p>café – naïve</p>` in "Source code" before and after "Save" and
"Edit", and the save sent the characters themselves; the "Abstract"'s
save carried them too, and the editor showed them after a reload.

<a id="fn-td17"></a>
**td17 — the grey language name.** Live-probed 2026-12-14, all three
apps, a scratch journal with English and French under "Forms", the
interface in English: the "Custom Page" item's empty "Content" boxes
showed "English" and "French" in grey, the cursor in them or not; the
name went with the first character and came back when the box was
emptied. A one-language journal's box showed none.

<a id="fn-o"></a>
**o — what this spec leaves to others.** The split of a box's
concerns between this spec and the features whose forms hold the boxes
is the specs' own division, with no screen behind it.

<a id="fn-p"></a>
**p — "enable_minified" Off.** `PKPTemplateManager` loads, with it
Off, the separate files each app's `registry/minifiedScripts.txt`
lists, `lib/pkp/js/controllers/SiteHandler.js` among them, which
carries `applyToolbarKeyboardPattern()` in all three apps (note d), in
place of the app's `js/pkp.min.js`; the newer forms come from
`js/build.js` at both ends. Read from the code 2026-12-14: no server of the campaign's
installs runs with it Off, so this end was not driven.

<a id="fn-q"></a>
**q — the box's name.** Since round 4 of the PR review of
pkp/pkp-lib#9355 (ui-library `fa41b29343`, pkp-lib `870a625d05`, at the
PR heads before their merge): in ui-library `FieldRichTextarea.vue`
(inherited by `FieldRichText`) `setEditorLabel()`, from the editor's
`init_instance_callback` and again when the label or
`describedByIds` changes, sets `aria-label` on the iframe's `<body>`
(the label, plus `common.required` when `showRequired`; the
multilingual label on a field in several languages, such as "Abstract
in French (Canada)"), `role="presentation"` on the iframe (its `title`
stays "Rich Text Area"), `aria-labelledby` on `.tox-toolbar__primary`
pointing at the label's new id (`compileId('label')`), and
`aria-describedby` with `describedByIds` on the editor's container,
which keeps the component's `role="application"` and has no name. The
label's click calls `editor.focus()`. FieldBase's `describedByIds` adds
the error's id when the field has errors (`errors?.length`; it read an
`error` prop no form passes), so every newer field's description
carries its error. In pkp-lib `SiteHandler.js` `applyEditorLabel()`,
from `triggerTinyMCEInitialized()`, finds the labels whose `for` is the
field's popover container, the first language's textarea or this
textarea, gives each an id when it has none, names the body by their
text (the `aria-hidden` parts left out) and the bar by their ids, and
binds a click on them to `focus()`; it sets no description. Seen with
the review's kept check `checks/sync/pkp-lib-9355/sr-names.js` (runs
`pr9355r4sr`, `pr9355r4fix`), Chromium's accessibility tree read
through CDP on all three apps: the Title's text "Title Required", the
Subtitle's "Subtitle", the Abstract's "Abstract Required" on a journal
and a preprint server and "Abstract" on a press; each bar named the
same; the container's description "1/2 languages completed" on a
scratch context with English and French forms, "This field is required.
0/2 languages completed" after the Title was emptied and saved; a click
on each label put the focus in its text; on a journal's "Custom Page"
window the "Content" text and bar "Content" and a click on its label
into the text. The iframe stays in the tree as a presentational frame
named "Rich Text Area" (the review's question 9). No screen reader was
heard: what a reader speaks on entering the editor, the container's
description included, is the tree's, not a recording.

<a id="fn-f-a1"></a>
**f-a1 — A1 evidence.** Seen in the PR review, rounds 2 and 3, on OMP
`a97675df4` and OPS `ee7b1ef39e` with the shared heads and the test
installs' `enable_minified = On`: in the "Custom Page" item window, Tab
from "Path" went into the "Content" text and on to "Preview"; the bar
kept `role="group"`, its eight groups `role="toolbar"` and every button
`tabindex="-1"`; Shift+Tab from the text went back to "Path". The apps'
`js/pkp.min.js` predates the pkp-lib change (note n). OJS, with the
rebuilt file, followed Rules 1–7 (note d). Live-probed 2026-12-14, a
press and a preprint server: Tab from "Path" to the text, "Preview",
"Save"; Home, End and the arrows did nothing on "Path"; Alt+F10 to
"Copy", ArrowRight to "Paste" and back to "Copy", Tab to "Paragraph"
and "Bold", Home and End not moving; a screen reader's view of the bar
a `group` holding eight `toolbar`s. With the interface in Arabic the
bar ran right to left with "نسخ" (Copy) at the right; Shift+Tab from
the text went to "Path", and from Alt+F10 the arrows only swapped
"نسخ" and "لصق" (Paste) while Home and End stayed on "نسخ". A journal
the control: Tab from "Path" to "Copy", the arrows, Home and End
along the whole bar. Test run 2026-12-14, a press, two runs: in the
"Custom Page" item, "Legacy plain clicked again" in "Content",
Alt+F10 to "Copy" and Escape: the focus in the text, the window open,
and the browser asked "The data on this form has changed. Do you
wish to continue without saving?" at that Escape and at no other
step; answered "Cancel", the window stayed open and " more" typed
went into "Content". Seen in the PR review, round 3 (`escape.js` with
an Alt+F10 leg), all three apps: the same question on a press and a
preprint server, whose compiled scripts lack
`applyToolbarKeyboardPattern`, and none on a journal, whose rebuilt
file stops the key at the editor (note d). What "OK" does was not
read.

<a id="fn-f-a2"></a>
**f-a2 — A2 evidence.** Seen in the PR review, rounds 1 to 3, all
three apps (`toolbar-keys.js` `mouse` leg): the focus in "Prefix", a
click on the Title's "Formatting" then on the Subtitle's left two
popups listed. Live-probed 2026-12-14, all three apps, a page opened
afresh for each case: two popups clicked open from "Prefix" stayed
open, one above each box; a click in the "Abstract" closed both, a
click on "Prefix" or on the panel's heading left both open; one popup
clicked open from "Prefix" or from the "Abstract" closed only on a
click into another rich-text box, while one opened with the keys or
from the Title's own text closed on a click on "Prefix" or the
heading. `FieldRichText.vue::closeToolbar()` runs on the editor's
`blur`, which an editor whose popup was opened by a click without the
focus never gets. The question and the lean are the author's reading,
with no screen behind them.

<a id="fn-f-a3"></a>
**f-a3 — A3 evidence.** `FieldRichTextarea.vue` `compiledInit`'s
`urlconverter_callback` replaces any address that matches
`/\{\$(\w*)\}/` with the match alone; its comment ("removes script_host
from smarty variables") is about the address the browser builds in
front of a bare `{$name}`. The older windows set `convert_urls: false`
and keep any address. Code read 2026-12-14. Live-probed 2026-12-14,
all three apps: in "Edit Template" of the initial-decline email
("Submission Declined (Pre-Review)"; on a preprint server "Submission
Declined"), "https://doi.org/{$submissionDoi}" was saved as
"{$submissionDoi}" and "https://example.org/sub/{$submissionId}" as
"{$submissionId}", read on the same page and after reopening, the link
window on the word reading "URL" "{$submissionDoi}"; "{$submissionId}"
alone, "/about" and "https://example.org/about" were kept. On "Notify
Authors" of "Decline Submission" the letter's links pointed at the
bare value ("31" for the submission's ID), and the email in the mail
catcher carried the same links, "{$submissionDoi}" unfilled as an
address. The "Abstract" cut "https://doi.org/{$submissionDoi}" the
same way after "Save" and a reload; the older windows: td8.

<a id="fn-f-a4"></a>
**f-a4 — A4 evidence.** Note j: `plugin.js` writes 'Insert Tag' and
'No tags are available.' into the menu, and the plugin's locale keys
for the same texts are read by nothing (a grep of the plugin, lib/pkp
and the app finds the keys only in `locale/*/locale.po`). Code read
2026-12-14. Live-probed 2026-12-14, all three apps: with the interface
in French, the "Custom Page" item's and a custom block's bars read
"Copier", "Coller", "Gras", "Italique", "Souligné", "Insérer/modifier
lien", "Enlever le lien", "Code source", "Plein écran",
"Insérer/modifier image" and "Insert Tag", the tag menu's items in
French ("Nom du contact principal ("Site Admin")"), a custom block's
one entry "No tags are available."; with the interface in Arabic the
"Custom Page" bar's last button read "Insert Tag" beside Arabic
tooltips such as "نسخ" and "إدراج/تحرير صورة".

<a id="fn-f-a5"></a>
**f-a5 — A5 evidence.** Note k: the newer forms' `isRTL` reads the
page's direction only; the field's `localeKey` plays no part. Code
read 2026-12-14. Live-probed 2026-12-14, all three apps: td15 (the
Arabic "Abstract" in an English interface its body `dir="ltr"`, "abc"
starting 14 px from the left; the English one in an Arabic interface
"abc" ending 14 px from the right).

<a id="fn-f-a6"></a>
**f-a6 — A6 evidence.** Live-probed 2026-12-14, a journal, four runs:
"Title & Abstract" at 560 × 900, the page opened afresh, the first
click on the "Abstract" bar's "More" focused it with no popup listed,
the second opened the popup and the third closed it; after a Tab into
the bar and out again, the first click opened it. A press's "More"
(its bar's only button) opened on the first click; a preprint server's
"Abstract" shows no "More" (note f). Round 3 left the newer forms'
clicks as they were (note d). The cause was not traced.

<a id="fn-f-a7"></a>
**f-a7 — A7 evidence.** Live-probed 2026-12-14, all three apps, six
runs: Ctrl+B (and Ctrl+I, Ctrl+U, the popup's "Bold") with nothing
selected in the Title, words typed, "Save": the save request answered
400, the page showing "No new line allowed." under the Title and "The
form was not saved because 1 error(s) were encountered. Please correct
these errors and try again.", and the title as sent held the editor's
hidden caret element (`data-mce-type="format-caret"`) after the typed
words; all the words, the first or the last word selected and then
formatted saved (200). A refusal, not a server error. The review drove the same on a journal with the editor
before pkp/pkp-lib#9355 (ui-library `964319d1ba`) and at round 3: 400
for the typed words, 200 for the selected ones.

<a id="fn-f-a8"></a>
**f-a8 — A8 evidence.** Live-probed 2026-12-14, all three apps, two
runs: on "Notify Authors" of "Decline Submission", "{$contextName}"
typed at the end of the letter and then " end": the letter ended "…
typed Scratch context …" and began " endDear Ann Author,", no label
in it. `FieldPreparedContent.vue`'s `renderedValue` renders the box's
value with the email's values (`renderPreparedContent()`) each time it
changes, so the box is handed a new text once the "}" completes a
placeholder; the cursor's jump follows from that, not traced further.
On "Edit Template" the prepared content is the placeholders
themselves, so nothing changes there (td11).

<a id="fn-f-a9"></a>
**f-a9 — A9 evidence.** Live-probed 2026-12-14, all three apps, two
runs: td15. `textarea.tpl` prints `dir="rtl"` on the Arabic box;
`SiteHandler.js::triggerTinyMCESetup()` copies a box's `dir` into the
shared settings object's `directionality` during that box's own setup,
after its editor took its settings, so the direction reaches the next
editor set up on the page and stays for every one after it (note k).

<a id="fn-f-a10"></a>
**f-a10 — A10 evidence.** Test run 2026-12-14, a journal (two runs)
and a press (three runs), "Title & Abstract" at 1280 × 900, then
560 × 900: "Insert/edit link" reached with Shift+Tab and ArrowRight,
Tab back into the "Abstract"'s text (the read passed), the window
narrowed: before any key the focused element was the workflow
panel's `div` (`role="dialog"`), and Shift+Tab left it there (on a
press a probe the same day pressed it twice, the focus staying on the
panel); the bar's one stop, "Bold" on a journal and "More" on
a press (`tabindex="0"`), was in place. Diagnosed the same day with
`shared/playwright/checks/sync/pkp-lib-9355/shrink-shift-tab.js` at
the round-3 heads: on a press with "Insert/edit link", "Bold" or
"Numbered list" the last button reached, on a journal with
"Insert/edit link" or "Numbered list" but not "Bold", the focus left
the text the moment the window narrowed; after a click back into the
text Shift+Tab landed on "More" (a press) or "Bold" (a journal), and
on a press's page opened afresh on "More". On a journal at ui-library
`964319d1ba`, before pkp/pkp-lib#9355 (the button reached with
Alt+F10 and the arrows, then a click back into the text), narrowing
took the focus to the panel the same way: the component redrawing
the overflowing bar, not the PR's code. Zooming the browser in was
not driven.

<a id="fn-s1"></a>
**s1 — the scenarios' install.** Every scenario runs on a scratch
journal from `POST scenarios/context` (`scenarios.md`) with a throwaway
`manager` in `users[]` (password the username twice; accounts:
`docs/process/users.md`), the principal contact "Site Admin"
<admin@mail.test> as a scratch context has it (`seed-facts.md`), and
the test installs' `enable_minified = On` (note n); the seeded journal
holds no submission on a fresh install. Scenarios 1–4 and 6–8 add a
scratch submission (`createSubmission`, `title` "Rich text title",
`subtitle` "Rich text subtitle", `abstract` "Rich text abstract.");
"Title & Abstract" is opened from the dashboard
(`dashboard/editorial?workflowSubmissionId={id}&workflowMenuKey=publication_{publicationId}_titleAbstract`),
the "Custom Page" item window from Settings › Website › "Setup" ›
"Navigation" (`NavigationChromePages.js` `NavigationTab.addItem()`).
The window is the browser's viewport, 1280 × 900 unless a scenario
narrows it (scenario 8: 560 × 900). Recipes: 5 —
`context.supportedLocales` and `context.supportedFormLocales`
`['en', 'fr_CA']`; the item reopened through its row's "Edit". 6 —
`context.supportedLocales: ['en', 'fr_CA']`. 7 — Arabic installed on
the site on screen and taken off in a `finally` (`scenarios.md` "Field
shapes not built yet"), and `context.supportedLocales`,
`supportedFormLocales` and `supportedSubmissionLocales` `['en', 'ar']`.
What a screen reader hears (scenarios 1 and 9) is read from the page's
roles and names (note d); the browser's own menu and spelling marks
(scenario 1) are read as the page leaving the right-click to the
browser and marking the text for its spelling check, which the test
browser draws neither of (note l). Where each scenario runs: 1–7 on
all three apps; 8 on a journal and a press, a preprint server's
"Abstract" keeping its width with all seven buttons and no "More" as
the window narrows (note f); 9 on a journal, a press's and a preprint
server's older bars keeping the component's keys (note f-a1), so
scenario 5 reaches their bar with Alt+F10 and the mouse. Live-probed
2026-12-14: the French and Arabic reads ran on such scratch journals on
all three apps; the seeded press held no submission to open.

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
  `insert()`, `renderedValue`), `src/mixins/preparedContent.js`, `src/components/Composer/Composer.vue` (`bodyInit`),
  `src/managers/DiscussionManager/DiscussionMessages.vue`.
- pkp-lib, newer forms: `classes/components/forms/FieldRichText.php`,
  `FieldRichTextarea.php`, `classes/components/forms/publication/TitleAbstractForm.php`,
  `classes/components/forms/highlight/HighlightForm.php`,
  `classes/components/forms/submission/StartSubmission.php`,
  `classes/template/PKPTemplateManager.php` (`tinyMceContentCSS`,
  `tinyMceOneLineContentCSS`, the `enable_minified` switch).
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
  `enable_minified`), each app's `registry/minifiedScripts.txt`.
