---
name: oai-pmh
status: verified
---

# OAI-PMH {OJS OMP OPS}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

OAI-PMH, the Open Archives Initiative's Protocol for Metadata Harvesting,
is how indexing services, library catalogues and aggregators
(*harvesters*, see [Harvesting](GLOSSARY.md#harvesting)) collect a
journal's metadata without reading its pages. Every journal answers
harvesting requests at its own OAI address, and the site answers for all
its journals at a site-wide one. A harvester asks for the journal's
description, its sets (the journal and each of its sections), the
metadata formats it offers, or its records, one per published article,
each in a format such as Dublin Core. An article that stops being
published stays in the list as a deleted record, so the harvester knows
to drop it. No page of the app links to the address: a journal hands it
to the services it wants to be harvested by. A Journal Manager can
withhold a journal's records with "Enable OAI" {OJS OPS}; on a journal
the "JATS Metadata Format" and "DRIVER" plugins add a JATS format and an
open-access set {OJS}. On a press each record describes one publication
format of a published book [OMP1](#omp1), and Dublin Core is the only
format a press or a preprint server offers. <sup>a</sup>

## Actors & permissions

The OAI address needs no account: a harvester signs in as nobody. A
signed-in browser is answered as signed in, even where a signed-out one
is sent to Login (Rule 18). Its answer is the same as a signed-out
one's, with two exceptions {OJS}:

- In the `jats` format a signed-in Journal Manager, Editor, Section
  Editor, Guest Editor, Copyeditor, Funding Coordinator or Subscription
  Manager is also served the articles a harvester is refused (Rule 21a),
  in the whole list too, and sees the contributors' email addresses in
  every article's record, an open one's included. An External Reviewer,
  an Author (of that article too), a Reader, a reader with a valid
  subscription, and a Site Administrator with no role in the journal get
  the harvester's answer. <sup>q23</sup>
- On a journal that does not publish online, the Dublin Core and RFC1807
  records keep the addresses Rule 11a drops for a signed-in Journal
  Manager, Editor, Section Editor, Copyeditor, Funding Coordinator or
  Subscription Manager, for the article's own Author and for a reader
  with a valid subscription. An External Reviewer, another Author, a
  Reader without a subscription and a Site Administrator with no role in
  the journal get the harvester's record. The Author who follows the
  address reads "This journal does not publish its content online."
  <sup>td18</sup>

"Whoever opens the Settings pages" means the manager-level
roles with "Permit changes to Settings", as
[→ settings access](U07-journal-identity-and-about-pages.md#settings-access)
defines them, and the Site Administrator working in the journal.
<sup>b</sup> <sup>q1</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Send any request to a journal's OAI address** (Rules 1–15) | • anyone, signed out included, while the install's OAI interface is switched on (Settings bullet 14) <sup>t</sup><br>• on a journal that requires visitors to sign in, or that is not enabled publicly, a signed-out request is sent to the Login page instead (Rule 18) <sup>b</sup> |
| **Send any request to the site-wide address** (Rule 16) | • anyone, signed out included <sup>b</sup> |
| **Choose "Enable OAI"** {OJS OPS} (Rule 17) | • whoever opens the Settings pages, on Settings › Distribution › "Access" <sup>o</sup> |
| **Enable or disable "JATS Metadata Format"** {OJS} (Rule 21) **and "DRIVER"** {OJS} (Rule 23) | • whoever opens the Settings pages, on Settings › Website › "Plugins" › "Installed Plugins", under "OAI Metadata Format Plugins" and "Generic Plugins"; *Plugins management* owns the list, its confirmations and its messages<br>• nobody can untick "DC Metadata Format", or {OJS} "MARC Metadata Format", "MARC21 Metadata Format" and "RFC1807 Metadata Format": their boxes show ticked and cannot be pressed <sup>td1</sup> <sup>p</sup> <sup>q2</sup> |
| **Open the "JATS Metadata Format" "Settings" window and save it** {OJS} (Rule 22) | • whoever opens the Settings pages, from "Settings" among the plugin row's actions, offered only while the plugin is enabled <sup>h</sup> <sup>q3</sup> |

## Fields & validation

**The two addresses.** `{journal address}` is the journal's home page
address, such as `https://example.org/index.php/journal`, and
`{site address}` the install's own, such as `https://example.org`. A
request is the address followed by `?verb=` and the request's name, then
its arguments, each `&name=value`: for example
`{journal address}/oai?verb=ListRecords&metadataPrefix=oai_dc`. <sup>c</sup>

| Address | Answers for |
|---------|-------------|
| {journal address}/oai | the journal alone (Rules 3–15) <sup>c</sup> |
| {site address}/index.php/index/oai | every journal of the site (Rule 16) <sup>c</sup> |

On a journal (and on the site) with more than one language, the plain
address first sends the request on to the address with a language in
it, such as `{journal address}/en/oai` (Rule 19a), and "Base URL" and
"Request URL" read that address; `{journal address}/fr_CA/oai` answers
where it was sent. A journal with one language answers at
`{journal address}/oai`, and an address with a language in it is sent on
there. <sup>c</sup> <sup>u</sup>

**The six requests.** The request names and argument names are written
exactly as below, capitals included. <sup>c</sup>

| Request (`verb`) | Required arguments | Optional arguments | Answer |
|------------------|--------------------|--------------------|--------|
| Identify | — | — | the repository's description (the table "Identify" below) <sup>c</sup> |
| ListMetadataFormats | — | `identifier` | the formats offered (Rule 10) <sup>c</sup> |
| ListSets | — | `resumptionToken` | the sets (Rule 7) <sup>c</sup> |
| ListIdentifiers | `metadataPrefix` | `from`, `until`, `set`, `resumptionToken` | the headers of the matching records, up to 500 per answer (Rule 13) <sup>c</sup> |
| ListRecords | `metadataPrefix` | `from`, `until`, `set`, `resumptionToken` | the matching records, header and metadata, up to 100 per answer (Rule 13) <sup>c</sup> |
| GetRecord | `identifier`, `metadataPrefix` | — | one record (Rule 15) <sup>c</sup> |

<a id="browser-view"></a>
**The browser view.** Every answer is XML, which a harvester reads and a
tester sees with the browser's "view source". A browser shows it as a
page titled "OAI 2.0 Request Results", top to bottom: <sup>a</sup>

- the heading "OAI 2.0 Request Results"; the links "Identify",
  "ListRecords", "ListSets", "ListMetadataFormats" and "ListIdentifiers",
  each opening that request on the same address ("ListRecords" and
  "ListIdentifiers" in `oai_dc`); and "You are viewing an HTML version of
  the XML OAI response. To see the underlying XML use your web browsers
  view source option. More information about this XSLT is at the bottom
  of the page."; <sup>a</sup>
- a table with "Datestamp of response" and "Request URL" (the OAI
  address that answered, without the arguments); <sup>a</sup>
- for a refused request, "OAI Error(s)", "The request could not be
  completed due to the following error or errors.", an "Error Code" row
  and the message (the table "Errors" below); otherwise "Request was of
  type {request}." and the answer; <sup>a</sup>
- the same five links again, "About the XSLT" and a paragraph on where
  the page's layout comes from. <sup>a</sup>

The answer's parts, as the page shows them: <sup>a</sup>

| Answer | What the page shows |
|--------|---------------------|
| Identify | a table with "Repository Name", "Base URL", "Protocol Version", "Earliest Datestamp", "Deleted Record Policy", "Granularity" and "Admin Email"; a block "OAI-Identifier" with "Scheme", "Repository Identifier", "Delimiter" and "Sample OAI Identifier"; a block "Unsupported Description Type", "The XSL currently does not support this type of description.", with the software's description as text <sup>a</sup> |
| ListSets | one block "Set" per set, with "setName", "setSpec" and the links "Identifiers" and "Records" (that set's lists in `oai_dc`) <sup>a</sup> |
| ListMetadataFormats | "This is a list of metadata formats available from this archive.", then one block "Metadata Format" per format, with "metadataPrefix" (a link listing the records in that format), "metadataNamespace" and "schema" (a link) ⚠ [A5](#a5) <sup>a</sup> |
| A record (ListRecords, GetRecord) | a heading "OAI Record: {identifier}"; a block "OAI Record Header" with "OAI Identifier" and the links "oai_dc" (the record in Dublin Core) and "formats" (its formats), "Datestamp", and one "setSpec" row per set with the links "Identifiers" and "Records" (that set's lists in `oai_dc`); "This record has been deleted." under a deleted record's header; then the metadata: "Dublin Core Metadata (oai_dc)" with the rows of the table "The Dublin Core record", or "Unknown Metadata Format" and the record's XML as text for any other format <sup>a</sup> |
| A header (ListIdentifiers) | the block "OAI Record Header" alone, as above <sup>a</sup> |
| A list with more to come | "There are more results." and a table with "expirationDate", "completeListSize", "cursor" and "resumptionToken:" followed by the link "Resume" (Rule 13) <sup>a</sup> |

<a id="identify"></a>
**Identify.** What a journal says about itself. <sup>d</sup>

| Part (the page's label) | Content |
|-------------------------|---------|
| Repository Name | the journal's name, in the language of the request (Rule 19) <sup>d</sup> |
| Base URL | the OAI address that answered, with its language on a journal with more than one (Rule 19a) <sup>d</sup> |
| Protocol Version | "2.0" <sup>d</sup> |
| Earliest Datestamp | the datestamp of the oldest record the address lists, deleted records included (Rule 5); with none listed, the moment of the request <sup>d</sup> |
| Deleted Record Policy | "persistent" <sup>d</sup> |
| Granularity | "YYYY-MM-DDThh:mm:ssZ" <sup>d</sup> |
| Admin Email | the email address of the journal's "Principal Contact" (Settings › Journal › "Contact") <sup>d</sup> |
| OAI-Identifier › Scheme · Repository Identifier · Delimiter | "oai" · the install's repository identifier (Settings bullet 14), written `{repository identifier}` below · ":" <sup>d</sup> |
| OAI-Identifier › Sample OAI Identifier | "oai:{repository identifier}:article/1" on a journal, "…:publicationFormat/1" on a press, "…:preprint/1" on a preprint server <sup>d</sup> |
| Unsupported Description Type (the software) | "Open Journal Systems", "Open Monograph Press" or "Open Preprint Systems", the installed version, its author, "Public Knowledge Project", with the address "pkp.contact@gmail.com", and the product's address at pkp.sfu.ca <sup>d</sup> |

The XML also offers `gzip` and `deflate` compression, which the page
does not show. <sup>d</sup>

<a id="header"></a>
**A record's header.** <sup>e</sup> <sup>j</sup>

| Part | Content |
|------|---------|
| OAI Identifier | on a journal "oai:{repository identifier}:article/{ID}", `{ID}` being the submission's ID (the number the Dashboard lists it under); on a press "oai:{repository identifier}:publicationFormat/{format number}" [OMP1](#omp1); on a preprint server "oai:{repository identifier}:preprint/{ID}". An article or preprint has the one identifier whatever its versions (Rule 20); a book's change with its version (Rule 4a) <sup>td7</sup> <sup>e</sup> |
| Datestamp | the record's last change, such as "2026-09-26T10:15:00Z" (Rule 5) <sup>e</sup> |
| setSpec | the set of the article's section, "{journal path}:{section abbreviation}" (Rule 7), or "{journal path}:section-{section ID}", the application's number for the section, for a section whose abbreviation leaves nothing (Rule 7e); on a press the book's series, or the press alone for a book in no series; with "DRIVER" on, a second row "driver" (Rule 23) <sup>e</sup> |

<a id="formats"></a>
**The formats** a journal can offer, as the "Installed Plugins" list
names their plugins (Rule 10): <sup>p</sup>

| `metadataPrefix` | Plugin row ("OAI Metadata Format Plugins") | Apps | On a new journal |
|------------------|--------------------------------------------|------|------------------|
| `oai_dc` | "DC Metadata Format" | OJS OMP OPS | always on <sup>p</sup> |
| `oai_marc` | "MARC Metadata Format" | OJS | always on <sup>p</sup> |
| `marcxml` | "MARC21 Metadata Format" | OJS | always on <sup>p</sup> |
| `rfc1807` | "RFC1807 Metadata Format" | OJS | always on <sup>td1</sup> <sup>p</sup> |
| `jats` | "JATS Metadata Format" | OJS | off (Rule 21) <sup>p</sup> |

<a id="dc"></a>
**The Dublin Core record** (`oai_dc`), row by row under the page's
labels. A value the item has in several languages is written once per
language, each marked with its language. <sup>f</sup>

| Row | Journal | Press | Preprint server |
|-----|---------|-------|-----------------|
| Title | each language's "Prefix" and title, followed by ": " and the subtitle when there is one | the same | the same <sup>f</sup> <sup>q13</sup> |
| Author or Creator | each contributor as "{family name}, {given name}", once per language the name is given in | the same | the same <sup>f</sup> <sup>q13</sup> |
| Subject and Keywords | each keyword, then each subject, by its name | the same | the same <sup>f</sup> <sup>q13</sup> |
| Description | the abstract, its formatting removed; none for an item without an abstract | the same | the same <sup>td8</sup> <sup>f</sup> <sup>q13</sup> |
| Publisher | the journal's "Publisher" (Settings › Journal › "Masthead"), else the journal's name in each of its languages | the press's "Press Publisher Name", else its name | the server's name in each of its languages <sup>f</sup> <sup>q13</sup> |
| Other Contributor | never shown ⚠ [A6](#a6) | never shown | never shown <sup>f</sup> <sup>q13</sup> |
| Date | the version's publication date, "YYYY-MM-DD" | the same | the same <sup>f</sup> <sup>q13</sup> |
| Resource Type | "info:eu-repo/semantics/article"; the section's "Identify items published in this section as a(n)", or "Peer-reviewed Article" for a section never saved in its window ⚠ [A7](#a7); the version's "Type" when set; "info:eu-repo/semantics/publishedVersion" | "Book", in the language of the request, and the version's "Type" when set | "info:eu-repo/semantics/preprint" and "info:eu-repo/semantics/draft" ⚠ [OPS3](#ops3) <sup>f</sup> <sup>q13</sup> |
| Format | each galley's file type, such as "application/pdf"; none for a galley that is a link to another site | the format's "Publication Format" entry with its code, such as "Digital (on physical carrier) (DA)" | each galley's file type <sup>f</sup> <sup>q13</sup> |
| Resource Identifier | the article page's address (not on a journal that does not publish online, Rule 11a); the version's DOI when it has one; a "Publisher ID" is not written | the book page's address; the format's identifiers and DOI | the preprint page's address; the version's DOI <sup>f</sup> <sup>q13</sup> |
| Source | per language, "{journal name}; {issue}; {pages}", the issue as "Vol. 1 No. 2 (2026)", and no third part when the version has no "Pages"; then the online and print ISSN, and the issue's DOI | "{press name}; " per language ⚠ [A8](#a8) | none <sup>td8</sup> <sup>f</sup> <sup>q13</sup> |
| Language | the submission's language code, such as "en", and each galley's, as its locale code, such as "fr_CA" ⚠ [A14](#a14) | the submission's language as three letters, such as "eng" | as on a journal <sup>f</sup> <sup>q13</sup> |
| Relation | each galley's address (not on a journal that does not publish online) and each galley's DOI | each format file's download address, the book's DOI and URN | as on a journal <sup>td7</sup> <sup>f</sup> <sup>q13</sup> |
| Coverage | the version's "Coverage", per language | the same | the same <sup>f</sup> <sup>q13</sup> |
| Rights Management | the copyright line, in English "Copyright (c) {year} {copyright holder}" (Rule 19), then the license's address when the version has one | the format's sales rights alone; no row when it has none ⚠ [OMP13](#omp13) | as on a journal <sup>f</sup> <sup>q13</sup> |

On the page, a "Relation" address of more than 50 characters reads "URL
URL not shown as it is very long.", the first "URL" being the link.
<sup>a</sup>

{OJS} Read at the site-wide address, a journal's Dublin Core record gives
the article's and the galleys' addresses with "index" where the journal's
path belongs (`{site address}/index.php/index/article/view/{ID}`), and
those lead a signed-out visitor to the site's Login page, not to the
article; at the journal's own address they are right. A press's and a
preprint server's are right at both. <sup>td9</sup>

<a id="marc"></a>
**The MARC records** {OJS} (`oai_marc` and `marcxml`) carry the same
fields but for 024, 773 and 786; the page shows either as "Unknown
Metadata Format" with its XML. By MARC field number: <sup>g</sup>

| Field | Content |
|-------|---------|
| 008 | the publication date, meant as "260926 2026", written "%26%09%26 %2026" ⚠ [A15](#a15); then "eng", whatever the article's language <sup>g</sup> <sup>q14</sup> |
| 022 | the online ISSN and the print ISSN, one field each <sup>g</sup> <sup>q14</sup> |
| 024 | the version's DOI (`marcxml` only) <sup>g</sup> <sup>q14</sup> |
| 042 | "dc" <sup>g</sup> <sup>q14</sup> |
| 245 | the title in the journal's primary language, else in the submission's, with its "Prefix", without the subtitle <sup>g</sup> <sup>q14</sup> |
| 100 or 720 | a lone contributor under 100, several each under 720: "{family name}, {given name}", then each affiliation (its ROR identifier, else its name), the contributor's URL and a verified ORCID iD <sup>g</sup> <sup>q14</sup> |
| 653 | each discipline, then each subject, by its name, in the submission's language <sup>g</sup> <sup>q14</sup> |
| 520 | the abstract, as plain text <sup>g</sup> <sup>q14</sup> |
| 260 | the publisher (the journal's "Publisher", else its name); then the issue's publication date with a time, such as "2026-02-20 00:00:00" <sup>td10</sup> <sup>g</sup> <sup>q14</sup> |
| 655 | the section's "Identify items published in this section as a(n)", when filled <sup>g</sup> <sup>q14</sup> |
| 856 | each galley's file type, an empty one for a galley that is a link to another site; the article page's address <sup>g</sup> <sup>q14</sup> |
| 773 | `oai_marc` only: the journal's name followed by ";", then the issue, such as "Vol. 1 No. 1 (2026)" <sup>td10</sup> <sup>g</sup> |
| 786 | `marcxml` only: the journal's name and the issue in one line, such as "Sea Letters; Vol. 1 No. 1 (2026)" <sup>td10</sup> <sup>g</sup> |
| 546 | the submission's language as three letters <sup>g</sup> <sup>q14</sup> |
| 500 | the version's "Coverage" <sup>g</sup> <sup>q14</sup> |
| 540 | the copyright line, in English "Copyright (c) {year} {copyright holder}" (Rule 19) <sup>g</sup> <sup>q14</sup> |

The `marcxml` record declares the MARC21 schema but does not follow it
in every field, and the `oai_marc` record spells its subfields two ways
⚠ [A12](#a12). Neither carries the pages, and neither names the version.
<sup>td10</sup> <sup>g</sup> <sup>q4</sup>

<a id="rfc1807"></a>
**The RFC1807 record** {OJS} (`rfc1807`), which the page shows as "Unknown
Metadata Format" with its XML. Element by element, top to bottom:
<sup>td2</sup> <sup>v</sup>

| Element | Content |
|---------|---------|
| bib-version | "v2" <sup>td2</sup> <sup>v</sup> |
| id | the article page's address, on every journal (Rule 11a) <sup>td2</sup> <sup>td18</sup> <sup>v</sup> |
| entry | the record's datestamp <sup>td2</sup> <sup>v</sup> |
| organization, first | the journal's "Publisher", else its name in its primary language <sup>td2</sup> <sup>v</sup> |
| organization, second | the issue, then "; " and the "Pages" when the version has them, such as "Vol. 1 No. 1 (2026); 15-20" <sup>td2</sup> <sup>v</sup> |
| title | the title in the submission's language, with its "Prefix", without the subtitle <sup>td2</sup> <sup>v</sup> |
| type | the section's "Identify items published in this section as a(n)", in the language of the request, when filled <sup>td2</sup> <sup>v</sup> |
| author | one per contributor, "{family name}, {given name}" <sup>td2</sup> <sup>v</sup> |
| date | the version's publication date, "YYYY-MM-DD" <sup>td2</sup> <sup>v</sup> |
| copyright | the journal's "License Terms" (Settings › Distribution › "License"), in the language of the request, its formatting removed; empty when there are none <sup>td2</sup> <sup>v</sup> |
| other_access | "url:" and the article page's address (not on a journal that does not publish online, Rule 11a) <sup>td2</sup> <sup>td18</sup> <sup>v</sup> |
| keyword | one per keyword, then one per subject, in the submission's language; one empty element when there are none <sup>td2</sup> <sup>v</sup> |
| period | the version's "Coverage", when filled <sup>td2</sup> <sup>v</sup> |
| language | the submission's language code, such as "en" or "fr_CA" [A14](#a14) <sup>td2</sup> <sup>v</sup> |
| abstract | the abstract, its formatting removed; empty when there is none <sup>td2</sup> <sup>v</sup> |

**The JATS record** {OJS} (`jats`): the article as a JATS document. An
article with an XML galley of a main component (Rule 22) whose file is a
JATS document is handed out as that file, its front matter brought up to
date from the journal; one with no such galley but such a file in
"Production Ready Files", on the workflow's Production stage, as that
file, in the same way; any other as the document the "JATS Template
Plugin" generates for the version ([JATS & Body
Text](U48-jats-and-body-text.md#generated)). In every case the record
carries: <sup>td11</sup> <sup>td12</sup> <sup>h</sup> <sup>q5</sup>

- the submission's language, the title, the keywords, the abstract and
  the section;
- the version's publication date, and the issue's volume and number
  (Rule 22a for a file that has its own);
- the article page's address and each galley's download address;
- the copyright and license;
- a collection year: the issue's year, when the issue shows one. For an
  issue that shows none it should be the year the issue was published;
  instead that year has a "%" in front, "%2025" for 2025; <sup>td11</sup>
- as the article type, the section's "Identify items published in this
  section as a(n)" in small letters ("case study"). With that box empty
  the generated document has no article type and an uploaded file keeps
  its own. <sup>td12</sup>

For a harvester, the email addresses the journal holds for the
contributors are left out.

**"Enable OAI"** {OJS OPS}, on Settings › Distribution › "Access" (after
"Publishing Mode", and "Delayed Open Access" when it shows, on a
journal, after "Posting
Mode" on a preprint server; *Subscriptions & open access control* owns
those fields). <sup>o</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Enable OAI", under it "Provide metadata to third-party indexing services through the Open Archives Initiative." (the last three words a link to openarchives.org) | one is always chosen | Two round buttons, "Enable" and "Disable"; a new journal arrives with "Enable". The tab's "Save" stores it with the tab's other fields and shows "Saved". Rule 17 <sup>q6</sup> |

**The "JATS Metadata Format" "Settings" window** {OJS} (Settings ›
Website › "Plugins" › "Installed Plugins" › "OAI Metadata Format
Plugins": the arrow beside "JATS Metadata Format" opens the row's
actions, "Settings" among them). The window is titled "JATS Metadata
Format" and opens with "This plugin provides metadata to external
services in the JATS XML format via the OAI-PMH interface. When used in
conjunction with the JATS Template plugin, it can function even if JATS
XML documents have not been uploaded into OJS.", under which a heading
"Settings" carries one box; it closes with "Cancel" and "OK", above
"Required fields are marked with an asterisk: *" although nothing carries
one. "OK" saves and closes it with "Your changes have been saved.";
"Cancel" closes it at once and saves nothing. The window's "Close", at
its top, with the box changed asks "The data on this form has changed.
Do you wish to continue without saving?", and the window stays open
when the question is dismissed. <sup>h</sup> <sup>q3</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Ignore uploaded JATS XML documents" | No | A tick box, unticked on a new journal. Rule 22 <sup>h</sup> |

<a id="errors"></a>
**Errors.** A refused request answers with one error code and one
message. <sup>m</sup>

| Error Code | Message | When |
|------------|---------|------|
| badVerb | "Illegal OAI verb" | no request name, one that is not among the six (as written: "identify" is refused), or the name given twice in an address (Rule 2) <sup>td17</sup> <sup>m</sup> |
| badArgument | "Missing {argument} parameter" | a required argument is missing <sup>m</sup> |
| badArgument | "Multiple values are not allowed for the {argument} parameter" | an argument the request takes, given twice in an address (Rule 2) <sup>td17</sup> <sup>m</sup> |
| badArgument | "{argument} is an illegal parameter" | an argument the request does not take, or any argument beside `resumptionToken` (Rule 13) <sup>m</sup> |
| badArgument | "Identifier is not in a valid format" | a GetRecord `identifier` without the app's own start, `oai:{repository identifier}:article/` (`…:publicationFormat/`, `…:preprint/`); what follows that start is not checked ⚠ [A17](#a17) <sup>td6</sup> <sup>m</sup> |
| badArgument | "Illegal from parameter" · "Illegal until parameter" | a date not written "YYYY-MM-DD" or "YYYY-MM-DDThh:mm:ssZ" (Rule 9) <sup>m</sup> |
| badArgument | "until parameter must be greater than or equal to from parameter" · "until and from parameters must be of the same granularity" | Rule 9 <sup>m</sup> |
| idDoesNotExist | "No matching identifier in this repository" | GetRecord, or ListMetadataFormats with `identifier`, for a record this address does not hold (Rule 15) <sup>m</sup> |
| cannotDisseminateFormat | "The requested metadataPrefix is not supported by this repository" | a format this address does not offer (Rule 10) <sup>m</sup> |
| cannotDisseminateFormat | "Cannot disseminate format (unauthenticated access to JATS XML not allowed)" · "Cannot disseminate format (JATS XML not available)" | {OJS} Rule 21 <sup>m</sup> |
| noRecordsMatch | "No matching records in this repository" | nothing matches a ListRecords or ListIdentifiers (Rules 3, 8, 9, 17) <sup>m</sup> |
| badResumptionToken | "The requested resumptionToken is invalid or has expired" | Rule 13 <sup>m</sup> |

## Rules & state

1. **Reached by its address.** The OAI address answers requests; no
   page, menu or email of the app links to it, and the journal's pages
   carry no link to it. Its answers are the XML the Fields section
   describes, shown by a browser as the page of "The browser view".
   <sup>a</sup>
2. **How a request is read.** A request's name and arguments are read
   from the address, or from a form sent by a typed command
   <sup>td17</sup>. A request with a name or argument it does not take
   is refused, as the table "Errors" says; the answer to a refused name
   or a wrong argument does not repeat the request's arguments. In an
   address, a name or argument given twice is refused too, the argument
   by name; in a form the last one counts.
   <sup>td17</sup> <sup>c</sup> <sup>m</sup>
   - 2a. A form sent to the plain address of a journal with more than
     one language, or of such a site, is answered "Illegal OAI verb" ⚠
     [A29](#a29): the request is sent on (Rule 19a) without what the
     form held. Sent to `{journal address}/en/oai`, or to a journal with
     one language, the form is answered. <sup>td17</sup>
3. **What a journal lists.** A journal's address lists one record per
   published article of that journal, which on a journal is always one in
   a published issue. An article still in the workflow, one scheduled in
   an issue that is not yet published, a declined one and another
   journal's articles are not listed. A record describes the article's
   current published version. <sup>td3</sup> <sup>e</sup> <sup>q7</sup>
   - 3a. {OMP} On a press, each record is one publication format of a
     published book, made available to readers; a book with no such
     format has no record [OMP1](#omp1). <sup>e</sup>
   - 3b. {OPS} On a preprint server, each record is one posted preprint.
     <sup>e</sup>
4. **Deleted records.** When an article stops being published, its
   record stays in the lists with the same identifier, its header marked
   deleted ("This record has been deleted." on the page), a datestamp of
   that moment, its set as before, and no metadata. This happens when its
   only published version is unpublished with "Unpublish", and {OJS}
   when its issue is unpublished or deleted. Published again, the record
   is back with the same identifier. <sup>td5</sup> <sup>n</sup>
   <sup>q8</sup>
   - 4a. {OMP} On a press, a format set "Not Available" becomes a
     deleted record, and so does one in a book or a new version that was
     never published, whose identifier no harvester was given ⚠
     [OMP11](#omp11). Unpublishing a book turns each of its available
     formats into a deleted record. Once a new version of a book is
     published, the press lists its formats under new identifiers, and
     the earlier version's become deleted records; unpublishing the new
     version turns that round. <sup>td4</sup> <sup>n</sup>
   - 4b. A journal's own address lists its own deleted records and no
     other journal's, and answers them by GetRecord; the site-wide
     address lists every journal's, and with a journal's `set`, that
     journal's. The site-wide address keeps those of a journal or press
     that was removed, but asked for its set it answers "No matching
     records in this repository" ⚠ [A33](#a33). <sup>td5</sup>
     <sup>n</sup> <sup>q8</sup> <sup>q8a</sup>
   - 4c. {OMP} Four steps on a press leave a format with no record of any
     kind, so that GetRecord answers "No matching identifier in this
     repository" ⚠ [OMP10](#omp10): <sup>td4</sup>
     - a format already "Not Available" loses its deleted record when its
       book is unpublished, or when the press is taken off the public
       site (Rule 16b);
     - the formats of an unpublished book lose theirs when the book is
       published again with a "Date Published" in the future, while it
       reads "Scheduled";
     - the formats of a book's earlier versions lose theirs when the
       press is put back on the public site;
     - a format deleted with "Delete" on its row, which is offered while
       the book is published, leaves none.
5. **Datestamps.** On a journal a record's datestamp is its last change:
   the latest change to the article, its current version or its issue. A
   deleted record's datestamp is the moment it was deleted.
   <sup>td3</sup> <sup>e</sup> <sup>q9</sup>
   - 5a. {OJS} Three changes do not move it ⚠ [A30](#a30): a contributor
     added to the published version, a galley deleted from it, and the
     journal's return to the public site (Rule 16b). <sup>td3</sup>
   - 5b. {OJS} Unpublishing a new version takes it back to the earlier
     version's datestamp, where it should move to that moment: a
     harvester that took the new version is not told that it was
     withdrawn. <sup>td7</sup>
   - 5c. {OMP OPS} On a press and a preprint server it is the
     submission's last change before it was published, usually the moment
     it was submitted ⚠ [A18](#a18). Neither publishing, nor a saved edit
     of the published version, nor a new version, nor a second publishing
     after "Unpublish" ("Unpost"), nor the return to the public site
     moves it, so it can be older than the item's own deleted record.
     <sup>td3</sup> <sup>td7</sup>
6. **Order.** A list gives a journal's records in the order of their
   submission ID, lowest first (on a press, of the format number).
   The site-wide address lists the records journal by journal, then every
   journal's deleted records together at the end. <sup>e</sup>
   <sup>q8</sup> <sup>q9</sup>
7. **Sets.** ListSets names the journal as a set, its `setSpec` the
   journal's path and its `setName` the journal's name, then each of its
   sections: `setSpec` "{journal path}:{abbreviation}" (7a, 7e, 7f),
   `setName` the section's title. <sup>j</sup> <sup>q10</sup>
   - 7a. A section "Abbreviation" keeps only letters, digits and
     `-_.!~*'()` in its `setSpec`: letters of another alphabet are
     written in Latin ones ("ЖУ" becomes "ZU"), accents are dropped, and
     spaces and other signs are removed ("É D" becomes "ED").
     <sup>q10</sup>
   - 7b. {OMP} A press lists its series instead, `setSpec`
     "{press path}:{series path}" and `setName` the series' "Prefix" and
     "Title" joined by a space, so a series with no prefix reads
     " Series One" ⚠ [OMP6](#omp6). A book in no series belongs to the
     press's set only.
   - 7c. A section (on a press, a series) that no longer exists stays
     listed, under its old name, while deleted records remain in it;
     asking for that set answers "No matching records in this
     repository", at the journal's address and the site-wide one ⚠
     [A19](#a19).
   - 7d. Each record's header names one set, its section's (on a press,
     its series', or the press's for a book in no series).
   - 7e. {OJS OPS} A section whose "Abbreviation" 7a leaves with no
     character, such as "+" or "@", or that reads as empty ("0", or none
     saved, as on a section from an older version), is the set
     "{journal path}:section-{section ID}", named by its title:
     `{section ID}` is the number the application gives the section, not
     its place in the Sections list, and no screen but ListSets shows it.
     Its records' headers, its deleted records, `set` (Rule 8) and the
     site-wide address use the same name; asking for the abbreviation as typed,
     such as `{journal path}:0`, answers "No matching records in this
     repository". <sup>j</sup> <sup>q10</sup>
   - 7f. {OJS OPS} On a journal with more than one language, an
     "Abbreviation" "0" gives way to the section's abbreviation in
     another language when it has one: "0" in English and "ZF" in French
     name the set "{journal path}:ZF" at `…/en/oai` and `…/fr_CA/oai`
     alike. "+" in English and "PF" in French give
     "{journal path}:section-{section ID}" at `…/en/oai` and
     "{journal path}:PF" at `…/fr_CA/oai` ([A21](#a21)). When a section's
     set differs between the languages, an article's deleted record is in
     the set of one language only, the one the screens were in when it
     was unpublished ⚠ [A31](#a31). <sup>j</sup> <sup>q10</sup>
   - 7g. {OMP} While a book in no series has a deleted record, ListSets
     names the press after its series instead of first, and by the name
     it had when a book was unpublished ⚠ [OMP12](#omp12). <sup>j</sup>
8. **Asking for a set.** `set` with the journal's path lists all its
   records; with a section's set (Rule 7) the records of that section.
   When two sections' sets have the same name, asking for it lists only
   the records of the section ListSets names first ⚠ [A28](#a28). A set
   of another journal, or one the journal does not have (on a press, a
   series it does not have after the press's path, too), answers "No
   matching records in this repository". {OMP} `set` with the press's
   path lists the deleted records of its books in a series as well as
   those of its books in no series. <sup>j</sup> <sup>l</sup>
   <sup>q10</sup> <sup>q8a</sup>
9. **Dates.** `from` and `until` limit a list to the records whose
   datestamp falls between them, both days included; each is written
   "YYYY-MM-DD" or "YYYY-MM-DDThh:mm:ssZ", both the same way, and `until`
   may not come before `from` (the table "Errors"). <sup>l</sup>
   <sup>q11</sup>
   - 9a. The time of day counts: `from=2026-09-30T12:30:14Z` lists the
     records changed from that second on, and `until` with a time the
     records changed up to that second, the second itself included; a
     date alone takes in the whole of its day.
   - 9b. A date that is not in the calendar is not refused ⚠ [A3](#a3).
     - "2026-02-30" reads as 2 March.
     - A month or a day that no calendar has, such as "2026-13-01", is
       dropped when it is `from`, and a real `until` beside it still
       counts. As `until` alone it lists nothing; beside a real `from` it
       answers "until parameter must be greater than or equal to from
       parameter". Written with a time, it is as if not given.
     - An hour 25 or a minute 60 is as if not given too. "T24:00:00Z" and
       "T23:59:60Z" are the first second of the next day.
   - 9c. {OPS} A preprint server answers `until` as a journal does, at
     its own address and the site-wide one.
   - 9d. Deleted records keep to the dates by the moment each was
     deleted, asked together with a set too: a section's set (on a press,
     the press's or a series' set) lists only the deleted records whose
     moment falls between `from` and `until`.
10. **Formats.** ListMetadataFormats lists the formats the address
    offers (the table "The formats"), the same for every record when an
    `identifier` is given. A ListRecords, ListIdentifiers or GetRecord in
    a format not listed answers "The requested metadataPrefix is not
    supported by this repository". <sup>p</sup> <sup>q12</sup>
11. **What a Dublin Core record shows.** The rows of the table "The
    Dublin Core record", taken from the article's current published
    version. Keywords, subjects and disciplines are named as typed, never
    "Array". <sup>f</sup> <sup>q13</sup>
    - 11a. {OJS} On a journal that does not publish online ("OJS will not
      be used to publish the journal's contents online."), a
      harvester's or signed-out visitor's record carries neither the
      article page's address nor the galleys' ⚠ [A9](#a9) (who else gets
      them: Actors). The RFC1807 record drops its "other_access" and keeps
      the same address in its "id"; the MARC records keep theirs.
      <sup>td18</sup> <sup>f</sup> <sup>v</sup>
12. **What a MARC and an RFC1807 record show** {OJS}. The fields of the
    tables "The MARC records" and "The RFC1807 record". A discipline,
    subject or keyword reads as its name. Every record names the
    article's issue, and a MARC record the issue's date. <sup>td2</sup>
    <sup>td10</sup> <sup>g</sup> <sup>q14</sup>
13. **Paging.** A list longer than one answer holds (100 records, 500
    headers, 100 sets) ends with a `resumptionToken` ("There are more
    results." on the page); the same request with `resumptionToken` and
    no other argument ("Resume") answers the next part, until the last,
    whose token is empty. A token lasts 24 hours; an unknown or expired
    one answers "The requested resumptionToken is invalid or has
    expired". On the last part, the page still reads "There are more
    results." with a "Resume" link that answers that error ⚠ [A4](#a4).
    <sup>k</sup> <sup>q15</sup>
14. **Refusals.** Every refusal is one line of the table "Errors"; the
    address stays reachable and the next request is answered as usual.
    <sup>m</sup>
15. **One record.** GetRecord answers the record of the identifier in
    the format asked for, a deleted one included; what follows the number
    in the identifier is passed over [A17](#a17) <sup>td6</sup>. A
    journal's address answers "No matching identifier in this repository"
    for another journal's article and for an identifier of no published
    article; the site-wide address answers for any journal's.
    <sup>e</sup> <sup>q8</sup> <sup>q16</sup>
16. **The site-wide address.** It answers as one repository for the
    whole site: "Repository Name" is the site's "Site Name"
    (Administration › Site Settings › "Settings"; empty on the test
    install, so the name is empty) and "Admin Email" the site's "Email
    of principal contact" (Site Settings › "Information"). It lists the
    records of every journal that is enabled publicly and, {OJS OPS},
    has "Enable OAI" on. ListSets names every journal enabled publicly,
    with its sections, whether its "Enable OAI" is on or not.
    <sup>e</sup> <sup>q17</sup>
    - 16a. An OAI address naming a journal the site does not have, such
      as `{site address}/index.php/nosuchjournal/oai`, answers "404 Not
      Found".
    - 16b. A journal unticked under "Enable this journal to appear
      publicly on the site" leaves the site-wide records: from that
      moment each article that is published then reads as a deleted record
      there. Ticked again, they are live again, with the datestamp they
      had before (Rules 5a, 5c). An article published while the journal
      is not public has no record until it is. <sup>td16</sup>
      <sup>n</sup> <sup>q17</sup>
17. **"Enable OAI"** {OJS OPS}. With "Disable" saved, the journal's
    published articles leave both addresses, and no deleted record is
    left for them: GetRecord and ListMetadataFormats with their
    identifier answer "No matching identifier in this repository".
    Identify, ListSets and ListMetadataFormats answer as before.
    "Enable" saved again brings every record back with the same
    identifier. A press has no such choice ⚠ [OMP2](#omp2). <sup>o</sup> <sup>q18</sup>
    - 17a. The journal's deleted records stay: the site-wide address and
      the journal's own both still list them. The journal's lists answer
      "No matching records in this repository" only when nothing deleted
      is left to show, and "Earliest Datestamp" becomes the oldest
      deleted record's. <sup>td15</sup> <sup>o</sup> <sup>q18</sup>
18. **A journal closed to visitors.** On a journal whose "Site Access
    Options" require visitors to register and log in, or that is not
    enabled publicly, a signed-out request to the journal's address is
    sent to the Login page. A signed-in browser is answered instead,
    whatever its role in the journal, even with none. On a journal not
    enabled publicly its lists then hold none of its own live records:
    they hold each article that was published when the journal left the
    public site as a deleted record (Rule 16b), and with none such answer
    "No matching records in this repository". Identify and ListSets name
    it. <sup>td16</sup> <sup>b</sup> <sup>q1</sup>
19. **Languages.** A record carries every language its item has (Rule
    11). The language the request is read in (the address's language
    segment, such as `…/fr_CA/oai`) decides: <sup>u</sup> <sup>q19</sup>
    <sup>td2</sup>
    - "Repository Name" and the set names;
    - the type words ("Peer-reviewed Article" on a journal, "Book" on a
      press; the RFC1807 "type");
    - {OJS OPS} the copyright line: "Copyright (c) {year} {copyright
      holder}" in English, "© {copyright holder} {year}" in French. A
      journal that holds the copyright itself is named in the request's
      language in Dublin Core and in the submission's in MARC 540;
    - {OJS} the "License Terms" in the RFC1807 "copyright";
    - the identifier of a section's set, when the section's
      "Abbreviation" differs in that language ⚠ [A21](#a21).
    - 19a. On a journal with more than one interface language, the plain
      address is first sent on to the one with a language in it: the
      language the same browser last used on any page of the journal's
      site, else the browser's preferred language when the journal has it,
      else the journal's primary language, which is what a harvester that
      names no language gets. <sup>u</sup> <sup>q19</sup>
20. **Versions.** An item has one record whatever its versions: its
    current published version's. An earlier version has neither a record
    nor an identifier of its own, and no record names the version before
    it. <sup>td7</sup> <sup>r</sup> <sup>q20</sup>
    - 20a. Once a new version is published, the record shows that
      version's texts, date and galleys under the same identifier;
      unpublishing it brings the version before it back into the record
      (its datestamp: Rule 5b), and leaves no deleted record. {OMP} On a
      press the identifiers change with the version (Rule 4a).
      <sup>td7</sup> <sup>td4</sup>
      <sup>r</sup>
    - 20b. {OPS} "DOI Versioning" on Settings › Distribution › "DOIs"
      changes only which DOI the record carries, never how many records
      there are. <sup>td19</sup> <sup>r</sup>
21. **The JATS format** {OJS}. `jats` is offered only while "JATS
    Metadata Format" is enabled in the journal. <sup>h</sup>
    <sup>q5</sup>
    - 21a. An article in an issue that requires a subscription is
      refused, even when the article itself is marked "Open Access"
      (which "DRIVER" counts as open, Rule 23), with "Cannot disseminate
      format (unauthenticated access to JATS XML not allowed)"; the
      refusal replaces the whole answer, so a ListRecords holding one
      such article lists nothing ⚠ [A10](#a10), while ListIdentifiers
      lists it like any other. An issue past its open access date no
      longer requires a subscription, and its articles are served. Those
      signed in to the roles Actors names are served. So is a harvester
      whose address belongs to an institution with a valid subscription,
      without the contributors' email addresses; the `driver` set still
      leaves the article out. <sup>q23</sup>
    - 21b. With the "JATS Template Plugin" disabled, an article with a
      file that Rule 22 hands out, a galley or one in "Production Ready
      Files", is still served; one with no such file answers "Cannot
      disseminate format (JATS XML not available)", and a ListRecords
      holding one such article answers that alone, while
      ListMetadataFormats still offers `jats`. With "Ignore uploaded JATS
      XML documents" ticked as well, an article with a JATS galley is
      refused too, with the same message. <sup>td11</sup>
22. **"Ignore uploaded JATS XML documents"** {OJS}. Unticked, the `jats`
    record of an article with an XML galley of a main component whose file
    is a JATS document is that file (22a); of several such galleys the
    first is taken. A main component has "File Metadata" "Document" and
    no "File Type" box ticked (Settings › Workflow › "Submission" ›
    "Components"): on a new journal "Article Text", not "Other". With no
    such galley, the record is such a file in the article's "Production
    Ready Files", when there is one. Ticked, or with neither, it is the
    generated document (22b); a file on the workflow's "JATS XML" page is
    not used. <sup>td12</sup>
    <sup>h</sup> <sup>q5</sup>
    - 22a. Of an uploaded file, the body, the back matter, the
      contributors and their affiliations are the file's own, whatever
      the journal holds. The journal's data replace the file's title and
      subtitle, keywords (removed when the article has none), first
      abstract, DOI and publisher's identifier, section, publication date
      and collection year; its copyright and license are added when the
      file has none. The rest of the front matter stays the file's: the
      journal's title, ISSN and publisher, its other dates and history,
      its second and translated abstracts, its other identifiers, its
      pages and its funding. A volume, an issue number, an issue
      identifier or a journal identifier already in the file should be
      replaced too; instead the journal's is written after it, "1"
      becoming "11", and the record names a volume, an issue and a
      journal that do not exist. <sup>td12</sup>
    - 22b. The generated document's body is the text of the article's
      HTML galley, its tags shown as text; else its PDF's, when the
      server's configuration names a PDF reader (a new install names
      none); else another galley's. It is run together in one paragraph,
      and empty when there is none of these. The back matter holds the
      version's references and is empty when it has none. [JATS & Body
      Text](U48-jats-and-body-text.md#generated) builds them (its entry
      [A7](U48-jats-and-body-text.md#a7)). <sup>td12</sup>
23. **"DRIVER"** {OJS}. With the plugin enabled, ListSets adds the set
    `driver`, named "Open Access DRIVERset". A record belongs to it, its
    header naming "driver" too, when anyone may read the article: the
    journal is open access, or, on a journal that sells subscriptions,
    its issue is open access (an issue whose open access date has passed
    does not count) or the article is marked "Open Access"; and neither
    "Site Access Options" box requires signing in. On a journal that does
    not publish online the set is listed and holds nothing. The set is
    meant for articles with a galley, but one without a galley belongs to
    it too ⚠ [A23](#a23). <sup>i</sup> <sup>q21</sup>
    - 23a. `set=driver` lists those records only. On a journal with more
      than a hundred records (500 for ListIdentifiers) the list stops
      after the first hundred, unless two or more of those are outside
      the set; then "Resume" goes on, and gives some records twice. On any
      journal the list says "There are more results." when it is complete,
      once two or more of the journal's records are outside the set ⚠
      [A24](#a24). <sup>td13</sup> <sup>i</sup> <sup>q21</sup>
    - 23b. A member unpublished from its issue, or whose issue is
      unpublished, stays in the set as a deleted record, its header
      naming "driver"; one whose issue is deleted leaves a deleted record
      that does not name "driver", so the set drops it without notice ⚠
      [A32](#a32). Each journal's set lists its own deleted records alone,
      and the site-wide address has no `driver` set. <sup>td14</sup>
      <sup>i</sup> <sup>q22</sup>
24. **The install's own switch.** With the install's OAI interface
    switched off in its configuration file, a journal's and the site's
    address lead to the journal's (site's) home page {OJS OPS}, though a
    signed-out request to a journal not enabled publicly still leads to
    the Login page (Rule 18). On a press they lead to the Login page or,
    signed in, whatever the role, to a page that says "Access denied.".
    No setting on screen changes it; Administration › "System
    Information" shows it (Settings bullet 14). <sup>t</sup>

## Side effects

- Saving the "Access" tab shows "Saved"; saving the "JATS Metadata
  Format" window shows "Your changes have been saved.". Harvesting
  requests change nothing a user sees, and no email, notification or
  log entry comes from the feature. <sup>o</sup> <sup>h</sup>
- Deleted records are made by other features' actions (Rules 4, 16b):
  unpublishing (*[Publish, schedule &
  versions](U49-publish-schedule-and-versions.md)*); {OJS} unpublishing
  or deleting an issue (*[Issues](U50-issues.md)*); a journal no longer
  enabled publicly (Rule 16b), and a journal removed under Administration
  › Hosted Journals (*Hosted journals*; Rule 4b), though a removed
  preprint server leaves none ⚠ [OPS4](#ops4); {OMP} a format made
  unavailable, or a new version published (Rule 4a). <sup>td4</sup>
  <sup>n</sup>
- {OJS} "Remove" on a journal that has an article with a galley file does
  not remove it: "OK" in the "Confirm" window never finishes, and after a
  reload the journal is still listed, without its user groups, and its
  article is in the site-wide list twice, live and deleted. *Hosted
  journals* owns the action. <sup>n</sup>

## Settings that modify behavior

1. **"Enable OAI"** {OJS OPS} (Settings › Distribution › "Access";
   default "Enable"). "Enable": the journal's records are listed (Rules
   3–16). "Disable": their live records are withheld from both
   addresses (Rule 17). <sup>o</sup>
2. **"JATS Metadata Format"** {OJS} (Settings › Website › "Plugins" ›
   "Installed Plugins" › "OAI Metadata Format Plugins"; default
   disabled). Enabled: the `jats` format and the row's "Settings"
   (Rules 10, 21). Disabled: `jats` is not offered. *Plugins management*
   owns enabling and disabling. <sup>p</sup>
3. **"Ignore uploaded JATS XML documents"** {OJS} (the plugin's
   "Settings" window; default unticked). Unticked: an article's own JATS
   file, a galley or else one in "Production Ready Files", is handed out.
   Ticked: the generated document is (Rule 22). <sup>td12</sup> <sup>h</sup>
4. **"JATS Template Plugin"** {OJS} (Settings › Website › "Plugins",
   "Generic Plugins"; default enabled). Disabled: `jats` is refused for
   an article with no file that Rule 22 hands out (Rule 21b). [JATS & Body
   Text](U48-jats-and-body-text.md) owns the plugin. <sup>td11</sup>
   <sup>h</sup>
5. **"DRIVER"** {OJS} (Settings › Website › "Plugins", "Generic
   Plugins"; default disabled). Enabled: the `driver` set (Rule 23).
   <sup>i</sup>
6. **"DOIs"** (Settings › Distribution › "DOIs"). {OJS} "Allow Digital
   Object Identifiers (DOIs) to be assigned to work published in this
   journal.", on by default with "Articles" ticked and no "DOI Prefix":
   with a prefix given, the article's DOI is in "Resource Identifier" and
   in `marcxml` 024 (not `oai_marc` or `rfc1807`). {OPS} "DOI Versioning"
   ("Yes, assign a unique DOI to every version of a preprint.", the
   default, or "No, all versions of a preprint should have the same
   DOI."): Rule 20b. A journal and a press have no such choice. *DOIs*
   owns the tab. <sup>td19</sup> <sup>r</sup>
7. **"Publishing Mode"** {OJS} (Settings › Distribution › "Access";
   a new journal has none chosen, which reads as open access).
   "…require subscriptions…": `jats` refuses articles in subscription
   issues (Rule 21a) and "DRIVER" leaves out articles closed to
   non-subscribers (Rule 23). "OJS will not be used to publish the
   journal's contents online.": Rules 11a and 23.
   [Subscriptions & open access control](U51-subscriptions.md) owns the
   field. <sup>f</sup>
8. **"Users must be registered and log in to view the journal site."**
   ("…the press site.", "…the server site."; Settings › Users & Roles ›
   "Site Access Options"; default unticked). Ticked: Rule 18, and
   "DRIVER" leaves the journal's records out (Rule 23).
   [Roles configuration](U54-roles-configuration.md) owns the option.
   <sup>b</sup>
9. **"Users must be registered and log in to view open access
   content."** (the same tab, under "View Article Content"; "View
   Monograph Content" on a press, "View Preprint Content" on a preprint
   server; default unticked). Ticked: {OJS} "DRIVER" leaves the
   journal's records out (Rule 23). [Roles
   configuration](U54-roles-configuration.md) owns the option.
   <sup>i</sup>
10. **"Enable this journal to appear publicly on the site"**
    ("…this press…", "…this preprint server…"; Administration › Hosted
    Journals, "Create Journal" or the journal's "Edit"; unticked in the
    "Create Journal" window, so a new journal is not public until it is
    ticked). Unticked: Rules 16b and 18. *Hosted journals* owns it.
    <sup>b</sup> <sup>n</sup>
11. **A section's "Abbreviation" and "Identify items published in this
    section as a(n)"** (Settings › Journal › "Sections"; OPS: "Identify
    items posted in this section as a(n)"). The abbreviation names the
    section's set (Rule 7), in each language its own [A21](#a21); an
    abbreviation with no character 7a keeps, or "0", gives the set the
    section's number {OJS OPS} (Rules 7e, 7f), and changing it (on a
    press, a series' "Path") leaves the earlier deleted records under the
    old name [A19](#a19). The words, when filled, are the records' type
    {OJS} (the Dublin Core, MARC and RFC1807 tables).
    [Sections](U17-sections.md) owns the fields. <sup>j</sup>
12. **The journal's own texts**: its name, "Publisher" {OJS} ("Press
    Publisher Name" on a press), the ISSNs {OJS} and the Principal
    Contact's email (Settings › Journal). Each fills its part of Identify
    and of the records (the Identify, Dublin Core, MARC and RFC1807
    tables). The journal's "License Terms" {OJS} (Settings › Distribution
    › "License") fill the RFC1807 "copyright" <sup>td2</sup>.
    [Journal identity & about pages](U07-journal-identity-and-about-pages.md)
    owns them. <sup>d</sup>
13. **"Pages"** {OJS} (the version's "Issue" page in the workflow; empty
    by default). Filled: the last part of the Dublin Core "Source" and of
    the RFC1807 record's second "organization". Empty: neither has that
    part. No MARC record carries them. <sup>td20</sup> <sup>f</sup>
    <sup>v</sup>
14. **The install's configuration file** (its OAI section; shown
    read-only on Administration › "System Information" as the group
    "oai", with "oai", "repository_id" and "oai_max_records", and
    changed on no screen). The interface on or off (Rule 24), the
    repository identifier (Identify; typed once in the installer's "OAI
    Settings" › "Repository Identifier") and the records per answer (100
    by default, Rule 13). <sup>t</sup>

## Cross-feature interactions

- [Publish, schedule & versions](U49-publish-schedule-and-versions.md)
  owns publishing, scheduling, unpublishing and versions, which make,
  delete and restore records (Rules 3, 4, 20); this spec owns what the
  records say.
- [Issues](U50-issues.md) owns issues, their publishing, unpublishing
  and deleting, which put an article's issue in its records and turn
  them into deleted records (Rules 3, 4).
- [Sections](U17-sections.md) owns the sections, their abbreviation and
  type (Rule 7; Settings bullet 11).
- [Publication metadata](U40-publication-metadata.md),
  [Contributors & affiliations](U41-contributors-and-affiliations.md),
  [Identifiers](U44-identifiers.md) and *DOIs* own the values the records
  carry; [Galleys](U46-galleys.md) owns the galleys named in "Format",
  "Language" and "Relation".
- [JATS & Body Text](U48-jats-and-body-text.md) owns the generated JATS
  document the `jats` format hands out, and the "JATS Template Plugin".
- [Subscriptions & open access control](U51-subscriptions.md) owns the
  "Access" tab's other fields; [Roles
  configuration](U54-roles-configuration.md) and *Hosted journals* own the
  access settings of Rule 18.
- [Journal identity & about pages](U07-journal-identity-and-about-pages.md)
  owns who opens the Settings pages and the journal's texts.
- *Plugins management* owns the "Installed Plugins" list and enabling
  and disabling a plugin (Actors rows 4–5).
- [Web feeds](U18-web-feeds.md) is the other machine-read way to follow
  a journal; nothing is shared but the published articles.
- *Search-engine metadata & analytics* owns the Dublin Core tags in the
  article page's own header {OJS OMP}, which are not these records.
- *Languages & locales* owns the interface languages a request can be
  read in (Rule 19).

## Canonical scenarios

Every scenario runs on a scratch journal, press or preprint server with
throwaway accounts, its OAI address read by a visitor, signed out, in a
second browser, except where a bullet names who reads it signed in;
scenario 6's Site Administrator is the install's ready account. The
accounts, their passwords and the tooling recipe are in the footnote. <sup>s</sup>

1. **A harvester reads a journal's address** {OJS OMP OPS}

   Given: a visitor, signed out, on a scratch journal "Sea Letters" with
   one language, whose principal contact's email is
   "pat.contact@example.org" and whose section is "Articles",
   abbreviation "ART" ("Preprints", "PRE" on a preprint server; a press
   has no series), where the Author Ada Author's article "Tidal
   Patterns", with the abstract "Tides follow the moon." and {OJS OPS}
   the keywords "tides" and "moon", is published today with a PDF galley
   (on a press with two available formats, "PDF", holding a PDF file,
   and "EPUB", both "Digital (on physical carrier) (DA)" in "Publication
   Format", beside the same Author's book "Bare Book", published with no
   format), {OMP OPS} the same Author's "Still Water", with "The" in its
   "Prefix", is published without an abstract (on a press with one
   available format, "PDF"), their "Draft Study" is submitted and still in
   the workflow and, on a journal, their "Future Tides" is scheduled in the
   unpublished issue Vol. 1 No. 2 (2026); and a second scratch journal
   where the article "Elsewhere" is published (on a press with one
   available format, "PDF").

   - **Identify**: open {journal address}/oai?verb=Identify,
     {journal address} being the address of the journal's home page: a
     page titled "OAI 2.0 Request Results" shows "Request was of type
     Identify." and a table where "Repository Name" reads "Sea Letters",
     "Base URL" "{journal address}/oai", "Protocol Version" "2.0",
     "Deleted Record Policy" "persistent", "Granularity"
     "YYYY-MM-DDThh:mm:ssZ" and "Admin Email" "pat.contact@example.org";
     under "OAI-Identifier", "Scheme" reads "oai", "Delimiter" ":" and
     "Sample OAI Identifier" "oai:{repository identifier}:article/1"
     ("…:publicationFormat/1" on a press, "…:preprint/1" on a preprint
     server), `{repository identifier}` being the "Repository
     Identifier" shown there; the block "Unsupported Description Type"
     names "Open Journal Systems" ("Open Monograph Press", "Open Preprint
     Systems"), the author "Public Knowledge Project" and the address
     "pkp.contact@gmail.com" (Fields, "Identify").
   - **ListSets**: press the link "ListSets" at the top of the page: one
     block "Set" has the "setName" "Sea Letters" and the "setSpec" of the
     journal's path, and on a journal and a preprint server a second has
     the "setName" "Articles" ("Preprints") and the "setSpec" "{journal
     path}:ART" ("…:PRE"); a press lists itself alone (Rule 7).
   - **ListMetadataFormats**: press "ListMetadataFormats": on a journal
     four blocks "Metadata Format" show, in any order, with the
     "metadataPrefix" "oai_dc", "oai_marc", "marcxml" and "rfc1807"; on a
     press and a preprint server one, "oai_dc" (Rule 10; the table "The
     formats").
   - **ListRecords**: press "ListRecords": the page lists the record of
     "Tidal Patterns" under "OAI Record:" and its identifier,
     "oai:{repository identifier}:article/{ID}", `{ID}` being the number
     the Dashboard lists the article under ("…:preprint/{ID}" on a
     preprint server); its "OAI Record Header" has a "setSpec" row
     "{journal path}:ART" ("…:PRE"; on a press, the press's path) (Rules
     3, 7d; the table "A record's header").
   - **A press's records** {OMP}: the list holds two records for "Tidal
     Patterns", one per format, each identified as
     "oai:{repository identifier}:publicationFormat/" and a number, and
     none for "Bare Book" (Rule 3a) [OMP1](#omp1).
   - **Not listed**: the list holds no record of "Draft Study", of
     "Future Tides" {OJS} or of "Elsewhere" (Rule 3).
   - **GetRecord**: press the link "oai_dc" in the header of "Tidal
     Patterns" (on a press, in either header): the page shows "OAI
     Record: {identifier}" and "Dublin Core Metadata (oai_dc)", where
     "Title" reads "Tidal Patterns", "Author or Creator" "Author, Ada",
     "Description" "Tides follow the moon.", "Date" today's date written
     YYYY-MM-DD, and {OJS OPS} "Subject and Keywords" "tides" and "moon"
     and "Publisher" "Sea Letters"; "Resource Type" holds
     "info:eu-repo/semantics/article" and
     "info:eu-repo/semantics/publishedVersion", with or without
     "Peer-reviewed Article" [A7](#a7) ("Book" on a press;
     "info:eu-repo/semantics/preprint" and "info:eu-repo/semantics/draft"
     on a preprint server [OPS3](#ops3)); "Format" "application/pdf"
     ("Digital (on physical carrier) (DA)" on a press); "Resource
     Identifier" the article page's address (the book page's, the
     preprint page's); "Language" "en" ("eng" on a press); and {OJS
     OPS} "Relation" the galley's address, which the page, when the
     address has more than 50 characters, shows as "URL URL not shown as it
     is very long.", the first "URL" a link to it (Rule 11; the table "The
     Dublin Core record").
   - **A "Prefix", and no abstract** {OMP OPS}: back on the ListRecords
     page, the list also holds the record of "Still Water"; press "oai_dc"
     in its header: its Dublin Core record shows, "Title" "The Still
     Water", with no "Description" row (the table "The Dublin Core record";
     a journal's "Prefix": scenario 8).
   - **The browser view**: each of these pages carries the links
     "Identify", "ListRecords", "ListSets", "ListMetadataFormats" and
     "ListIdentifiers" at its top and bottom, with "About
     the XSLT", and a table where "Request URL" reads
     "{journal address}/oai". Back on the ListSets page, press "Records"
     in the block of "Articles" ("Preprints"; on a press, of the press):
     the page lists "Tidal Patterns" (Fields, "The browser view").
   - **Control**: the second journal's ListRecords,
     {its journal address}/oai?verb=ListRecords&metadataPrefix=oai_dc,
     lists "Elsewhere" (Rule 3). <sup>s</sup>

2. **The site-wide address answers for every journal** {OJS OMP OPS}

   Given: a visitor, signed out, in a browser whose preferred language is
   English and that has opened no page of the site in another language, on
   a site with more than one language and an empty "Site Name", with two
   scratch journals of one language each: "Sea Letters", where the article
   "Tidal Patterns" is published, and "Hill Notes", where the article
   "Mountain Air" is published.

   - **Identify**: open {site address}/index.php/index/oai?verb=Identify,
     {site address} being the install's own address: the browser lands
     on {site address}/index.php/index/en/oai, and "Base URL" and
     "Request URL" read that address (Rule 19a). "Repository Name" is
     empty, and "Admin Email" reads the address Administration › Site
     Settings › "Information" shows in "Email of principal contact"
     (Rule 16).
   - **A journal with one language**: open
     {address of Sea Letters}/en/oai?verb=Identify ({address of Sea
     Letters} being the address of its home page): the browser lands on
     {address of Sea Letters}/oai, "Base URL" reads that address and
     "Repository Name" "Sea Letters" (Fields, "The two addresses").
   - **Each journal's record**: at each journal's own address, press
     "ListRecords" and note the "OAI Identifier" of its article. At the
     site-wide address, open
     `…/oai?verb=GetRecord&metadataPrefix=oai_dc&identifier=` followed by
     the identifier of "Tidal Patterns": its Dublin Core record shows,
     "Title" "Tidal Patterns"; the same with the identifier of "Mountain
     Air" shows "Mountain Air" (Rules 15, 16).
   - **One journal's set**: at the site-wide address, open
     `…/oai?verb=ListRecords&metadataPrefix=oai_dc&set=` followed by the
     path of "Sea Letters": it lists "Tidal Patterns" and not "Mountain
     Air"; with the path of "Hill Notes" it lists "Mountain Air" and not
     "Tidal Patterns" (Rules 8, 16).
   - **Not across journals**: at the address of "Sea Letters", GetRecord
     with the identifier of "Mountain Air" answers "OAI Error(s)", the
     "Error Code" "idDoesNotExist" and "No matching identifier in this
     repository" (Rule 15).
   - **Control**: the same GetRecord at the address of "Hill Notes"
     shows the record of "Mountain Air" (Rule 15). <sup>s</sup>

3. **Records follow publishing** {OJS OMP OPS}

   Given: Journal Manager, and a visitor, signed out, in a second
   browser, on a scratch journal where the articles "Tidal Patterns" and
   then "Coral Reefs" were published (on a press each with
   one available format, "PDF"); and {OJS OMP} a second scratch
   journal, "Empty Shelf", with nothing published.

   - **Before**: the visitor opens
     {journal address}/oai?verb=ListRecords&metadataPrefix=oai_dc
     ({journal address} being the address of the journal's home page):
     it lists "Tidal Patterns", then "Coral Reefs" (Rules 4b, 6). Note the
     "OAI Identifier" of "Tidal Patterns".
   - **Unpublished**: Journal Manager: open "Tidal Patterns" in its
     workflow and unpublish it, as [Publish, schedule &
     versions](U49-publish-schedule-and-versions.md) scenario 3 does. The
     visitor opens, at the site-wide address,
     {site address}/index.php/index/oai?verb=GetRecord&metadataPrefix=oai_dc&identifier=
     followed by that identifier: the "OAI Record Header" shows the same
     "OAI Identifier", a "Datestamp" of today and the same "setSpec",
     with "This record has been deleted." under it and no "Dublin Core
     Metadata (oai_dc)" (Rules 4, 4a).
   - **The journal's own address**: the visitor reloads the journal's
     ListRecords: "Coral Reefs" is listed and "Tidal Patterns" only as
     a deleted record, its header showing the
     same "OAI Identifier" with "This record has been deleted." under
     it. Press "ListIdentifiers" at the top of the page: both
     identifiers are listed. Open
     {journal address}/oai?verb=GetRecord&metadataPrefix=oai_dc&identifier=
     followed by that identifier: the deleted header shows, with no
     "Dublin Core Metadata (oai_dc)" (Rules 4b, 15).
   - **Its "Earliest Datestamp"**: press "Identify": "Earliest
     Datestamp" reads the older of the two "Datestamp"s the ListRecords
     page showed (Fields, "Identify").
   - **The journal's set, site-wide**: open
     {site address}/index.php/index/oai?verb=ListRecords&metadataPrefix=oai_dc&set=
     followed by the journal's path: it lists "Coral Reefs" and the
     deleted record of "Tidal Patterns" (Rule 4b).
   - **An empty journal** {OJS OMP}: at the address of "Empty Shelf",
     `…/oai?verb=ListRecords&metadataPrefix=oai_dc` answers "OAI
     Error(s)", the "Error Code" "noRecordsMatch" and "No matching
     records in this repository"; its Identify's "Earliest Datestamp"
     reads the moment of the request; and its GetRecord with the
     identifier of "Tidal Patterns" answers "idDoesNotExist", "No
     matching identifier in this repository" (Rules 3, 4b, 15; Fields,
     "Identify").
   - **Published again**: Journal Manager: publish "Tidal Patterns"
     again, as that spec's scenario 10 does. The visitor reloads the
     site-wide GetRecord: the Dublin Core record of "Tidal Patterns" shows
     again under the same "OAI Identifier", without "This record has been
     deleted."; the journal's ListRecords lists "Tidal Patterns" and
     "Coral Reefs" (Rule 4).
   - **Control**: throughout, the site-wide GetRecord of "Coral Reefs"
     shows its Dublin Core record (Rule 3). <sup>s</sup>

4. **Refused requests** {OJS OMP OPS}

   Given: a visitor, signed out, on a scratch journal "Sea Letters" where
   the article "Tidal Patterns" is published (on a press with one
   available format, "PDF"); and {OPS} a second
   scratch preprint server, "Empty Shelf", with nothing published.

   Each refusal below shows "OAI Error(s)", "The request could not be
   completed due to the following error or errors.", the "Error Code"
   and the message quoted (the table "Errors").

   - **No request name**: open {journal address}/oai ({journal address}
     being the address of the journal's home page): "badVerb", "Illegal
     OAI verb"; the same with `?verb=identify` (Rule 2).
   - **A missing argument**: open `…/oai?verb=ListRecords`:
     "badArgument", "Missing metadataPrefix parameter" (Rule 2).
   - **An argument the request does not take**: open
     `…/oai?verb=ListSets&metadataPrefix=oai_dc`: "badArgument",
     "metadataPrefix is an illegal parameter" (Rule 2).
   - **A format not offered**: open
     `…/oai?verb=ListRecords&metadataPrefix=jats` (`metadataPrefix=marcxml`
     on a press and a preprint server): "cannotDisseminateFormat", "The
     requested metadataPrefix is not supported by this repository" (Rule
     10).
   - **Identifiers**: open
     `…/oai?verb=GetRecord&metadataPrefix=oai_dc&identifier=foo`:
     "badArgument", "Identifier is not in a valid format". Then give the
     "OAI Identifier" of "Tidal Patterns" with its closing number
     replaced by 0: "idDoesNotExist", "No matching identifier in this
     repository" (Rule 15).
   - **An argument given twice**: open
     `…/oai?verb=ListRecords&metadataPrefix=oai_dc&metadataPrefix=oai_dc`:
     "badArgument", "Multiple values are not allowed for the
     metadataPrefix parameter"; the same with `&set={journal path}` given
     twice beside one `metadataPrefix`: "… for the set parameter"; and
     `…/oai?verb=Identify&verb=Identify`: "badVerb", "Illegal OAI verb"
     (Rule 2).
   - **A paging token**: open `…/oai?verb=ListRecords&resumptionToken=abc`:
     "badResumptionToken", "The requested resumptionToken is invalid or
     has expired"; with `&metadataPrefix=oai_dc` added: "badArgument",
     "metadataPrefix is an illegal parameter" (Rule 13).
   - **Nothing to list** {OPS}: at the address of "Empty Shelf",
     `…/oai?verb=ListRecords&metadataPrefix=oai_dc` answers
     "noRecordsMatch", "No matching records in this repository"; its
     Identify's "Earliest Datestamp" reads the moment of the request
     (Rule 3; Fields, "Identify"; an empty journal or press: scenario
     3, Rule 4b).
   - **Control**: after the refusals,
     {journal address}/oai?verb=Identify still shows "Request was of type
     Identify." and "Repository Name" "Sea Letters" (Rule 14).
     <sup>s</sup>

5. **Asking by set and by date** {OJS OMP OPS}

   Given: a visitor, signed out, on a scratch journal whose sections are
   "Articles", abbreviation "ART", and "Reviews", abbreviation "REV",
   where the article "Tidal Patterns", in "Articles", and then the
   article "Hill Review", in "Reviews", were published today (on a
   press, "Tidal Patterns" in the series "Coastal Studies", path
   "coast", then "Hill Review" in no series, each with one available
   format, "PDF"); and {OJS OPS} a second scratch journal, "Odd Notes",
   with one language, whose sections, beside "Articles", are "Plus
   Notes", abbreviation "+", "Zero Notes", abbreviation "0", "Bare
   Notes", with no abbreviation saved (one made in an earlier version
   of the application), and "Beetle Notes", abbreviation "ЖУ", where the
   articles "Plus Tides", in "Plus Notes", "Zero Tides", in "Zero Notes",
   and "Bare Tides", in "Bare Notes", are published and "Lost Tides", in
   "Plus Notes", was published and then unpublished; {OMP} the scratch press's Press Manager, signed in in
   another window, for the last bullet.

   - **Sections named by their number** {OJS OPS}: open
     {address of Odd Notes}/oai?verb=ListSets ({address of Odd Notes}
     being the address of its home page): the blocks "Set" with the
     "setName" "Plus Notes", "Zero Notes" and "Bare Notes" each have
     the "setSpec" "{path of Odd Notes}:section-{section ID}" (Rule
     7e), each under its title with a different number; note the
     three. Press "ListRecords" at the top of the page: the "OAI Record
     Header" of "Plus Tides" has a "setSpec" row with the set of "Plus
     Notes", that of "Zero Tides" the set of "Zero Notes" and that of
     "Bare Tides" the set of "Bare Notes"; "Lost Tides" is listed as a
     deleted record, "This record has been deleted." under its header,
     whose "setSpec" row has the set of "Plus Notes" (Rules 4, 4b, 7d,
     7e).
   - **An abbreviation in another alphabet** {OJS OPS}: press "ListSets"
     again: the block with the "setName" "Beetle Notes" has the "setSpec"
     "{path of Odd Notes}:ZU" (Rule 7a).
   - **Their sets** {OJS OPS}: at the address of "Odd Notes",
     `…/oai?verb=ListRecords&metadataPrefix=oai_dc&set=` followed by
     the set of "Plus Notes" lists "Plus Tides" and the deleted record
     of "Lost Tides", and no other record; with the set of "Zero Notes"
     it lists "Zero Tides" alone, with that of "Bare Notes" "Bare Tides"
     alone. The same request with the set of "Plus Notes" at the
     site-wide address, {site address}/index.php/index/oai, {site
     address} being the install's own address, lists "Plus Tides" and
     the deleted record of "Lost Tides" (Rules 4b, 7e, 8).
   - **The abbreviation as typed** {OJS OPS}: at the address of "Odd
     Notes", the same request with `set={path of Odd Notes}:0` answers
     "OAI Error(s)", the "Error Code" "noRecordsMatch" and "No matching
     records in this repository" (Rule 7e).
   - **A section's deleted records by date** {OJS OPS}: at the address
     of "Odd Notes", the set of "Plus Notes" with `&from=` tomorrow's
     date written YYYY-MM-DD, and with `&until=` yesterday's date,
     answers "No matching records in this repository"; with `&from=`
     today's date it lists "Plus Tides" and the deleted record of "Lost
     Tides" (Rules 4b, 9, 9d).
   - **The journal's set**: open
     {journal address}/oai?verb=ListRecords&metadataPrefix=oai_dc&set=
     followed by the journal's path ({journal address} being the address
     of the journal's home page): it lists "Tidal Patterns", then "Hill
     Review", and each header's "Datestamp" reads today's date (Rules
     4b, 5, 6, 8).
   - **A section's set** {OJS OPS}: with `set={journal path}:ART` it
     lists "Tidal Patterns" alone; with `set={journal path}:REV`, "Hill
     Review" alone (Rule 8).
   - **A series' set** {OMP}: press "ListSets" at the top of the page:
     beside the press's own set, a block "Set" has the "setSpec"
     "{press path}:coast" (its "setName" is not read [OMP6](#omp6))
     (Rule 7b). Back on the press's set, the header of "Tidal Patterns"
     has one "setSpec" row, "{press path}:coast", and that of "Hill
     Review" one, the press's path (Rule 7d). With
     `set={press path}:coast` the list holds "Tidal Patterns" alone
     (Rule 8).
   - **A set the journal does not have**: with `set=nosuchset` it
     answers "noRecordsMatch", "No matching records in this repository";
     {OMP} so does `set={press path}:nosuch`, a series the press does
     not have (Rules 4b, 8).
   - **Another press's set** {OMP}: at the press's address,
     `set=publicknowledge`, the install's first press's path, answers
     "No matching records in this repository", and so does
     `set={press path}` at the first press's address,
     {site address}/index.php/publicknowledge/oai; at the site-wide
     address, `set=nosuchset` answers the same, and `set={press path}`
     lists "Tidal Patterns" and "Hill Review" (Rules 8, 16).
   - **`from`**: with the journal's set and `&from=` today's date
     written YYYY-MM-DD it lists both; with tomorrow's date, "No
     matching records in this repository" (Rules 4b, 9).
   - **`until`**: with the journal's set and `&until=` today's date it
     lists both; with yesterday's date, "No matching records in this
     repository" (Rules 4b, 9, 9c).
   - **The time of day**: note the later of the two headers'
     "Datestamp"s, written YYYY-MM-DDThh:mm:ssZ. With the journal's set
     and `&from=` that datestamp the list holds the records that bear it
     (both, when the two read the same); with `&from=` one second later,
     "No matching records in this repository". With `&until=` the
     earlier "Datestamp" the list holds the records that bear it; with
     `&until=` one second earlier, "No matching records in this
     repository" (Rules 4b, 9, 9a).
   - **Dates written wrong**: `from=26-09-2026` answers "badArgument",
     "Illegal from parameter"; `until=2026/09/26` answers
     "Illegal until parameter"; `from=2026-09-27&until=2026-09-26`
     answers "until parameter must be greater than or equal to from
     parameter"; `from=2026-09-26&until=2026-09-26T23:59:59Z` answers
     "until and from parameters must be of the same granularity" (Rule
     9; the table "Errors").
   - **Control**: with the journal's set and `from=2000-01-01` it lists
     both: only the way the dates were written was refused (Rule 9).
   - **A series' deleted record in the press's set** {OMP}: the Press
     Manager opens "Tidal Patterns" in its workflow and unpublishes it, as
     [Publish, schedule & versions](U49-publish-schedule-and-versions.md)
     scenario 3 does, then "Hill Review" the same way. The press's set, at
     the press's address and the site-wide one, lists both as deleted
     records under their identifiers, "This record has been deleted.",
     the header of "Tidal Patterns" with the "setSpec"
     "{press path}:coast" and that of "Hill Review" with the press's
     path; with `&from=` tomorrow's date, "No matching records in this
     repository" (Rules 4, 4b, 7d, 8, 9d). <sup>s</sup>

6. **A journal closed to visitors, or taken off the site** {OJS OMP OPS}

   Given: Site Administrator, Journal Manager, and a visitor, signed out,
   each in a browser of their own, on a scratch journal "Sea Letters" where
   the article "Tidal Patterns" is published (on a press with one available
   format, "PDF") and the article "Coral Reefs" is in Production, not yet
   published (on a press with one available format, "PDF"); and a second
   scratch journal, "Hill Notes", where "Users must be registered and log
   in to view the journal site." ("…the press site.", "…the server site.")
   is ticked on Settings ›
   Users & Roles › "Site Access Options" and the article "Mountain Air"
   is published.

   - **Sign-in required**: the visitor opens {address of Hill
     Notes}/oai?verb=Identify ({address of Hill Notes} being the address
     of its home page): the Login page opens in place of the answer; the
     same with `?verb=ListRecords&metadataPrefix=oai_dc` (Rule 18;
     Settings bullet 8).
   - **Before**: the visitor opens {address of Sea
     Letters}/oai?verb=ListRecords&metadataPrefix=oai_dc and notes the
     "OAI Identifier" of "Tidal Patterns"; at the site-wide address,
     {site address}/index.php/index/oai?verb=GetRecord&metadataPrefix=oai_dc&identifier=
     followed by that identifier shows its Dublin Core record.
   - **Taken off the site**: Site Administrator: open Administration ›
     Hosted Journals (Hosted Presses, Hosted Servers), open the "Edit"
     window of "Sea Letters", untick "Enable this journal to appear
     publicly on the site" ("…this press…", "…this preprint server…")
     and save. The visitor opens {address of Sea
     Letters}/oai?verb=Identify: the Login page opens in place of the
     answer (Rule 18; Settings bullet 10). The site-wide GetRecord of
     "Tidal Patterns" now shows "This record has been deleted." under
     the same "OAI Identifier" (Rule 16b).
   - **Published meanwhile**: Journal Manager: publish "Coral Reefs", as
     [Publish, schedule &
     versions](U49-publish-schedule-and-versions.md) scenario 1 does, then
     open {address of Sea
     Letters}/oai?verb=ListRecords&metadataPrefix=oai_dc in the same
     browser: signed in, the manager is answered, and the list holds one
     record, the deleted one of "Tidal Patterns", under the identifier
     noted; "Coral Reefs" has none (Rules 16b, 18).
   - **Back on the site**: Site Administrator: tick the box again and save.
     The site-wide GetRecord shows the Dublin Core record of "Tidal
     Patterns" again, under the same "OAI Identifier", and {address of Sea
     Letters}/oai?verb=Identify shows "Repository Name" "Sea Letters". The
     visitor reloads the journal's ListRecords: it lists "Tidal Patterns"
     and "Coral Reefs", and no deleted record (Rule 16b).
   - **Control**: before the untick, {address of Sea
     Letters}/oai?verb=Identify showed "Repository Name" "Sea Letters"
     (Rule 18). <sup>s</sup>

7. **"Enable OAI" withholds a journal's records** {OJS OPS}

   Given: Journal Manager, and a visitor, signed out, in a second
   browser, on a scratch journal "Sea Letters" where the articles "Tidal
   Patterns" and "Coral Reefs" are published.

   - **The field**: Journal Manager: open Settings › Distribution ›
     "Access": after "Publishing Mode" ("Posting Mode" on a preprint
     server) stands "Enable OAI", with "Provide metadata to third-party
     indexing services through the Open Archives Initiative." under it
     and "Enable" chosen (Fields, "Enable OAI").
   - **A deleted record first**: the visitor opens
     {journal address}/oai?verb=ListRecords&metadataPrefix=oai_dc
     ({journal address} being the address of the journal's home page)
     and notes the "OAI Identifier" of each article. Journal Manager:
     unpublish "Coral Reefs", as [Publish, schedule &
     versions](U49-publish-schedule-and-versions.md) scenario 3 does.
   - **"Disable"**: Journal Manager: choose "Disable" and press "Save":
     "Saved" shows. The visitor opens
     `…/oai?verb=GetRecord&metadataPrefix=oai_dc&identifier=` followed
     by the identifier of "Tidal Patterns", at the journal's address and
     at the site-wide address, {site address}/index.php/index/oai: both
     answer "No matching identifier in this repository", with no deleted
     record left for it; so does the
     journal's `…/oai?verb=ListMetadataFormats&identifier=` with it. The
     journal's Identify still shows "Repository Name" "Sea Letters", and
     its ListSets still names "Sea Letters" (Rule 17; Settings bullet 1).
   - **Deleted records stay**: the site-wide GetRecord of "Coral Reefs"
     shows "This record has been deleted." under its "OAI Identifier"; the
     journal's own ListRecords lists that deleted record alone, and its
     Identify's "Earliest Datestamp" reads that record's "Datestamp" (Rules
     17, 17a).
   - **"Enable" again**: Journal Manager: choose "Enable" and press
     "Save": "Saved" shows. The visitor reloads the journal's GetRecord of
     "Tidal Patterns": its Dublin Core record shows under the same "OAI
     Identifier" (Rule 17).
   - **Control**: before "Disable", the journal's GetRecord of "Tidal
     Patterns" showed its Dublin Core record (Rule 17). <sup>s</sup>

   A press has no "Enable OAI" [OMP2](#omp2), so it has no analogue.

8. **A journal's MARC and RFC1807 records** {OJS}

   Given: a visitor, signed out, on a scratch journal "Sea Letters" whose
   section "Articles" has "Research Article" in "Identify items published
   in this section as a(n)", where two articles of the Author Ada Author
   are published today in the published issue Vol. 1 No. 2 (2026), its
   "Date Published" 2026-02-20: "Tidal Patterns", with "The" in its
   "Prefix", the subtitle "A Study", the abstract "Tides follow the
   moon.", the discipline "Marine Science", the subject "Oceanography",
   the "Pages" "15-20", the copyright holder "Ada Author", the copyright
   year 2026, the license address
   "https://creativecommons.org/licenses/by/4.0" and a PDF galley; and
   "Loose Notes", whose one galley is a link to another site,
   "https://example.org/notes.pdf".

   - **The formats**: open
     {journal address}/oai?verb=ListMetadataFormats ({journal address}
     being the address of the journal's home page): the "metadataPrefix"
     "oai_marc", "marcxml" and "rfc1807" are listed beside "oai_dc" (Rule
     10).
   - **`marcxml`**: open
     `…/oai?verb=GetRecord&metadataPrefix=marcxml&identifier=` followed
     by the "OAI Identifier" of "Tidal Patterns", as ListRecords shows
     it: the page shows "Unknown Metadata Format" and the record's XML as
     text. By field number: 042 "dc"; 100 "Author, Ada"; 245 "The Tidal
     Patterns", without "A Study"; 260 "Sea Letters", then "2026-02-20
     00:00:00"; 520 "Tides follow the moon."; 540 "Copyright (c) 2026 Ada
     Author"; 546 "eng"; 653 "Marine Science", then "Oceanography"; 655
     "Research Article"; 786 "Sea Letters; Vol. 1 No. 2 (2026)"; 856
     "application/pdf" and the article page's address; no field 773, and
     "15-20" nowhere (Rule 12; the table "The MARC records"). Field 008 is
     not read [A15](#a15).
   - **`oai_marc`**: the same request with `metadataPrefix=oai_marc`
     carries the same fields with the same values, but for 786: in its
     place 773 has "Sea Letters;", then "Vol. 1 No. 2 (2026)" (the table
     "The MARC records").
   - **`rfc1807`**: the same request with `metadataPrefix=rfc1807` shows
     "Unknown Metadata Format" and the record's XML as text. Element by
     element: bib-version "v2"; id the article page's address; entry the
     header's "Datestamp"; organization "Sea Letters", then a second
     organization "Vol. 1 No. 2 (2026); 15-20"; title "The Tidal
     Patterns", without "A Study"; type "Research Article"; author "Author,
     Ada"; date today's date written YYYY-MM-DD; other_access "url:" and
     the article page's address; keyword "Oceanography"; language "en";
     abstract "Tides follow the moon." (Rule 12; the table "The RFC1807
     record").
   - **Its Dublin Core record**: the same request with
     `metadataPrefix=oai_dc`: "Title" reads "The Tidal Patterns: A Study";
     "Subject and Keywords" "Oceanography"; "Resource Type"
     "info:eu-repo/semantics/article", "Research Article" and
     "info:eu-repo/semantics/publishedVersion"; "Source" "Sea Letters;
     Vol. 1 No. 2 (2026); 15-20"; "Rights Management" "Copyright (c) 2026
     Ada Author" and "https://creativecommons.org/licenses/by/4.0" (the
     table "The Dublin Core record"; Settings bullets 11, 13).
   - **A galley that is a link**: the `oai_dc` record of "Loose Notes" has
     no "Format" row, and its "Source" reads "Sea Letters; Vol. 1 No. 2
     (2026)", with no third part. Its `marcxml` record's 856 holds an empty
     file type and the article page's address (the tables "The Dublin Core
     record" and "The MARC records").
   - **Control**: no record of either article names a discipline or subject
     "Array" (Rules 11, 12). <sup>s</sup>

9. **The JATS format and its window** {OJS}

   Given: Journal Manager, and a visitor, signed out, in a second
   browser, on a scratch journal "Sea Letters" whose "JATS Metadata
   Format" nobody has touched and whose section "Articles" has "Research
   Article" in "Identify items published in this section as a(n)"; three
   articles of the Author Ada Author, each published in the published issue
   Vol. 1 No. 2 (2026), which shows its volume, number and year: "Tidal
   Patterns", with the copyright holder "Ada Author", the copyright year
   2026, the license address
   "https://creativecommons.org/licenses/by/4.0", a PDF galley and a JATS
   file on its workflow's "JATS XML" page; "Marked Tides", with the
   abstract "Marks on the shore." and an XML galley whose component is
   "Article Text"; and "Side Tides", with an XML galley whose component is
   "Other"; and one JATS file, the same in the three articles, whose title
   is "A JATS fixture article", publisher "Public Knowledge Project",
   abstract "A short abstract of the JATS fixture.", body a section
   "Introduction" with the paragraph "The body text of the JATS fixture,
   one paragraph.", and back matter the reference "Author A. A cited work.
   Journal of Examples. 2020;1:1-2.".

   - **The plugin rows**: Journal Manager: open Settings › Website ›
     "Plugins" › "Installed Plugins": under "OAI Metadata Format
     Plugins", "DC Metadata Format", "MARC Metadata Format", "MARC21
     Metadata Format" and "RFC1807 Metadata Format" are ticked and their
     boxes cannot be pressed; "JATS Metadata Format" is unticked (Actors
     row 4; the table "The formats").
   - **Enabled**: tick "JATS Metadata Format". The visitor opens
     {journal address}/oai?verb=ListMetadataFormats ({journal address}
     being the address of the journal's home page): "jats" is listed
     beside "oai_dc", "oai_marc", "marcxml" and "rfc1807". Then
     `…/oai?verb=GetRecord&metadataPrefix=jats&identifier=` followed by
     the "OAI Identifier" of "Tidal Patterns": "Unknown Metadata Format"
     and a JATS document as text, carrying the language "en", the title
     "Tidal Patterns", the section "Articles", the article type "research
     article", the volume "1", the issue number "2", the collection year
     "2026", the article page's address and the PDF galley's download
     address, the copyright holder "Ada Author" and the license's address,
     and no email address of Ada Author (Rule 21; the JATS record).
   - **The "JATS XML" page's file is not used**: in that same document
     neither "The body text of the JATS fixture, one paragraph." nor the
     reference "A cited work" appears (Rule 22).
   - **An XML galley**: the same request for "Marked Tides": the
     document's body and back matter are the file's, "Introduction" and its
     paragraph, and the reference "A cited work"; so is its publisher,
     "Public Knowledge Project". Its title is the journal's, "Marked
     Tides", and its abstract "Marks on the shore."; neither "A JATS
     fixture article" nor "A short abstract of the JATS fixture." appears
     (Rules 22, 22a).
   - **An XML galley with the component "Other"**: the same request for
     "Side Tides": the document is not the file: its back matter is empty,
     without the reference "A cited work" (Rules 22, 22b).
   - **The window**: Journal Manager: press the arrow beside "JATS
     Metadata Format", then "Settings": a window titled "JATS Metadata
     Format" opens with "This plugin provides metadata to external
     services in the JATS XML format via the OAI-PMH interface. When used
     in conjunction with the JATS Template plugin, it can function even if
     JATS XML documents have not been uploaded into OJS.", a heading
     "Settings" with "Ignore uploaded JATS XML documents" unticked, and
     "Cancel" and "OK". Tick the box and press "OK": the window closes
     and "Your changes have been saved." shows (Fields; Side effects).
   - **Uploaded XML ignored**: the visitor reloads the `jats` record of
     "Marked Tides": its body is the XML galley's whole text run together
     in one paragraph, and its back matter is empty (Rules 22, 22b;
     Settings bullet 3).
   - **The template switched off**: Journal Manager: on "Installed
     Plugins", untick "JATS Template Plugin" under "Generic Plugins" and
     confirm. The visitor reloads the `jats` record of "Tidal Patterns":
     "cannotDisseminateFormat", "Cannot disseminate format (JATS XML not
     available)"; that of "Marked Tides" is refused with the same message;
     ListMetadataFormats still lists "jats" (Rule 21b; Settings bullet 4).
   - **The box unticked again**: Journal Manager: open the "JATS Metadata
     Format" "Settings" window, untick "Ignore uploaded JATS XML documents"
     and press "OK". The visitor reloads both: "Marked Tides" is served
     with its file's body and back matter again, and "Tidal Patterns" is
     still refused (Rules 21b, 22).
   - **Control**: before "JATS Metadata Format" was ticked,
     ListMetadataFormats listed no "jats", and the `jats` GetRecord of
     "Tidal Patterns" answered "The requested metadataPrefix is not
     supported by this repository" (Rules 10, 21). <sup>s</sup>

10. **A journal that sells subscriptions, and one that does not publish online** {OJS}

    Given: a visitor, signed out, on a scratch journal "Paid Letters"
    set to "The journal will require subscriptions to access some or all
    of its contents.", with "JATS Metadata Format" and "DRIVER" enabled,
    where the Author Ada Author's article "Open Tides" is published in the
    issue Vol. 1 No. 1 (2026), published as "Open access", and the same
    Author's articles "Closed Tides" and "Opened Tides" in the issue Vol. 1
    No. 2 (2026), published as "Subscription", "Opened Tides" marked "Open
    Access", each with a PDF galley; a second scratch journal, "Print
    Letters", set to "OJS will not be used to publish the journal's
    contents online.", with "DRIVER" enabled, where the same Author's
    article "Paper Tides" is published with a PDF galley; and, each signed
    in in a browser of their own, the Journal Manager of both journals, Ada
    Author, and a Reader of "Print Letters" with no subscription.

    - **The `driver` set**: open
      {address of Paid Letters}/oai?verb=ListSets ({address of Paid
      Letters} being the address of its home page): a block "Set" has
      the "setSpec" "driver" and the "setName" "Open Access DRIVERset"
      (Rule 23; Settings bullet 5).
    - **Its members**: open
      `…/oai?verb=ListRecords&metadataPrefix=oai_dc&set=driver`: it
      lists "Open Tides" and "Opened Tides", each header with a "setSpec"
      row "driver", and not "Closed Tides" (Rule 23; Settings bullet 7).
    - **Refused in `jats`**: open
      `…/oai?verb=GetRecord&metadataPrefix=jats&identifier=` followed by
      the "OAI Identifier" of "Closed Tides": "cannotDisseminateFormat",
      "Cannot disseminate format (unauthenticated access to JATS XML not
      allowed)"; the same for "Opened Tides".
      `…/oai?verb=ListIdentifiers&metadataPrefix=jats`
      lists the identifier of "Closed Tides" like the others (Rule 21a).
    - **Served in `jats`**: the `jats` GetRecord of "Open Tides" shows
      "Unknown Metadata Format" and its JATS document, titled "Open
      Tides", without Ada Author's email address (Rule 21a; the JATS
      record).
    - **The Journal Manager, signed in**: open the `jats` GetRecord of
      "Closed Tides": its JATS document shows, titled "Closed Tides", with
      Ada Author's email address; that of "Open Tides" has the email address
      too; and `…/oai?verb=ListRecords&metadataPrefix=jats` lists the three
      articles (Actors preamble; Rule 21a).
    - **The article's Author, signed in**: Ada Author: the `jats` GetRecord
      of "Closed Tides" is refused with the visitor's message (Actors
      preamble).
    - **Not published online**: at the address of "Print Letters", the
      `oai_dc` GetRecord of "Paper Tides" shows its Dublin Core record
      [A9](#a9), "Title" "Paper Tides", and neither "Resource Identifier"
      nor "Relation" carries the article page's or the galley's address;
      its `rfc1807` record has no "other_access" (Rule 11a; Settings bullet
      7).
    - **The same records, signed in**: the Journal Manager, then Ada Author:
      in that `oai_dc` record "Resource Identifier" carries the article
      page's address and "Relation" the galley's, and the `rfc1807` record
      has "other_access", "url:" and the article page's address. The Reader:
      both records are the visitor's, without them (Actors preamble; Rule
      11a).
    - **The `driver` set of a journal that does not publish online**: the
      visitor: the ListSets of "Print Letters" names "driver", and its
      `…/oai?verb=ListRecords&metadataPrefix=oai_dc&set=driver` answers "No
      matching records in this repository" (Rule 23).
    - **A member unpublished**: Journal Manager: on "Paid Letters",
      unpublish "Open Tides", as [Publish, schedule &
      versions](U49-publish-schedule-and-versions.md) scenario 3 does. The
      visitor reloads the `driver` list of "Paid Letters": "Open Tides" is
      there as a deleted record, "This record has been deleted." under its
      header, which still has the "setSpec" row "driver", beside "Opened
      Tides"; the `driver` list of "Print Letters" still answers "No
      matching records in this repository" (Rule 23b).
    - **Control**: the `oai_dc` GetRecord of "Closed Tides" shows its
      Dublin Core record, "Title" "Closed Tides" (Rules 3, 21a).
      <sup>s</sup>

11. **One record whatever the versions** {OJS OMP OPS}

    Given: Journal Manager, and a visitor, signed out, in a second
    browser, on a scratch journal "Sea Letters", {OJS OPS} with DOIs on
    and the "DOI Prefix" "10.1234", {OPS} with "DOI Versioning" at "Yes,
    assign a unique DOI to every version of a preprint." (Settings ›
    Distribution › "DOIs"), where the article "Tidal Patterns" is published
    with a PDF galley (on a press with one available format, "PDF", holding
    a PDF file); and a second scratch journal, "Hill Notes", where the
    article "Mountain Air" is published (on a press with one available
    format, "PDF").

    - **One version, one record**: the visitor opens
      {journal address}/oai?verb=ListRecords&metadataPrefix=oai_dc
      ({journal address} being the address of the home page of "Sea
      Letters"): it lists one record, "Tidal Patterns", under
      "oai:{repository identifier}:article/{ID}", `{ID}` being the
      number the Dashboard lists the article under ("…:preprint/{ID}" on a
      preprint server; on a press "…:publicationFormat/" and a number).
      Note that identifier (Rule 20). Press "oai_dc" in its header: {OJS
      OPS} "Resource Identifier" carries the article page's address and a
      DOI beginning "10.1234/"; {OPS} note that DOI (the table "The Dublin
      Core record"; Settings bullet 6).
    - **Every address answers**: {journal address}/oai?verb=Identify
      shows "Request was of type Identify." and "Repository Name" "Sea
      Letters"; at the address of "Hill Notes", Identify shows
      "Repository Name" "Hill Notes" and ListRecords lists "Mountain
      Air"; {site address}/index.php/index/oai?verb=Identify, {site
      address} being the install's own address, shows "Request was of
      type Identify." (Rules 3, 16).
    - **A second version, not yet published**: Journal Manager: open "Tidal
      Patterns" in its workflow and create a new version, as [Publish,
      schedule & versions](U49-publish-schedule-and-versions.md) scenario 4
      does; on its "Title & Abstract" type " (revised)" at the end of
      "Title" and save. The visitor reloads the journal's ListRecords: it
      still lists one record, titled "Tidal Patterns", under the identifier
      noted (Rules 3, 20).
    - **The second version published** {OJS OPS}: Journal Manager: publish
      it, as that spec's scenario 5 does. The visitor reloads the
      journal's ListRecords: it still lists one record, under the
      identifier noted, now titled "Tidal Patterns (revised)";
      {journal address}/oai?verb=ListIdentifiers&metadataPrefix=oai_dc
      lists that one identifier. In the record "Relation" has the galley's
      address alone, and {OPS} "Resource Identifier" a DOI beginning
      "10.1234/" that is not the one noted: nothing names the version before
      (Rules 20, 20a, 20b).
    - **The second version published** {OMP}: Press Manager: publish it, as
      that spec's scenario 5 does. The visitor reloads the press's
      ListRecords: it lists "Tidal Patterns (revised)" under a new
      identifier, "oai:{repository identifier}:publicationFormat/" and
      another number, and the identifier noted as a deleted record, "This
      record has been deleted." (Rules 4a, 20a).
    - **The second version unpublished**: Journal Manager: unpublish it, as
      that spec's scenario 5 does. The visitor reloads the journal's
      ListRecords: the identifier noted has the record titled "Tidal
      Patterns" again; {OJS OPS} it is the only record, with no deleted one;
      {OMP} the second version's identifier is now the deleted record (Rules
      4a, 20a).
    - **Every address still answers**: the Identify of "Sea Letters",
      of "Hill Notes" and of the site-wide address each still shows
      "Request was of type Identify."; the ListRecords of "Hill Notes"
      still lists "Mountain Air"; and at the site-wide address, the
      GetRecord of the identifier noted shows its Dublin Core record,
      "Title" "Tidal Patterns" (Rules 15, 16).
    - **Control**: at the address of "Hill Notes", the GetRecord of the
      identifier noted answers "idDoesNotExist", "No matching identifier in
      this repository" (Rule 15). <sup>s</sup>

12. **A journal in two languages** {OJS OMP OPS}

    Given: a visitor, signed out, on a scratch journal whose languages are
    French, its primary language, and English, named "Lettres de mer" in
    French and "Sea Letters" in English, where an article submitted in
    English, "Tidal Patterns", with no French title, is published (on a
    press with one available format, "PDF"), {OJS OPS} with the copyright
    holder "Ada Author" and the copyright year 2026; {OJS} the journal's
    "License Terms" are "Partagez avec mention." in French and "Share with
    credit." in English.

    - **The journal's primary language**: in a browser whose preferred
      language is German, a language the journal does not have, open
      {journal address}/oai?verb=Identify ({journal address} being the
      address of the journal's home page): the browser lands on
      {journal address}/fr_CA/oai, "Base URL" and "Request URL" read that
      address, and "Repository Name" reads "Lettres de mer" (Rules 19, 19a).
    - **The browser's preferred language**: in a second browser, whose
      preferred language is English and that has opened no page of the
      journal, open the same address: it lands on
      {journal address}/en/oai, and "Repository Name" reads "Sea Letters"
      (Rules 19, 19a).
    - **The language last used**: in that second browser open the journal's
      home page in French, {journal address}/fr_CA, then
      {journal address}/oai?verb=Identify again: it now lands on
      {journal address}/fr_CA/oai (Rule 19a).
    - **The set names**: open {journal address}/fr_CA/oai?verb=ListSets:
      the block of the journal's own set has the "setName" "Lettres de mer";
      at {journal address}/en/oai?verb=ListSets it has "Sea Letters" (Rule
      19).
    - **The copyright line** {OJS OPS}: open
      `{journal address}/fr_CA/oai?verb=GetRecord&metadataPrefix=oai_dc&identifier=`
      followed by the "OAI Identifier" of "Tidal Patterns", as ListRecords
      shows it: "Rights Management" reads "© Ada Author 2026"; the same
      request at {journal address}/en/oai reads "Copyright (c) 2026 Ada
      Author" (Rule 19).
    - **The license terms** {OJS}: the same two requests with
      `metadataPrefix=rfc1807`: the element copyright reads "Partagez avec
      mention." at the French address and "Share with credit." at the
      English one (Rule 19; the table "The RFC1807 record").
    - **A title in the submission's language alone** {OJS}: the same
      request with `metadataPrefix=marcxml` at the French address: field 245
      reads "Tidal Patterns" (the table "The MARC records").
    - **Control**: in the second browser open the home page in French once
      more, then {journal address}/en/oai?verb=Identify: it answers at that
      address, with "Repository Name" "Sea Letters": the language in the
      address decides, not the one last used (Rule 19; Fields, "The two
      addresses"). <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - a list longer than one answer holds (more than 100 records), paged
    with "Resume" to its last part (Rule 13): only a harvester pages
    through a list; no editor, author or reviewer meets it in running
    the journal
  - {OJS} a harvester whose address belongs to an institution with a valid
    subscription, served a subscription issue's article in `jats` without
    the contributors' email addresses, and the `driver` set still leaving
    the article out (Rule 21a): only a subscribed library that harvests
    the JATS format meets it
  - a journal with more than one language whose section's
    "Abbreviation" is "0" in one language and a real one in another,
    the set taking the other language's name at both language addresses
    {OJS OPS} (Rule 7f)
  - a request sent by a form with a name or argument given twice,
    answered for the last one (Rule 2): only a faulty harvester sends it
- **Nothing new to test**:
  - {OJS} DOIs with a "DOI Prefix": the article's DOI in `marcxml`
    field 024 (Settings bullet 6)
  - the journal's texts typed on Settings › Journal: "Publisher" and the
    ISSNs in Identify and the records (Settings bullet 12)
  - {OJS} an issue unpublished or deleted, and a journal removed under
    Administration › Hosted Journals, leaving deleted records (Rule 4;
    Side effects)
  - {OMP} a format taken out of availability, a deleted record (Rule
    4a)
  - the type words and a section's name in a request read in French (Rule
    19): the same choice of language as scenario 12's journal name,
    copyright line and license terms
  - a signed-in browser at the address of a journal that requires visitors
    to sign in (Actors preamble; Rule 18): answered as scenario 6's Journal
    Manager is
  - {OJS} the other signed-in roles of the two lists that open the Actors
    section, in `jats` and on a journal that does not publish online: the
    same answers as scenario 10's Journal Manager, Author and Reader
  - {OJS} an issue past its open access date: served in `jats`, not a
    `driver` member (Rules 21a, 23)
  - {OJS} "Users must be registered and log in to view open access
    content." ticked, "DRIVER" leaving the journal's records out
    (Settings bullet 9; Rule 23)
  - the site-wide ListSets, followed through its parts, naming every
    journal enabled publicly with its sections (Rule 16)
  - {OJS OPS} a journal at "Disable" still named in the site-wide
    ListSets (Rule 16)
  - the site-wide lists giving every journal's deleted records together
    at the end (Rule 6)
  - an OAI address naming a journal the site does not have, answering
    "404 Not Found" (Rule 16a)
  - a section "Abbreviation" with an accent and a space, "É D" read as
    "ED" in the set (Rule 7a)
  - {OJS} the "JATS Metadata Format" window's "Close" asking before it
    drops a change (Fields, the JATS window)
  - {OPS} "DOI Versioning" at "No, all versions of a preprint should have
    the same DOI." (Settings bullet 6; Rule 20b): one record all the same,
    carrying its version's DOI, as in scenario 11
- **Register carries it**:
  - A3 (an impossible date or time accepted, alone or beside a real
    one; Rule 9b)
  - A4 (the last part's "There are more results." and its failing
    "Resume"; Rule 13)
  - A5 (the browser view of one record's formats; the table of the
    answer's parts)
  - A6, A8, A12, A14, A15 ("Supporting Agencies", "Rights" and "Source"
    reaching no record; the source line's empty part; the MARC schemas;
    a galley's language code; field 008's date and language; the Dublin
    Core and MARC tables; scenario 8 passes A15)
  - A7 {OJS} ("Peer-reviewed Article" only for a section never saved in
    its window; the Dublin Core table)
  - A10 {OJS} (one refused article emptying a whole `jats` list; Rule
    21a)
  - A17 (a malformed identifier answered with a record; the table
    "Errors")
  - A18 {OMP OPS} (a datestamp from before the publishing, that no edit,
    new version or second publish moves; Rules 5, 5c)
  - A19 (the set left behind by a changed abbreviation or "Path", or by
    a deleted section or series; Rule 7c)
  - A21 {OJS OPS} (a section's French set identifier; Rule 19)
  - A23, A24 {OJS} (a `driver` member with no galley; a list of more
    than a hundred records that stops, and the set's "Resume" repeating
    records; Rules 23, 23a)
  - A28 {OJS OPS} (two sections with one set name, the set listing only
    the first's records; Rule 8)
  - A29 (a form sent to the plain address of a journal with more than
    one language; Rule 2a)
  - A30 {OJS} (a contributor added, a galley deleted, or the journal
    public again, with the old datestamp; Rules 5a, 5c)
  - A31 {OJS OPS} (a deleted record missing from the section's set in
    the other language; Rule 7f)
  - A32 {OJS} (an issue deleted, its articles leaving the `driver` set
    without notice; Rule 23b)
  - A33 {OJS OMP} (a removed journal's deleted records naming a set that
    lists nothing; Rule 4b)
  - OMP2 (a press with no "Enable OAI"; Rule 17)
  - OMP6 (a series with no prefix; Rule 7b)
  - OMP10 (a format's deleted record missing or lost; Rule 4c)
  - OMP11 (a deleted record for a format never published; Rule 4a)
  - OMP12 (the press last in ListSets, under an old name; Rule 7g)
  - OMP13 (a book's copyright line and license address in no record; the
    Dublin Core table)
  - OPS3 (a preprint server's "Identify items posted in this section as
    a(n)"; Settings bullet 11)
  - OPS4 (a removed preprint server leaving no deleted record; Side
    effects)
  - {OJS} an HTML galley's text in the body of a generated JATS document,
    its tags shown as text ([→ JATS & Body Text
    A7](U48-jats-and-body-text.md#a7); Rule 22b)
- **No seed**:
  - the install's configuration file: the interface switched off,
    another repository identifier, another number of records per answer
    (Settings bullet 14; Rule 24)
- **Owned by another feature**:
  - the roles kept out of the Settings pages, and so out of "Enable OAI"
    and the plugins (Actors preamble; *[Journal identity & about
    pages](U07-journal-identity-and-about-pages.md)*, scenario 2)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-28), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A3](#a3) | OAI-PMH lists accept a "from" or "until" date that is not in the calendar instead of refusing it | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A4](#a4) | The browser view of the last part of a long OAI-PMH list says "There are more results." and offers a "Resume" that is refused | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A5](#a5) | The browser view of one OAI-PMH record's formats reads "available from this archive" and has no links to that record | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A7](#a7) | Saving a journal section removes "Peer-reviewed Article" from its articles' OAI-PMH Dublin Core records {OJS} | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A8](#a8) | The OAI-PMH Dublin Core "Source" ends in "; " for every book {OMP} | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A10](#a10) | On a subscription journal, the OAI-PMH record list in JATS is refused whole when it holds one article that needs a subscription {OJS} | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A12](#a12) | A journal's MARC records in OAI-PMH do not follow the schemas they name, and software reading them misses the issue date, the ISSN or the affiliations {OJS} | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A15](#a15) | A journal's MARC records in OAI-PMH write the publication date in field 008 with "%" signs ("%26%09%30 %2026") {OJS} | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A17](#a17) | OAI-PMH GetRecord answers a malformed identifier with a record, not "Identifier is not in a valid format" | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A18](#a18) | A press's or preprint server's OAI record carries a datestamp from before it was published, and no edit, new version or second publish moves it {OMP OPS} | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A19](#a19) | An OAI set left behind by a changed section abbreviation or series path, or by a deleted section or series, is listed but lists nothing | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A23](#a23) | A journal's `driver` OAI set lists articles that have no galley {OJS} | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A24](#a24) | A journal's `driver` OAI list can stop after a hundred records, and a shorter one can offer "Resume" when complete {OJS} | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A28](#a28) | Two sections with the same OAI set name: asking for the set lists only the first section's records {OJS OPS} | 🐞 | minor | — |
| [A29](#a29) | A request sent by a form to the plain OAI address of a journal with more than one language is answered "Illegal OAI verb" | 🐞 | minor | — |
| [A30](#a30) | A journal article's OAI datestamp stays when a contributor is added, a galley is deleted or the journal returns to the public site {OJS} | 🐞 | user-visible | — |
| [A31](#a31) | On a journal with two languages, an unpublished article's deleted record is missing from its section's OAI set in the other language {OJS OPS} | 🐞 | user-visible | — |
| [A32](#a32) | Deleting an issue takes its articles out of the `driver` OAI set with no deleted record {OJS} | 🐞 | user-visible | — |
| [OMP6](#omp6) | A press's OAI-PMH set list names every series that has no prefix with a leading space | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [OMP10](#omp10) | A press's format can leave the OAI records with no deleted record, or lose the one it had | 🐞 | user-visible | — |
| [OMP11](#omp11) | A press lists a deleted record for a format that was never published | 🐞 | minor | — |
| [OMP12](#omp12) | While a book in no series has a deleted record, a press's ListSets gives the press last and under an old name | 🐞 | minor | — |
| [OPS4](#ops4) | Removing a preprint server leaves no deleted records for its posted preprints at the site-wide OAI address | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [A6](#a6) | "Supporting Agencies", "Rights" and "Source" reach no record | ❓ | minor | — |
| [A9](#a9) | A journal that does not publish online still hands out records, the MARC and RFC1807 ones with the article's address {OJS} | ❓ | minor | — |
| [A14](#a14) | "Language" writes a galley's language with an underscore {OJS OPS} | ❓ | minor | — |
| [A21](#a21) | A section has one set identifier per language {OJS OPS} | ❓ | minor | — |
| [A33](#a33) | A removed journal's or press's deleted records name a set that lists nothing {OJS OMP} | ❓ | minor | — |
| [OMP2](#omp2) | A press cannot withhold its records: it has no "Enable OAI" | ❓ | minor | — |
| [OMP13](#omp13) | A book's copyright line and license address are in no record | ❓ | minor | — |
| [OPS3](#ops3) | "Identify items posted in this section as a(n)" reaches no record | ❓ | minor | — |
| [OMP1](#omp1) | A press's record is a publication format, not a book | ✅ | invisible | — |

### All apps

<a id="a3"></a>
**A3 — OAI-PMH lists accept a "from" or "until" date that is not in the calendar instead of refusing it** · 🐞 · low.
A harvester whose ListRecords or ListIdentifiers request carries a
`from` or `until` date that is not in the calendar gets an answer
instead of the refusal "Illegal from parameter" or "Illegal until
parameter". With month 13 or hour 25 in `from`, the date is dropped and
every record is listed, as if no date had been given. With month 13 in
`until` alone, the answer is "No matching records in this repository",
whatever the records' dates; beside a real `from`, it is "until parameter
must be greater than or equal to from parameter". A day the month does
not have is accepted too: `from=2030-02-30` is answered like a real date
in 2030. A date written in the wrong shape, such as "30-02-2030", is
refused as it should be. Both requests do this on every install, with no
setup.
Basis: probe, 2026-12-28. <sup>f-a3</sup>
Report: refresh owed — the 3.5 drive of 2026-12-28 narrows the Summary's sentence on month 13 in `until`: alone it lists nothing, beside a real `from` it is refused with "until parameter must be greater than or equal to from parameter", and written with a time it is as if not given; day 32, day 00 and month 00 do the same, and minute 60 as hour 25 (`OAIUtils::UTCtoTimestamp()`, `OAI::extractDateParams()`) (2026-12-28)

<a id="a4"></a>
**A4 — The browser view of the last part of a long OAI-PMH list says "There are more results." and offers a "Resume" that is refused** · 🐞 · low.
A manager or developer who reads a journal's OAI-PMH address in a
browser and pages through a long list with "Resume" reaches the last
page of the list. That page still shows "There are more results." and a
"Resume" link, which answers "The requested resumptionToken is invalid
or has expired". Nothing is missing from the list: every record was
shown before that link. Harvesters, which read the XML, are not misled.
It shows on the last page of any list too long for one page: more than
100 records or sets (500 on the list of identifiers), or fewer records
or sets where the site administrator lowered the number per page.
Basis: probe, 2026-12-28. <sup>f-a4</sup>

<a id="a5"></a>
**A5 — The browser view of one OAI-PMH record's formats reads "available from this archive" and has no links to that record** · 🐞 · low.
A manager or developer who reads a journal's OAI-PMH address in a
browser sees a "formats" link beside each record of a list. Pressing it
should open a page that says which formats that record comes in, with a
link to the record in each. The page says "This is a list of metadata
formats available from this archive." instead. It is the same page as
the formats of the whole archive. The formats listed are the record's
own, but each links to the list of every record in that format, not to
the record. It happens for every record, with no setup. Harvesters,
which read the XML, are not affected.
Basis: probe, 2026-12-28. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — Three metadata items reach no record** · ❓ · minor.
An editor who fills "Supporting Agencies", "Rights" or "Source" on the
version's "Metadata" page expects harvesters to receive them, as they
receive "Coverage" and "Type". No format carries them: the Dublin Core
"Other Contributor" row, meant for supporting agencies, is never
written, no more than the RFC1807 "monitoring", and "Rights Management"
carries the copyright line and the license only.
Question: should the records carry these three items? Lean: 🐞 for
"Supporting Agencies", which the Dublin Core record still reads from a
field removed in 2019; ❓ for "Rights" and "Source".
Since: 2019-06-26 · Basis: probe, 2026-12-28. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — Saving a journal section removes "Peer-reviewed Article" from its articles' OAI-PMH Dublin Core records** {OJS} · 🐞 · low.
A journal section's edit form has a box "Identify items published in
this section as a(n)". While the box is empty, the OAI-PMH Dublin Core
record of each article in the section gives "Peer-reviewed Article" as a
resource type, beside "info:eu-repo/semantics/article" and
"info:eu-repo/semantics/publishedVersion". That holds only until someone
saves the form. From then on the records keep the two "info:eu-repo"
values and lose "Peer-reviewed Article", although the box is still
empty. A Journal Manager who opens a section and presses "Save", for any
reason, changes every record of the section and is not told. A section
created through the form never has the default. Only a section made with
a new journal, or imported, still gives it. This report takes the
default for an empty box as the intended behaviour and the loss on save
as the fault. The open `pkp/pkp-lib#10839` questions the default itself,
so the team's decision on that issue comes first: if the default goes,
the fix is to remove it everywhere, not to restore it.
Basis: probe, 2026-12-28. <sup>f-a7</sup>

<a id="a8"></a>
**A8 — The OAI-PMH Dublin Core "Source" ends in "; " for every book** {OMP} · 🐞 · low.
The "Source" of a book's Dublin Core record is meant to name the press
and, after a separator, what follows it. A book has neither an issue nor
pages, yet every record of a press reads "{press name}; ": the separator
stays with nothing after it. The name in the line is right; it is
malformed for whoever splits it at "; ". It shows on every press, with no
setup. A journal's line is complete, since every published article is in
an issue.
Basis: probe, 2026-12-28. <sup>f-a8</sup>

<a id="a9"></a>
**A9 — A journal that does not publish online still hands out records** {OJS} · ❓ · minor.
A journal set to "OJS will not be used to publish the journal's contents
online." refuses visitors on its article pages (a signed-out visitor is
sent to the Login page, a signed-in Reader reads "This journal does not
publish its content online."), yet its OAI address lists every
published article. A harvester's Dublin Core record drops the article's
and galleys' addresses (who still gets them: Actors); the MARC records
keep the article page's address in field 856 and the RFC1807 record in
its "id", which lead there.
Question: should such a journal hand out records at all, and if so,
should MARC and RFC1807 drop the address too? Lean: keep the records (the
journal may index work published elsewhere) and drop the address from
both.
Basis: probe, 2026-12-28. <sup>f-a9</sup>

<a id="a10"></a>
**A10 — On a subscription journal, the OAI-PMH record list in JATS is refused whole when it holds one article that needs a subscription** {OJS} · 🐞 · medium.
On a subscription journal with "JATS Metadata Format" on, a harvester
that asks for the list of records in `jats` gets one error, "Cannot
disseminate format (unauthenticated access to JATS XML not allowed)", as
soon as the list holds one article of a subscription issue. The articles
that need no subscription are lost with it. The list comes in parts of
100 records: the part that holds such an article is refused, and the
harvester cannot reach the parts after it. The right answer for a list
is a choice for the team: leave the restricted articles out of the
`jats` list, or list them with their metadata and without their text.
Today's answer is neither. The harvester can still get the open articles
one at a time, since ListIdentifiers lists every article and GetRecord
serves each open one. The plugin ships with OJS and is off by
default. The same records in Dublin Core are not affected.
Basis: probe, 2026-12-28. <sup>f-a10</sup>

<a id="a12"></a>
**A12 — A journal's MARC records in OAI-PMH do not follow the schemas they name, and software reading them misses the issue date, the ISSN or the affiliations** {OJS} · 🐞 · medium.
A harvester that checks a journal's `marcxml` records against the MARC21
schema they name finds every one invalid, and so does one that checks
the `oai_marc` records against theirs. Four things are wrong. `marcxml`
writes the element of the issue's date in field 260 as "dataField", where
the schema's name is "datafield". `oai_marc` writes each affiliation with
the attribute name of `marcxml`. `oai_marc` names the ISSN's subfield
"$a" where the schema's name is "a". Both write the indicators of the
ISSN field, and `marcxml` those of the DOI field, as "#", which neither
schema allows. Software that reads a record without checking it, and
takes the fields by element name, field number and subfield code, loses
nothing to the "#" indicators. It silently finds no field for the other
three: no issue date in `marcxml`, no ISSN and no affiliation in
`oai_marc`. Every article of every journal is affected, in both formats,
which are always on. The same records in Dublin Core are not affected.
Basis: probe, 2026-12-28. <sup>f-a12</sup>

<a id="a14"></a>
**A14 — "Language" writes a galley's language with an underscore** {OJS OPS} · ❓ · minor.
A record's "Language" lists each galley's language as its locale code,
such as "fr_CA", while the same record marks its French values "fr-CA".
A journal's RFC1807 record writes the submission's language the same way.
A harvester that matches language tags does not recognise "fr_CA".
Question: should "Language" carry a language tag ("fr-CA") instead?
Lean: 🐞; the record already writes the tag everywhere else.
Basis: probe, 2026-12-28. <sup>f-a14</sup>

<a id="a15"></a>
**A15 — A journal's MARC records in OAI-PMH write the publication date in field 008 with "%" signs ("%26%09%30 %2026")** {OJS} · 🐞 · medium.
A harvester reading MARC field 008 of a journal's article expects the
article's publication date as six digits, then the publication year,
such as "260930 2026" for 30 September 2026. Every `oai_marc` and
`marcxml` record carries "%26%09%30 %2026" in its place. On a server
whose time zone is east of UTC the day is also the one before:
"%26%09%29 %2026". Field 008 is read by position, and the four "%" signs
move everything after them. Software that takes the field by position
gets, without any error, "%26%09" as the date, "30 %" as the year and
blanks as the language code. In `marcxml` the quotation marks around the
value are characters of the field too, so everything stands one place
further on. The field also says "eng" whatever the article's language,
where field 546 of the same record has the right one. The same record in
Dublin Core carries the date correctly.
Basis: probe, 2026-12-28. <sup>f-a15</sup>
Report: refresh owed — the 3.5 drive of 2026-12-28 adds two faults of the same line of `plugins/oaiMetadataFormats/marc/templates/record.tpl` and `plugins/oaiMetadataFormats/marcxml/templates/record.tpl`: "eng" is typed there, so an article in French says "eng" in 008 and "fre" in 546; and in `marcxml` the quotation marks are part of the field, so the positions the Summary gives are one place further on (2026-12-28)

<a id="a17"></a>
**A17 — OAI-PMH GetRecord answers a malformed identifier with a record, not "Identifier is not in a valid format"** · 🐞 · low.
The OAI-PMH address of a journal, a press or a preprint server answers a
malformed record identifier as if it were well formed. Every identifier
of the app begins with a fixed start
(`oai:{repository identifier}:article/` on a journal,
`…:publicationFormat/` on a press, `…:preprint/` on a preprint server),
and the record's number follows it. An identifier with a number and then
anything else after the start, such as `…/2abc`, makes GetRecord answer
record 2. One with no number after the start, such as `…/abc`, makes it
answer "No matching identifier in this repository". For `…/2abc`,
ListMetadataFormats lists the formats of record 2. A harvester expects
"Identifier is not in a valid format" from GetRecord and "No matching
identifier in this repository" from ListMetadataFormats. A malformed
identifier reaches no record a well-formed one could not. It goes through
the same lookup, in the same journal, press or preprint server and among
published records only, and the record comes back under its own, correct
identifier. The harvester is only not told that its identifier was
malformed.
Basis: probe, 2026-12-28. <sup>f-a17</sup>

<a id="a18"></a>
**A18 — A press's or preprint server's OAI record carries a datestamp from before it was published, and no edit, new version or second publish moves it** {OMP OPS} · 🐞 · medium.
A harvester that asks for the records changed since its last visit
expects every item published, edited or published again since then. On a
press and a preprint server the datestamp is the submission's last change
before it was published, usually the moment it was submitted, and nothing
done afterwards moves it:

- Publishing: the harvester misses every book and preprint submitted
  before its last visit and published after it.
- A saved edit of the published version: one that holds the item never
  learns it was edited.
- A new version: a preprint server's list of changes stays empty, and a
  press's holds only the earlier version's formats, deleted, not the new
  ones, which carry the old datestamp.
- A second publishing after "Unpublish" ("Unpost"), and the return of the
  press or server to the public site: the item comes back with a
  datestamp older than its deleted record's, so one that took the deleted
  record never sees it come back.

Nothing tells the press, and no screen moves the datestamp. A journal's
datestamp moves when an article is published, edited or published again,
because a journal's records also take the date of the published version
(what does not move it: [A30](#a30)).
Basis: probe, 2026-12-28. <sup>f-a18</sup>
Report: refresh owed — the 3.5 drive of 2026-12-28 widens the reach beyond an edit and a second publish: a first publishing does not move the datestamp either, so an item submitted before a harvester's visit and published after it is missed (`PKP\submission\Repository::updateStatus()`, `publish()`; only `PKP\submission\Repository::add()` and `edit()` call `stampModified()`); nor does a new version, nor the press or server returning to the public site, which leaves a journal's datestamp where it was too (entry A30) (2026-12-28)

<a id="a19"></a>
**A19 — An OAI set left behind by a changed section abbreviation or series path, or by a deleted section or series, is listed but lists nothing** · 🐞 · medium.
When a section's "Abbreviation" is changed, the deleted records of
articles unpublished in it before the change can no longer be harvested
by section. ListSets names two sets for the section, the old identifier
and the new one. Asking for the old set answers "No matching records in
this repository", and the new set lists the section's published articles
without those deleted records. The same happens to the set of a section
that was deleted after its unpublished article was moved to another
section: ListSets still names it, and asking for it lists nothing. The
same happens when a section whose set was named by its number (Rule
7e) is given an abbreviation: its earlier deleted records stay under
"{journal path}:section-{section ID}", which ListSets names under the
section's title beside the new set and which lists nothing. All of
these show for ListRecords and ListIdentifiers, at the journal's address
and the site-wide one. A service that harvests by section keeps the
withdrawn article and is not told. The journal's own set and a list
without a set do carry the deleted records. On a press the same happens
when a series' "Path" is changed or the series is deleted.
Basis: probe, 2026-12-28. <sup>f-a19</sup>
Report: refresh owed — the 3.5 drive of 2026-12-28 walked a press, which the Summary has "behind another fault": a series whose "Path" was changed, or that was deleted, stays in ListSets and its set answers "No matching records in this repository" (`getSets()`, `getSetPressSeriesId()` in `classes/oai/omp/OAIDAO.php`); and a section whose set differs between two languages loses a deleted record the same way with nobody changing it, entry A31 (`OAIDAO::setSpec()`, `getSetJournalSectionId()`, `getSetServerSectionId()`) (2026-12-28)

<a id="a21"></a>
**A21 — A section has one set identifier per language** {OJS OPS} · ❓ · minor.
A harvester reading `…/fr_CA/oai` gets a section's set as
"{journal path}:ARTF" when its French "Abbreviation" is "ARTF", and
"{journal path}:ART" in English: one section, two set identifiers, and
each record's header follows the language of the request.
Question: should a set identifier follow the request's language? Lean:
🐞; a harvester that stored "…:ART" finds nothing under "…:ARTF", and
the plain address can send the same harvester to either (Rule 19a).
Basis: probe, 2026-12-28. <sup>f-a21</sup>

<a id="a23"></a>
**A23 — A journal's `driver` OAI set lists articles that have no galley** {OJS} · 🐞 · low.
A harvester asking a journal for its `driver` set expects only
open-access articles with full text. With the "DRIVER" plugin enabled,
an open-access article published with no galley is listed in the set
beside the articles that have one. Its record carries the set's name
wherever it is listed: in the journal's list without a set, in the
identifiers list and when asked for alone. When such an article is
unpublished, the deleted record it leaves is stored as belonging to the
set as well. The open-access half of the set's rule holds: an article
that readers must pay or sign in for stays out, with or without a
galley.
Basis: probe, 2026-12-28. <sup>f-a23</sup>

<a id="a24"></a>
**A24 — A journal's `driver` OAI list can stop after a hundred records, and a shorter one can offer "Resume" when complete** {OJS} · 🐞 · medium.
The "DRIVER" plugin adds the set `driver` to a journal's OAI address. A
harvester that lists the records of that set on a journal with more than
a hundred records (500 for ListIdentifiers) gets those of the first
hundred and no "Resume", unless two or more of that hundred are outside
the set (an article that is not open access, or a deleted record made
while the plugin was off): the other records are never listed. With two
or more outside, "Resume" goes on, and gives some records twice. A
shorter list goes wrong the other way once two or more of the journal's
records are outside the set. The answer then says "There are more
results." when it holds every member. "Resume" returns records the
harvester already has when a member follows in the journal's list, and
the error "No matching records in this repository" when none does. Both
come from one cause: the plugin takes one part of the journal's whole
list and only then drops the records outside the set, and it counts what
remains one too low.
Basis: probe, 2026-12-28; the cause: code. <sup>f-a24</sup>
Report: refresh owed — the 3.5 drive of 2026-12-28 gives the first hundred's early end a condition: it happens only while fewer than two of those hundred are outside the set; with three closed articles first and 105 open ones, "Resume" went on and repeated records (`DRIVERDAO::getDRIVERRecordsOrIdentifiers()`); and one record outside the set gives no false "Resume" on 3.5, two do, where the Summary says "a record outside the set" (2026-12-28)

<a id="a28"></a>
**A28 — Two sections with the same OAI set name: asking for the set lists only the first section's records** {OJS OPS} · 🐞 · minor.
A harvester asking for a section's set expects that section's records.
When two sections give the same set name, because their "Abbreviation"
is typed the same ("ART" twice) or because one is typed as the name
the other's set takes from its number (such as "section-33", Rule 7e),
ListSets names the set twice, once under each section's title, and each
section's records name it in their headers. Asking for that set lists only the records of the section
ListSets names first. The other section's records are harvested by no
section set; only the journal's set and a list without a set carry
them. Nothing on the section window stops two sections from sharing an
abbreviation ([Sections](U17-sections.md)).
Basis: probe, 2026-12-28. <sup>f-a28</sup>

<a id="a29"></a>
**A29 — A request sent by a form to the plain OAI address of a journal with more than one language is answered "Illegal OAI verb"** · 🐞 · minor.
A harvester may send its request as a form (Rule 2). At the plain address
of a journal with more than one language, or of such a site, it expects
the answer the same request gets in the address. It gets "Illegal OAI
verb": the request is sent on to the address with a language in it, and
what the form held is lost. The same form sent to
`{journal address}/en/oai`, or to a journal with one language, is
answered.
Basis: probe, 2026-12-28. <sup>f-a29</sup>

<a id="a30"></a>
**A30 — A journal article's OAI datestamp stays when a contributor is added, a galley is deleted or the journal returns to the public site** {OJS} · 🐞 · user-visible.
A harvester that asks for what changed since its last visit expects every
record that reads differently. A contributor added to the published
version, or a galley deleted from it, changes the record and not its
datestamp, so the harvester keeps the old one. The records of a journal
unticked under "Enable this journal to appear publicly on the site" and
ticked again return with their earlier datestamp, older than their
deleted records': a harvester that took the deleted records never sees
the articles come back. A save on the version's "Title & Abstract" page
moves the datestamp.
Basis: probe, 2026-12-28. <sup>f-a30</sup>

<a id="a31"></a>
**A31 — On a journal with two languages, an unpublished article's deleted record is missing from its section's OAI set in the other language** {OJS OPS} · 🐞 · user-visible.
A section whose set differs between English and French (Rule 7f) is
expected to list its deleted records in both. An article unpublished on
English screens stays in the section's English set for good. ListSets at
`…/fr_CA/oai` then names the section twice: the English set answers "No
matching records in this repository", and the French one leaves the
deleted record out, although nobody changed or deleted the section. An
article unpublished on French screens is missing from the section's set
at `…/en/oai` in the same way. A harvester of the section's set keeps the
withdrawn article. The journal's own set lists the deleted record at
both addresses.
Basis: probe, 2026-12-28. <sup>f-a31</sup>

<a id="a32"></a>
**A32 — Deleting an issue takes its articles out of the `driver` OAI set with no deleted record** {OJS} · 🐞 · user-visible.
With the "DRIVER" plugin enabled, a Journal Manager deletes a published
issue. The screen reports it as deleted, but the deleted records its
articles leave do not name "driver", so a harvester of the set is never
told and keeps the articles. An unpublished article, or one whose issue
is unpublished, stays in the set as deleted. The journal's own list
carries the deleted records.
Basis: probe, 2026-12-28. <sup>f-a32</sup>

<a id="a33"></a>
**A33 — A removed journal's or press's deleted records name a set that lists nothing** {OJS OMP} · ❓ · minor.
After a journal or press is removed under Administration › Hosted
Journals, the site-wide lists and GetRecord give its deleted records under
its `setSpec`. ListSets no longer names that set, and asking for it
answers "No matching records in this repository".
Question: should the set stay? Lean: yes, while deleted records name it;
a harvester of that set alone is not told that they are gone.
Basis: probe, 2026-12-28. <sup>f-a33</sup>

### OMP

<a id="omp1"></a>
**OMP1 — A press's record is a publication format** · ✅ · invisible.
A press hands out one record per publication format of a published book
made available to readers, identified as "publicationFormat/{number}",
and a book with no such format has none; a journal and a preprint server
hand out one record per article or preprint.
Basis: probe, 2026-12-28. <sup>f-omp1</sup>

<a id="omp2"></a>
**OMP2 — A press has no "Enable OAI"** · ❓ · minor.
A Press Manager who does not want the press harvested finds no "Enable
OAI" (a press's Distribution settings have no "Access" tab); the press's
records are always handed out.
Question: should a press get the switch a journal and a preprint server
have? Lean: yes; the switch was added for the other two apps only.
Basis: probe, 2026-12-28. <sup>f-omp2</sup>

<a id="omp6"></a>
**OMP6 — A press's OAI-PMH set list names every series that has no prefix with a leading space** · 🐞 · low.
A harvester reading a press's ListSets expects each series named by its
title. A series with no "Prefix" is named " Library & Information
Studies", with a leading space. Opened in a web browser, the same list
shows the name without the space. In OAI-PMH the space is in the set
list only: a record names its set by identifier, which is right. The
default dataset's five series have no prefix, so all five are named this
way.
Basis: probe, 2026-12-28. <sup>f-omp6</sup>

<a id="omp10"></a>
**OMP10 — A press's format can leave the OAI records with no deleted record, or lose the one it had** · 🐞 · user-visible.
A press declares its "Deleted Record Policy" as "persistent", so a
harvester expects a deleted record for every format that is gone, and
expects it to stay. In four cases GetRecord answers "No matching
identifier in this repository" instead:

- A format made "Not Available" leaves a deleted record. When its book is
  then unpublished, or the press is no longer enabled publicly, that
  record is gone, also once the book or the press is back.
- An unpublished book published again with a "Date Published" in the
  future reads "Scheduled", is still not public, and its formats have
  lost their deleted records.
- Once a press is unticked and ticked again under "Enable this press to
  appear publicly on the site", the formats of its books' earlier
  versions have lost theirs, although newer ones still replace them.
- "Delete" on a format's row, offered while the book is published, takes
  the record away and leaves no deleted record.

A harvester that had not yet read the deletion never does, and keeps the
record of a format that no longer exists.
Basis: probe, 2026-12-28. <sup>f-omp10</sup>

<a id="omp11"></a>
**OMP11 — A press lists a deleted record for a format that was never published** · 🐞 · minor.
A press that sets a format "Not Available" in a book never published, or
in a new version not yet published, should hand out nothing about it.
Harvesters get a deleted record for an identifier they were never given,
at the press's address and the site-wide one. A new version's goes once
that version is published.
Basis: probe, 2026-12-28. <sup>f-omp11</sup>

<a id="omp12"></a>
**OMP12 — While a book in no series has a deleted record, a press's ListSets gives the press last and under an old name** · 🐞 · minor.
ListSets should name the press first, by its present name. While a book in
no series has a deleted record, the press comes after its series, under
the name it had when a book was unpublished: a press renamed on
"Masthead" keeps its old name there while Identify gives the new one, and
on a press in English and French the name stays in the language of the
screens the book was unpublished on. Once the last such book is published
again the press is first again, under its present name. Asking for the
press's set is not affected.
Basis: probe, 2026-12-28. <sup>f-omp12</sup>

<a id="omp13"></a>
**OMP13 — A book's copyright line and license address are in no record** · ❓ · minor.
A press has the same "License" settings as a journal, yet no record
carries a book's copyright line or license address: "Rights Management"
holds the format's sales rights alone.
Question: should a press's records carry them? Lean: yes, as a journal's
and a preprint server's do.
Basis: probe, 2026-12-28. <sup>f-omp13</sup>

### OPS

<a id="ops3"></a>
**OPS3 — The section type reaches no record** · ❓ · minor.
A Preprint Server Manager fills a section's "Identify items posted in
this section as a(n)" expecting its preprints to be typed that way, as a
journal's articles are. No record or page uses it: every preprint is
typed "info:eu-repo/semantics/preprint".
Question: should the box be removed from a preprint server's section
window, or reach the records? Lean: remove it; the server's records
dropped it on purpose in 2019.
Since: 2019-11-21 · Basis: probe, 2026-12-28. <sup>f-ops3</sup>

<a id="ops4"></a>
**OPS4 — Removing a preprint server leaves no deleted records for its posted preprints at the site-wide OAI address** · 🐞 · medium.
A Site Administrator removes a preprint server under Administration ›
Hosted Servers. The installation's Identify answer declares its "Deleted
Record Policy" as "persistent", so a harvester of the site-wide OAI
address expects each posted preprint of that server to come back as a
deleted record, as a removed journal's or press's records do. Instead
GetRecord answers "No matching identifier in this repository", and
ListRecords and ListIdentifiers no longer name the preprints. The
removed server's own OAI address is gone with it, so the site-wide
address is the only place its deleted records could be read. It was
checked on an installation that keeps another preprint server; removing
an installation's only server was not checked.
Basis: probe, 2026-12-28. <sup>f-ops4</sup>

### Retired

<a id="a1"></a>
**A1 — A journal's own OAI address leaves out its deleted records and lists the first journal's instead** {OJS OMP} · ✅ · retired. Fixed upstream (pkp/pkp-lib#13566).

<a id="a2"></a>
**A2 — OAI-PMH lists ignore the time of day in "from" and "until" and return the whole day's records** · ✅ · retired. Fixed by pkp/ojs#6265, pkp/omp#2666, pkp/ops#1593 (pkp/pkp-lib#13903).

<a id="a11"></a>
**A11 — An article in no issue, once unpublished, has no deleted record in the journal's `driver` OAI set** {OJS} · ✅ · retired. Not on this version.

<a id="a13"></a>
**A13 — A journal's MARC records read in French carry an untranslated key for the version** {OJS} · ✅ · retired. Not on this version.

<a id="a16"></a>
**A16 — An OAI-PMH request that gives an argument twice gets a server error instead of the refusal message** · ✅ · retired. Not on this version.

<a id="a20"></a>
**A20 — Asked for a section's set, OAI lists return its deleted records whatever "from" and "until" say** {OJS OPS} · ✅ · retired. Fixed by pkp/ojs#6265 and pkp/ops#1593 (pkp/pkp-lib#13903).

<a id="a22"></a>
**A22 — Once one journal sets "DOI Versioning" to "Yes", every journal's OAI-PMH requests answer a server error** {OJS} · ✅ · retired. Not on this version.

<a id="a25"></a>
**A25 — Other journals' `driver` OAI sets may list journal 1's deleted records** {OJS} · ✅ · retired. Fixed upstream (pkp/pkp-lib#13566).

<a id="a26"></a>
**A26 — On MySQL and MariaDB, OAI-PMH harvests by date never list an article published in no issue** {OJS} · ✅ · retired. Not on this version.

<a id="a27"></a>
**A27 — An earlier version's OAI record gives the article's address, which shows the current version** {OJS} · ✅ · retired. Not on this version.

<a id="omp3"></a>
**OMP3 — Asked for a set it does not have, a press's OAI-PMH address lists every record of the press, or of every press** · ✅ · retired. Fixed by pkp/omp#2666 (pkp/pkp-lib#13903).

<a id="omp4"></a>
**OMP4 — A press's OAI-PMH record lists answered a server error once one book was published without an abstract** · ✅ · retired. Not on this version.

<a id="omp5"></a>
**OMP5 — An address with no press answers as the whole site** · ✅ · retired. Overturned: not a bug.

<a id="omp7"></a>
**OMP7 — A new version changes a book's format identifiers** · ✅ · retired. Overturned: not a bug.

<a id="omp8"></a>
**OMP8 — A published book returned to the workflow leaves the press's OAI records with no deleted record** · ✅ · retired. Not on this version.

<a id="omp9"></a>
**OMP9 — A press's OAI-PMH set leaves out the deleted records of unpublished books that were in a series** · ✅ · retired. Fixed by pkp/omp#2666 (pkp/pkp-lib#13903).

<a id="ops1"></a>
**OPS1 — A preprint server's OAI-PMH lists answer a server error whenever the harvester gives an "until" date** · ✅ · retired. Fixed by pkp/ops#1593 (pkp/pkp-lib#13903).

<a id="ops2"></a>
**OPS2 — One preprint without an abstract made the server's record lists fail** · ✅ · retired. Not on this version.

<a id="ops5"></a>
**OPS5 — A posted preprint returned to the workflow is reported to harvesters as deleted** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code read 2026-12-28 at the version's checkouts: ojs `f773b2bdae`, omp `2b54ca0344`, ops `a01504111a`, each with lib/pkp `f8d3de8bd3`; `plugins/oaiMetadataFormats/oaiJats` at `bd9c497fc0`, `plugins/generic/jatsTemplate` at `fc51429cd4`. Every line of this spec that a screen or an answer can show was driven on 2026-12-28 at those commits, two runs per app on scratch contexts, PostgreSQL; the `td` notes, q23 and the `f-` notes give those readings (kept scripts: `lines/stable-3_5_0/shared/playwright/checks/U19-stable-3_5_0/K1/k1.js` to `K6/k6.js`). A drive dated before 2026-12-28 was made on the apps' development branch unless the note names a commit of this version, and is cited only where this version does the same. The issue reports the `f-` notes link were each checked on this version too (their "Affects" lines, 2026-10-01).

<a id="fn-a"></a>
**a** — Entry: `pages/oai/index.php` (op `index` only) → `APP\pages\oai\OAIHandler::index()` in each app, which loads the `oaiMetadataFormats` plugin category and runs `JournalOAI` (OJS), `PressOAI` (OMP) or `ServerOAI` (OPS), all `extends PKP\oai\OAI`, with `new OAIConfig($request->url(null, 'oai'), Config::getVar('oai', 'repository_id'))`. No template, menu or email links the address: the only other producers of the URL are `PKPInstall` (writes `[oai] repository_id`) and `VersionCheck` (sends the site's OAI URL to PKP's version check). `OAI::response()` sends `Content-Type: text/xml` with `<?xml-stylesheet type="text/xsl" href="{base}/lib/pkp/xml/oai2.xsl"?>`; `lib/pkp/xml/oai2.xsl` (Christopher Gutteridge's EPrints XSLT, v1.1) builds the browser view: title/heading "OAI 2.0 Request Results", template `quicklinks` (Identify, ListRecords and ListIdentifiers with `metadataPrefix=oai_dc`, ListSets, ListMetadataFormats), the intro paragraph, the "Datestamp of response" / "Request URL" table (`oai:request` text is the base URL; the arguments are attributes), "OAI Error(s)" / "Request was of type …", the per-answer templates quoted in the Fields tables, and the footer "About the XSLT". Records: `oai:record` → "OAI Record: {identifier}", `oai:header` → "OAI Record Header" with the `oai_dc` and `formats` links, `@status='deleted'` → "This record has been deleted.", `oai:setSpec` → "setSpec" with "Identifiers" / "Records"; `oai_dc:dc` → "Dublin Core Metadata (oai_dc)" with the row labels of the Dublin Core table (`dc:relation` longer than 50 characters shows as a "URL" link and "URL not shown as it is very long."); any other metadata → "Unknown Metadata Format" and the XML as text. The U19 screen notes record that the Playwright kit's motion helper logs "Cannot read properties of null (reading 'appendChild')" on these XSLT pages (the kit's own error) and that the raw XML is best read through a request, not the rendered page. Formats per app: OJS `plugins/oaiMetadataFormats/{dc,marc,marcxml,oaiJats}`, OMP and OPS `plugins/oaiMetadataFormats/dc` only. Live-probed 2026-09-26 (Purpose; Rule 1; the browser view), all three apps: no `a`, `link` or `meta` element of the context's home, About, Contact, Submissions, an item page, the archive, search, the site's home, or the Journal Manager's Dashboard and Distribution pages points at the address; the view's strings, links and blocks read as the Fields section quotes them, each top link opening its request; each "Set" block links "Identifiers" and "Records" to `?verb=ListIdentifiers|ListRecords&metadataPrefix=oai_dc&set=…`; "formats" on a header opens ListMetadataFormats with the identifier (A5).

<a id="fn-b"></a>
**b** — Access. OJS and OPS `OAIHandler.php` call `PKPSessionGuard::disableSession()` at file load and override `validate()` (not calling the parent) and `requireSSL()` (false); they do not override `authorize()`, so `PKPHandler::authorize()` adds `RestrictedSiteAccessPolicy` (applies when the context's `restrictSiteAccess` is set; permits when `Validation::isLoggedIn()` or the page is a login exemption: `user`, `login`, `help`, `header`, `sidebar`, `payment`, `invitation`, not `oai`) and, only when the session is enabled, `UserRolesRequiredPolicy`. On denial `PKPPageRouter::handleAuthorizationFailure()` redirects to Login when `$request->getUser()` is empty. `PKPPageRouter::route()` sends a signed-out request for a context that is not enabled to `login` (checked only while the session is enabled, which is before the OAI handler's file is loaded). OJS and OPS `validate()` also decode an `Authorization: Bearer` API key into `setApiToken()`, after the access decision; nothing the OAI interface serves depends on it (UNASSIGNED item 36). OMP `OAIHandler` also calls `PKPSessionGuard::disableSession()` at file load, overrides `authorize()` to call the parent and then return false when `[oai] oai` is off, and has no `validate()` override. On all three apps the session is still read on this page, so a signed-in browser is answered as signed in (Rule 18), and `jats` sees its user (note h). Settings access: `CanAccessSettingsPolicy` ([→ settings access](U07-journal-identity-and-about-pages.md#settings-access)). "Enable this journal to appear publicly on the site": `ContextService::edit()` (OJS, OMP, OPS) inserts tombstones for every published submission when `enabled` goes off and deletes them when it comes back (note n). Live-probed 2026-09-26 (Actors preamble, rows 1–3; Rule 18): note q1.

<a id="fn-c"></a>
**c** — `OAI::__construct()` reads the parameters from `HTTP_RAW_POST_DATA`, else the raw `QUERY_STRING` through `OAIUtils::parseStr()` (a repeated key becomes an array), else `$_GET`/`$_POST`, then `OAIUtils::prepInput()` (`urldecode`). `OAI::execute()` switches on `verb` exactly (`GetRecord`, `Identify`, `ListIdentifiers`, `ListMetadataFormats`, `ListRecords`, `ListSets`), else `error('badVerb', 'Illegal OAI verb')`. `checkParams($required, $optional)`: `verb` plus the required ones must exist and be single; optional ones single; any other key is `"{k} is an illegal parameter"`. With `resumptionToken`, `checkParams(['resumptionToken'])` runs first, so any other argument is illegal. `OAIConfig`: `granularity` 'YYYY-MM-DDThh:mm:ssZ', `tokenLifetime` 86400, `maxIdentifiers` 500, `maxRecords` from `[oai] oai_max_records` (100 when unset), `maxSets` 50 (only its non-zero value is used; `listSets()` pages by `maxRecords`). Live-probed 2026-09-26 (the two addresses, the six requests; Rule 2), all three apps: every request and argument answered as the tables give them; a form sent by POST answered as the address does; `verb=identify` answered "Illegal OAI verb" and `metadataprefix=oai_dc` "Missing metadataPrefix parameter"; ListRecords held 100 records per answer at the site-wide address, ListIdentifiers 500 on OJS (OMP and OPS held fewer than 500 records in all); a context with more than one language, and the site, answered the plain address with a 302 to `…/en/oai`, a one-language scratch context at `…/oai` (note u). A repeated argument: `verb` given twice is an array, which `execute()` refuses as `badVerb`; any other argument given twice, `checkParams()` refuses by name (note m; td17). A form's repeated key reaches PHP's `$_POST` as its last value, so nothing is refused; and `PKPPageRouter::_setLocale()` answers the plain address with a redirect, on which a client sends the request again without the form's content (A29).

<a id="fn-d"></a>
**d** — `OAI::identify()` writes `repositoryName` (through `prepOutput`), `baseURL` (the config's `baseUrl`, `$request->url(null, 'oai')`), `protocolVersion` "2.0", `adminEmail`, `earliestDatestamp` (`OAIUtils::UTCDate()`, which prints the current time for 0), `deletedRecord` "persistent", `granularity`, `compression` gzip and deflate when zlib is loaded, an `oai-identifier` description (scheme "oai", `repositoryIdentifier`, delimiter ":", `sampleIdentifier`) and a `toolkit` description (title, author "Public Knowledge Project", version, URL). `JournalOAI::repositoryInfo()`: with a journal, `getLocalizedName()` and `getData('contactEmail')`; without, the site's `getLocalizedTitle()` and `getLocalizedContactEmail()`; sample `articleIdToIdentifier(1)`; toolkit "Open Journal Systems", `VersionDAO::getCurrentVersion()->getVersionString()`, "https://pkp.sfu.ca/ojs/". OMP `PressOAI::repositoryInfo()`: `publicationFormatIdToIdentifier(1)`, "Open Monograph Press", `getVersionString(false)`, "https://pkp.sfu.ca/omp/". OPS `ServerOAI::repositoryInfo()`: `preprintIdToIdentifier(1)`, "Open Preprint Systems", "https://pkp.sfu.ca/ops/". `PKPOAIDAO::getEarliestDatestamp()` orders the record query by `last_modified` and takes the first row's datestamp, or 0. Journal texts: `publisherInstitution` (OJS "Publisher"), `publisher` (OMP "Press Publisher Name"), `onlineIssn`, `printIssn`, `contactEmail` (U07 Fields). Live-probed 2026-09-26 (the Identify table; Settings bullet 12), all three apps: "2.0", "persistent", "YYYY-MM-DDThh:mm:ssZ", "Admin Email" the scratch context's principal contact email, the repository identifiers `ojs-test.localhost`, `omp-test.localhost` and `ops-test.localhost`, the three sample identifiers, the installed version and the three product addresses; `<compression>` gzip and deflate in the XML, neither word on the page; "Repository Name" in French at `…/fr_CA/oai`. "Earliest Datestamp": notes q8a, q18. Live-probed 2026-12-28, three apps, two runs: the same table; the software block also gave the author "Public Knowledge Project" and "pkp.contact@gmail.com"; the repository identifiers are this install's own (note t).

<a id="fn-e"></a>
**e** — Record selection. OJS `APP\oai\ojs\OAIDAO::_getRecordsRecordSetQuery()`: `submissions` inner-joined to their `current_publication_id` publication, its `issues` row, `sections` and `journals`; `i.published = 1`, `j.enabled = 1`, `a.status = STATUS_PUBLISHED`, journals whose `enableOai` setting is not `1` excluded (pkp/pkp-lib#6503); datestamp `GREATEST(a.last_modified, i.last_modified, p.last_modified)`, in the select and the date filters; a union with the tombstone query (note n); ordered by `journal_id, submission_id`. Every article is published in an issue (`APP\publication\Repository::validatePublish()`). OPS `APP\oai\ops\OAIDAO`: `a.status = STATUS_PUBLISHED`, `p.date_published` not null, `j.enabled = 1`, an inner join on `server_settings.enableOai = 1`; datestamp `a.last_modified`; ordered by `server_id, submission_id`. OMP `APP\oai\omp\OAIDAO`: `publication_formats` joined to the submission's current publication, `ms.status = STATUS_PUBLISHED`, `pf.is_available = 1`, `pub.date_published` not null, `p.enabled = 1`, no `enableOai`; datestamp `ms.last_modified`; ordered by `press_id, data_object_id`. Identifiers: `JournalOAI::articleIdToIdentifier()` "oai:{repositoryId}:article/{id}", `PressOAI` "…:publicationFormat/{id}", `ServerOAI` "…:preprint/{id}"; each app's `identifierTo…Id()` tests `strstr($identifier, $prefix)` and casts what is left with `(int)` (A17). `record()` / `identifierExists()` restrict the lookup to the current context, so a context's address does not answer another context's identifier. Live-probed 2026-09-26 (Rules 3, 3a, 3b, 5, 6, 15; the header table): notes q7, q9, q16.

<a id="fn-f"></a>
**f** — Dublin Core: `PKPOAIMetadataFormat_DC::toXml()` extracts `Dc11Schema` metadata through each app's adapter and writes one element per statement, `xml:lang` from the locale (`_` turned into `-`). OJS `plugins/metadata/dc11/filter/Dc11SchemaArticleAdapter::extractMetadataFromDataObject()` : `dc:title` `getFullTitles()` (prefix and title, ": ", subtitle; `PKPString::concatTitleFields`); `dc:creator` `getFullNames(false, true)` ("Family, Given") per author; `dc:subject` keywords then subjects, `pluck('name')`; `dc:description` the abstract (`stripAssocArray` strips tags); `dc:publisher` `publisherInstitution` else the journal's names; `dc:contributor` from `publication.sponsor` split on ";" (no such property in `schemas/publication.json`, A6); `dc:date` `datePublished` else the issue's; `dc:type` "info:eu-repo/semantics/article", the section's `identifyType` or `metadata.pkp.peerReviewed` "Peer-reviewed Article" under `Locale::getLocale()` (the default only while the stored value is null; a section saved in its window stores an empty string, A7), the publication `type`, "info:eu-repo/semantics/publishedVersion"; `dc:format` each galley's `getFileType()`; `dc:identifier` the `article/view/{bestId}` URL when `publishingMode != PUBLISHING_MODE_NONE` (or `IssueAction::subscribedUser()` of the request's user, true for a signed-in user who may preview the submission), then stored pub-ids (`pubIds` plugins plus `doi` when `areDoisEnabled()`; a "Publisher ID" stored as `pub-id::publisher-id` is not among them, and a DOI exists only once the journal has a "DOI Prefix"); `dc:source` "{journal name}; {issue identification}" plus "; {pages}" when set, per locale, then the ISSNs and the issue's pub-ids; `dc:language` the galleys' `locale` as stored, such as `fr_CA` (A14), and the publication's `locale`, unique; `dc:relation` each galley's `article/view/{bestId}/{galleyBestId}` URL (same condition), galley pub-ids; both URLs are built with a null context, so `PKPRouter::_urlGetBaseAndContext()` writes the request's context, "index" at the site-wide address, where MARC and RFC1807 pass the journal's path; `dc:coverage`; `dc:rights` `submission.copyrightStatement` "Copyright (c) {$copyrightYear} {$copyrightHolder}" when both are set, and `licenseUrl`. OPS `Dc11SchemaPreprintAdapter`: the same title, creators, subjects, description, publisher, contributor, date; `dc:type` "info:eu-repo/semantics/preprint" and "info:eu-repo/semantics/draft" only; `dc:identifier` the `preprint/view` URL always; relations when `publishingMode != NONE` (OPS stores no mode, U51 OPS1); addresses built with the server's path; no `dc:source`; `dc:publisher` reads `publisherInstitution` first, which a server's Settings never fill ("Sponsoring organization" on "Masthead" changes nothing). OMP `Dc11SchemaPublicationFormatAdapter`: `dc:publisher` `publisher` else the press's names; `dc:contributor` from `$monograph->getData('sponsor')` (a submission property that does not exist); `dc:type` `rt.metadata.pkp.dctype` "Book" (OMP `locale/en/locale.po`; no French text) under `Locale::getLocale()` plus `type`; `dc:format` the ONIX List 150 name of the format's `entryKey`, which ends with the code, such as "(DA)"; `dc:identifier` `catalog/book/{urlPath ?? id}`, the format's pub-ids, its DOI, its identification codes; `dc:relation` the publication's pub-ids and DOI, each format file's `catalog/view/{book}/{format}/{file}`; `dc:source` "{press name}; " plus "; {pages}"; `dc:language` `LocaleConversion::getIso3FromLocale()`; `dc:rights` the format's sales rights (`getNameForONIXCode()`); its `_addLocalizedElements()` casts the values to an array and writes empty ones too, where OJS's and OPS's skip them. Publishing mode none: `Journal::PUBLISHING_MODE_NONE` (2), U51 Rule 4. "Pages" is `IssueEntryForm` `pages` ("Pages", `editor.issues.pages`); no `articleNumber` is read. Live-probed 2026-09-26 (the Dublin Core table; Rules 11, 11a; Settings bullets 7, 11–13): note q13.

<a id="fn-g"></a>
**g** — MARC: `OAIMetadataFormat_MARC::toXml()` / `OAIMetadataFormat_MARC21::toXml()` assign the journal, article, current publication, issue, section, `subject` (disciplines then subjects in the publication's locale, else the journal's primary locale, `pluck('name')`), `abstract` (`PKPString::html2text`) and `language` (three letters). Templates `marc/templates/record.tpl` (`oai_marc`, `varfield`/`subfield label`) and `marcxml/templates/record.tpl` (MARC21 slim `datafield tag`/`subfield code`): 008 `datePublished|strtotime|date_format:"%y%m%d %Y"` inside literal quotes; 022 `ind1="#"`; 024 DOI (`marcxml` only); 042 "dc"; 245 `getLocalizedTitle($journal->getPrimaryLocale())`; 100 when one author else 720, `getFullName(false, true, $publicationLocale)`, affiliations `<subfield code="u">` (ROR else name) in both, URL and verified ORCID as `0`; 653; 520; 260 `$b` publisher, 260 `$c` issue `getDatePublished()`, written `<dataField …>` in `marcxml`; 655 `identifyType`; 856 `q` file types and `u` the article URL; `oai_marc` 773 `t` "{journal};" and `g` the issue identification; `marcxml` 786 `n` "{journal}; {issue identification}"; 546; 500 coverage; 540 copyright. No version, no previous version, no pages. A12's departures are the `dataField` element name and the `#` indicators of 022 and 024 (MARC21slim's indicator pattern is `[\da-z ]{1}`), and in `oai_marc` the affiliations' `code="u"` and 022's `label="$a"`. 008 keeps its `%` signs (A15). The "eng" of 008 is typed in both templates. Live-probed 2026-09-26 (the MARC table; Rule 12): notes q4, q14; 2026-12-28: note td10.

<a id="fn-h"></a>
**h** — JATS: `OAIMetadataFormatPlugin_JATS` ("JATS Metadata Format", `plugins.oaiMetadata.jats.displayName`; description "Structures metadata in a way that is consistent with the JATS XML format.") overrides `getCanEnable()`/`getCanDisable()` (true) and `getEnabled()`/`setEnabled()` on its own `enabled` setting for the request's context (the site's when there is none); `getActions()` adds `settings` ("Settings") only while enabled; `manage()` `verb=settings` runs `OAIJatsSettingsForm` (template `settingsForm.tpl`: `plugins.oaiMetadataFormats.oaiJats.description`, heading `…oaiJats.settings` "Settings", checkbox `forceJatsTemplate` "Ignore uploaded JATS XML documents", `fbvFormButtons`, `common.requiredField`), saving with `createTrivialNotification()` ("Your changes have been saved."). Prefix `jats`, schema `https://jats.nlm.nih.gov/publishing/0.4/xsd/JATS-journalpublishing0.xsd`. `OAIMetadataFormat_JATS::toXml()`: `IssueAction::subscriptionRequired()` without pre-publication access or a subscribed domain → `$oaiDao->oai->error('cannotDisseminateFormat', 'Cannot disseminate format (unauthenticated access to JATS XML not allowed)')` then `exit()` (A10); `findJats()` → null → the same with "(JATS XML not available)". `findJats()`: unless `forceJatsTemplate`, `isCandidateFile()` (mime type `application/xml` or `text/xml`, a genre of the category `GENRE_CATEGORY_DOCUMENT` ("File Metadata" "Document") that is neither dependent nor supplementary, which in `registry/genres.xml` is "Article Text" alone; an `article/front/article-meta` element) picks uploaded files: the galleys', and, only when none of them qualifies, the submission's production-ready ones; with `forceJatsTemplate` neither is looked at; the hook `OAIMetadataFormat_JATS::findJats` lets the "JATS Template Plugin" (`JatsTemplatePlugin::callbackFindJats()`, registered only while enabled) generate the document (`Article::convertOAIToXml()`) only when no candidate is left; otherwise the first candidate itself is loaded, a second one logged as a warning. `ArticleBody::create()` writes the first readable galley's text (HTML, then PDF, then others) into one `<p>`, `ArticleBack::create()` a `ref-list` of the publication's citations, or an empty `<back>`. `_mungeMetadata()` works on either document: `xml:lang`, `dtd-version` "1.1", `specific-use` "eps-0.1"; the `pub` date; the `collection` year, the issue's when `showYear`, else `date('%Y', …)`, which prints the "%"; `self-uri`; title group, keywords, abstracts, `article-id`, DOI, `article-categories` replaced; `volume`, `issue`, `issue-id` and `journal-id[publisher]` appended to an existing element's text; `permissions` only when the file has none; `contrib-group/contrib/email` removed without pre-publication access (`allowedIssuePrePublicationAccess($journal, $request->getUser())`), which a signed-in Journal Manager or Section Editor has (the other roles: note q23), since the page reads the session (note b). `issue-id` and `journal-id[publisher]` take the issue's ID and the journal's path. The PDF's text comes from the program that the configuration's `[search] index[application/pdf]` names, which a new install leaves out. Live-probed 2026-09-26 (the window; Rules 21, 21a; Settings bullet 2): notes q3, q5; 2026-12-28 (the JATS record; Rules 21 to 22b): notes td11, td12, q23.

<a id="fn-i"></a>
**i** — `plugins/generic/driver/DRIVERPlugin` ("DRIVER", `plugins.generic.driver.displayName`; description "The DRIVER plugin extends the OAI-PMH interface according to the DRIVER Guidelines 2.0, helping OJS journals to become DRIVER compliant."; no `settings.xml`, so off on a new journal). While enabled it hooks `OAIDAO::getJournalSets` (adds `new OAISet('driver', 'Open Access DRIVERset', '')`), `JournalOAI::records` / `::identifiers` (for `set=driver`, `DRIVERDAO::getDRIVERRecordsOrIdentifiers()`), `OAIDAO::_returnRecordFromRow` / `_returnIdentifierFromRow` (`addSet()`), and `ArticleTombstoneManager::insertArticleTombstone` (`insertDRIVERArticleTombstone()` stores a `driver` tombstone setting). `isDRIVERRecord()` / `isDRIVERArticle()`: open when `publishingMode == PUBLISHING_MODE_OPEN` (an absent mode reads as 0), or in subscription mode when the issue is open or the article's `accessStatus` is open; restricted when `restrictSiteAccess` or `restrictArticleAccess`; a member only when open and the publication has galleys, tested as `!empty($publication->getData('galleys'))` on a `LazyCollection`, which is never empty (A23); an issue past its open access date counts as `DRIVER_ACCESS_DELAYED`, not open. `getDRIVERRecordsOrIdentifiers()` runs the journal's own record query, deleted records included, walks up to `$limit` rows from the offset and keeps those whose sets include `driver`; `$total` counts the rows walked less one (`$count++ && $total++`; the offset's own loop adds nothing, since `ArrayIterator::next()` returns nothing), and `OAI` prints a token while the offset plus the members returned is below `$total`. So a hundred rows with 99 or 100 members end the list, and rows with two or more outside it print a token (A24). `isDRIVERArticle()` calls `Repo::issue()->get($publication->getData('issueId'))`, whose `int $id` refuses null: an article whose issue `deleteIssue()` has just emptied loses its `driver` tombstone setting, the hook's error being caught (Rule 23b). Live-probed 2026-09-26 (Rule 23; Settings bullets 5, 7–9): note q21; 2026-12-28: notes td13, td14.

<a id="fn-j"></a>
**j** — Sets. OJS `OAIDAO::getJournalSets()`: the journal (`JournalDAO::getAll(true)` site-wide), `setSpec($journal)` = path, name `getLocalizedName()`; each section `OAIDAO::setSpec($journal, $section)` = "{path}:" . `OAIUtils::toValidSetSpec($section->getLocalizedAbbrev())`, or "{path}:section-{id}" when that is '' (pkp/pkp-lib#13144: ojs `6e92d22ad3`, ops `be4e3f76fb`, 2026-12-16), name `getLocalizedTitle()`; `Section::getLocalizedAbbrev()` returns '' for none, and `getBestLocalizedData()` skips an `empty()` value, so "0" reads as none and falls back to another locale's abbreviation (Rule 7f); `ArticleTombstoneManager` and OPS `PreprintTombstoneManager` store the same `setSpec()` in a deleted record; tombstone sets not matching a live section (`DataObjectTombstoneDAO::getSets()`). `toValidSetSpec()`: `Any-Latin; Latin-ASCII; NFD; [:Nonspacing Mark:] Remove; NFC`, then removes `[^A-Za-z0-9\-_\.!~*'()]`. `getSetJournalSectionId()` returns `[0, 0]` for an unknown or foreign journal path; it compares each live section's `setSpec()` with the asked set and takes the first match in the collector's order (A28), and none matching gives section id 0; the query's `isset()` filters then match nothing. OPS `getServerSets()` / `getSetServerSectionId()` likewise. OMP `OAIDAO::getSets()` uses `PressDAO::getAll()` and series `setSpec` "{press path}:{series path}" (`getByPath()`); a book with no series has `series_id` null, so its record's set is the press path; `getSetPressSeriesId()` returns `[0, 0]` / series 0 for unknown values, which the query's `isset()` filters match to nothing (note l). `setOAIData()` puts one set, the section's, in every live record's header. Section fields: [Sections](U17-sections.md) (its Settings bullets 11, 12 and note td16: live-probed 2026-09-25, "each section was a harvesting set '{journal}:{abbreviation}' named by its title", the typed "Identify items…" appeared as an extra resource type on OJS). OMP names a series set by its prefix and title joined by a space (OMP6); the section `setSpec` reads the abbreviation in the request's locale (A21). A deleted section's set is listed from the tombstones, but `getSetJournalSectionId()` finds no live section by its abbreviation, so asking for it matches nothing (A19); a press's `getSets()` does the same with a series, and prints a press whose own set stands among its deleted records' sets from those records, last and by their stored name (OMP12). A deleted record's `set_spec` and `set_name` are written in the locale of the request that unpublished (A31). Live-probed 2026-12-28 (Rules 7 to 7g, 8; the header table; Settings bullet 11), three apps, two runs: the sets, their order and names as the rules give them; "ЖУ" saved as an abbreviation listed as "{path}:ZU", "É D" as "ED"; no PHP warning in the server's log when a series' set was asked for. Live-probed 2026-09-26 (Rules 7, 7a–7d, 8) and 2026-12-16 (Rules 7, 7a, 7c–7f, 8, 9, 9d): note q10.

<a id="fn-k"></a>
**k** — Paging: `listIdentifiers()` / `listRecords()` / `listSets()` return at most `maxIdentifiers` / `maxRecords` / `maxRecords` items; while `offset < total` they save a token (`PKPOAIDAO::insertToken()`, an md5 id, the offset and serialized parameters, `expire = time() + tokenLifetime`) and print `<resumptionToken expirationDate completeListSize cursor>`; the answer that completes a resumed list prints an empty `<resumptionToken completeListSize cursor/>`. `resumptionToken()` first deletes expired tokens (`clearTokens()`), then looks the token up; missing → `badResumptionToken`. The XSLT's `oai:resumptionToken` template prints "There are more results." and the "Resume" link for every token element, the empty one included (A4). Live-probed 2026-09-26 (Rule 13; A4): note q15.

<a id="fn-l"></a>
**l** — Dates: `OAI::extractDateParams()` → `OAIUtils::UTCtoTimestamp()`: `^\d\d\d\d-\d\d-\d\d$` or `^(…)T(\d\d:\d\d:\d\d)Z$`, then `strtotime("{date} UTC")`, returning "invalid" only for a non-matching string (a `false` from `strtotime` passes as `false`, A3; PHP rolls "2026-02-30" over); `from > until` and differing lengths are refused; a day-only `until` gets `+ 86399`. Each app's `OAIDAO::_getRecordsRecordSetQuery()` compares the datestamp's column with `>= date('Y-m-d H:i:s', $from)` and `< date('Y-m-d H:i:s', $until + 1)`, to the second, `until` taking in its own second whatever fraction of it the database holds, in the live and the deleted-records halves alike (`dot.date_deleted`), and puts the deleted records' `set_spec = $set OR set_spec LIKE '$set:%'` in brackets, so the dates bind a set's deleted records too, and a press's set holds its series' deleted records; the press and series are tested with `isset()`, so the 0 an unknown one resolves to (note j) matches nothing (pkp/pkp-lib#13903: ojs `779e32b9e9`, omp `e2fe5daaea`, ops `64e0b29a16`, 2026-12-21). Driven 2026-12-16 on the apps' development branch by the issue reports' kept walks and by scenario 5: a `from` one second after the newest record and an `until` one second before the oldest listed nothing, the exact second listed it; a section's set's deleted record followed the dates; OPS `until` listed the preprints; a press's set listed its series' deleted records; an unknown set or series listed nothing on a press. Live-probed 2026-09-26 (Rules 9, 9b, 9c): note q11; 2026-12-28 (Rules 9 to 9d): note f-a3 and, on dated records, the first and last second of a day and the exact second at both ends, live and deleted, with and without a set, at both addresses.

<a id="fn-m"></a>
**m** — `OAI::error($code, $message)`: for `badVerb` and `badArgument` the `<request>` element carries no attributes; for the others it repeats the request's parameters. "Multiple values are not allowed for the {argument} parameter": `OAIUtils::parseStr()` makes a repeated key an array, which the untyped `OAI::getParam()` hands on as it is: `checkParams()` refuses it by name, and `execute()` finds no request of that name. Messages as in the table, from `OAI.php` and `OAIMetadataFormat_JATS.php`. `listSets()` answers `noSetHierarchy` "This repository does not support sets" when no set exists, which a site with a journal never meets. `listMetadataFormats()` answers `noMetadataFormats` "No metadata formats are available" when no format plugin is enabled, which cannot happen (the DC format cannot be disabled). Live-probed 2026-09-26 (Errors; Rules 2, 14), all three apps, 35 refusals each: notes q15, q16.

<a id="fn-n"></a>
**n** — Deleted records (tombstones, `data_object_tombstones` with their set objects). OJS `APP\submission\Repository::updateStatus()`: when the submission leaves `STATUS_PUBLISHED`, `ArticleTombstoneManager::insertArticleTombstone()` writes one tombstone with the bare identifier (an older one for the article deleted first); when it comes back, the tombstone is deleted. `IssueGridHandler::unpublishIssue()` unpublishes and re-publishes each article into the now-unpublished issue (status scheduled), leaving the tombstone; `deleteIssue()` empties the publication's `issueId`, queues it and calls `updateStatus()`. OPS `Repository::updateStatus()` does the same with `PreprintTombstoneManager`. OMP `PublicationFormatTombstoneManager`: `Repo::publication()->publish()` of a new current version deletes that version's tombstones and inserts them for the formats of every other published version; `unpublish()` inserts them for the version's formats and deletes the new current version's; `PublicationFormatGridHandler::setAvailable()` / `setApproved()` on a format's change. `insertTombstonesByContext()` / `deleteTombstonesByContextId()` run on `enabled` changes and before a context is deleted, so a context not enabled holds each published item as a tombstone, which its own address lists to a signed-in browser (Rule 18). The tombstone query (note e) joins the context's set objects with the context's own ID (pkp/pkp-lib#13566: ojs `0b1ae35f04`, omp `a150eee76b`, 2026-10-22) and does not look at `enableOai` (Rule 17a); without a context (site-wide) no join applies, and the tombstones, whose journal is null, sort last on PostgreSQL (Rule 6). A context removed under Hosted Journals leaves its tombstones on OJS and OMP and none on OPS (OPS4). On OMP and OPS, unpublishing, publishing again and saving a published version leave `submissions.last_modified` where it was (A18). A press's `insertTombstonesByPublicationId()` deletes a version's tombstones and writes them for available formats only, `deleteTombstonesByPressId()` deletes them for every version, and `publish()` deletes the version's own whatever status it ends in (OMP10). Live-probed 2026-09-26 (Rules 4, 4a, 16b; Side effects): notes q8, q17, f-ops4. Live-probed 2026-12-28 (Side effects, "Remove"), OJS, five tries on PostgreSQL (MySQL and MariaDB not driven): on a journal whose article has a galley file, `POST /index.php/index/$$$call$$$/grid/admin/context/context-grid/delete-context` answered 500, the server log naming the foreign key `publication_galleys_submission_file_id_foreign`; the "Confirm" window kept its two buttons disabled with a spinner; after a reload the journal was listed and its home page opened, with 18 user groups before and none after, and its article stood in the site-wide list live and deleted. A journal whose article had no galley, a press and a preprint server with a file were removed.

<a id="fn-o"></a>
**o** — OJS `classes/components/forms/context/AccessForm.php` and OPS's: `FieldOptions('enableOai', type radio, options true "Enable" (`common.enable`) / false "Disable" (`common.disable`))`, label `manager.setup.enableOai` "Enable OAI", description `manager.setup.enableOai.description` (the Open Archives Initiative link). `schemas/context.json` `enableOai` boolean, `default: 1`, so a new context gets the row; the tab posts `enableOai=true` untouched (scenarios.md, the `publishingMode` key). OMP has no `enableOai` in its schema or forms and no "Access" tab (U51 note b). Live-probed 2026-09-26 (the "Enable OAI" field; Actors row 3; Rules 17, 17a; Settings bullet 1), OJS and OPS, two runs: notes q6, q18.

<a id="fn-p"></a>
**p** — Plugins list: `PluginGridCellProvider` column `enabled`: `selected` = `getEnabled()`, `disabled` = enabled ? `!getCanDisable()` : `!getCanEnable()`; `Plugin` defaults `getCanEnable()`/`getCanDisable()` false and `getEnabled()` true, which `OAIMetadataFormatPlugin` (DC, MARC, MARC21, RFC1807) does not override. Category label `plugins.categories.oaiMetadataFormats` "OAI Metadata Format Plugins" ("These format plugins express metadata in OAI communications."). Display names: `plugins.oaiMetadata.dc.displayName` "DC Metadata Format", `plugins.OAIMetadata.marc.displayName` "MARC Metadata Format", `plugins.OAIMetadata.marcxml.displayName` "MARC21 Metadata Format", `plugins.OAIMetadata.rfc1807.displayName` "RFC1807 Metadata Format" ("Structures metadata in a way that is consistent with the RFC1807 format."), "JATS Metadata Format". Prefixes and schemas: `oai_dc` `http://www.openarchives.org/OAI/2.0/oai_dc.xsd`; `oai_marc` `http://www.openarchives.org/OAI/1.1/oai_marc.xsd`; `marcxml` `https://www.loc.gov/standards/marcxml/schema/MARC21slim.xsd`; `rfc1807` `http://www.openarchives.org/OAI/1.1/rfc1807.xsd`, namespace `http://info.internet.isi.edu:80/in-notes/rfc/files/rfc1807.txt`; `jats` (note h). `OAIMetadataFormatPlugin::register()` hooks `OAI::metadataFormats` only while enabled; `OAI::metadataFormats()` ignores the identifier. The "Metadata Plugins" category also lists "Dublin Core 1.1 metadata" (`PKPDc11MetadataPlugin`), the schema the DC format reads, its box ticked and disabled. Seed facts (U48 claim check, 2026-09-25): "JATS Metadata Format" unticked on a new journal and on `publicknowledge`. Live-probed 2026-09-26 (Actors row 4; the formats table; Rule 10; Settings bullet 2): notes q2, q12.

<a id="fn-r"></a>
**r** — Versions. The record queries read each submission's `current_publication_id` alone (note e), so an item has one row whatever its versions; on OMP the row is a format of that publication, and each version has formats of its own. No adapter or MARC template reads another version. `currentPublicationId` is the latest published version (`PKP\submission\Repository::getCurrentPublicationIdByPublications()`). DOI tab: `PKPDoiSetupSettingsForm` `enableDois` and `doiPrefix`; the `doiVersioning` field "DOI Versioning" is added by OPS's `DoiSetupSettingsForm` alone, with "Yes, assign a unique DOI to every version of a preprint." (also when nothing is stored) and "No, all versions of a preprint should have the same DOI.". Live-probed 2026-09-26 (Settings bullet 6): note q20.

<a id="fn-s"></a>
**s** — Seeding for the scenarios. Each scenario runs on its own scratch contexts from `POST scenarios/context` (`docs/process/scenarios.md`), with throwaway `users[]` (password: the username twice, `docs/process/users.md`): an `author` (`givenName` "Ada", `familyName` "Author") who submits every item, and a `manager` (the Journal Manager, Press Manager or Preprint Server Manager) in scenarios 3, 6, 7, 9, 10 and 11, on scenario 5's "Odd Notes" and on its press, and wherever a value below is typed on a screen before the visitor's reads; scenario 6's Site Administrator is the installer's `admin`. The visitor is a signed-out browser context of its own; the suites read the raw XML through a request (`page.request`) in a fresh request context, following redirects, and open the rendered page only for the browser-view checks (scenario 1's "The browser view", the Login pages of scenario 6); a signed-in reader's requests go through that person's own browser context. An article is published only in an issue, so on OJS `published: true` with no `issue` goes into the journal's current issue or, with none, into a published "Vol. 1 No. 1 ({this year})" made for it. Items come from `POST scenarios/submission` by the `author` with `published: true` and no `datePublished` (so every record's datestamp and "Date" are the day of the run, UTC by the suites' configuration); galleys are `galleys: [{label: 'PDF', file: 'article.pdf'}]` on OJS and `preprint.pdf` on OPS; a press's format is `publicationFormats: [{name: 'PDF', file: 'article.pdf'}]`. A first section's `abbrev` is given as a bare string (a locale map stores "Array", scenarios.md). On a preprint server every context whose workflow is opened (scenarios 1, 3, 5, 6, 7 and 11) gives its sections `wordCount: 0`: without a stored word limit "Title & Abstract" does not open there. No key fills "Prefix", "Pages", the version's license address ("License URL" on its "Permissions & Disclosure" page) or the journal's "License Terms": the `manager` types them on the screens before the visitor reads. The OAI requests are typed addresses; the unpublish, the publish of scenario 6, the second publish, the second version, "Enable OAI", the plugin ticks, the JATS window and the Hosted Journals window are the screens'. ListMetadataFormats gives its formats in an order that differs between installs, so the set is compared. Scenario 1: context `name` "Sea Letters", `contactName` "Pat Contact", `contactEmail` "pat.contact@example.org", `sections: [{abbrev: 'ART', title: 'Articles'}]` (OPS `{abbrev: 'PRE', title: 'Preprints'}`), on OJS `issues: [{volume: 1, number: 2, year: 2026}]` (unpublished); "Tidal Patterns" (`abstract` "Tides follow the moon.", OJS and OPS `keywords: ['tides', 'moon']`, published with its galley; OMP `publicationFormats: [{name: 'PDF', file: 'article.pdf'}, {name: 'EPUB'}]`, each left on the preselected "Publication Format" "Digital (on physical carrier) (DA)" (scenarios.md), and "Bare Book" published with no `publicationFormats`); OMP and OPS "Still Water" published (OMP with the one `PDF` format), then "The" typed in its "Prefix" and its abstract emptied in one save on its "Title & Abstract" page, since an empty `abstract` key gets the default (scenarios.md); "Draft Study" `submitted: true`, not published; on OJS "Future Tides" `published: true` with `issue` Vol. 1 No. 2 (2026), which schedules it; a second context with "Elsewhere" published. The "Repository Identifier" is the install's (note t), read from its Identify answer. Scenario 2: contexts "Sea Letters" with "Tidal Patterns" and "Hill Notes" with "Mountain Air", each one-language; the site's languages and its empty "Site Name" are the test install's (seed-facts); the request context names English (`Accept-Language`). Scenario 3: "Tidal Patterns", then "Coral Reefs", published (OMP each with the one format); on OJS and OMP a second context "Empty Shelf" with nothing; the unpublish and the second publish by the `manager` on the workflow screen. Scenario 4: "Sea Letters" with "Tidal Patterns" published; on OPS a second context "Empty Shelf" with nothing. Scenario 5: OJS and OPS `sections: [{abbrev: 'ART', title: 'Articles'}, {abbrev: 'REV', title: 'Reviews'}]`, "Tidal Patterns" (`section: 'ART'`) seeded and published before "Hill Review" (`section: 'REV'`); OMP `series: [{path: 'coast', title: 'Coastal Studies'}]`, "Tidal Patterns" seeded with `series: 'coast'` before "Hill Review" with none; on OJS and OPS a second context "Odd Notes", one-language, with `sections: [{abbrev: 'ART', title: 'Articles'}, {abbrev: '+', title: 'Plus Notes'}, {abbrev: '0', title: 'Zero Notes'}, {abbrev: 'BAR', title: 'Bare Notes'}, {abbrev: 'ЖУ', title: 'Beetle Notes'}]` (an `abbrev` "+" or "0" is stored as typed and resolves as a submission's `section` key; on OPS the last entry also names a `path`, 'beetle'), "Plus Tides" and "Lost Tides" (`section: '+'`), "Zero Tides" (`section: '0'`) and "Bare Tides" (`section: 'BAR'`) published; then the `abbrev` rows of "Bare Notes" deleted from `section_settings` through the app's query builder (PHP CLI), a state the screens never make (the section window refuses "Save" with the box empty), and "Lost Tides" unpublished ("Unpost" on OPS) by the `manager` on the workflow screen, as in scenario 3, before the visitor's reads; "today", "tomorrow" and "yesterday" are UTC dates. Scenario 6: "Sea Letters" with "Tidal Patterns" published and "Coral Reefs" left in Production (OJS and OMP `files: [{file: 'article.pdf'}]` and `decisions: ['skipExternalReview', 'sendToProduction']`, not published; OMP with the one format; OPS `submitted: true` with its galley); the published issue the publish picks on OJS is the one made for "Tidal Patterns"; "Sea Letters" has a `country` and an `acronym`, without which the Hosted Journals "Edit" window refuses its "Save"; "Hill Notes" with `restrictSiteAccess: true` and "Mountain Air". Scenario 7 (OJS, OPS): "Tidal Patterns" and "Coral Reefs" published; the `enableOai` key is not used, the tab is driven. Scenario 8 (OJS): `sections: [{abbrev: 'ART', title: 'Articles', identifyType: 'Research Article'}]`, `issues: [{volume: 1, number: 2, year: 2026, published: true, datePublished: '2026-02-20'}]`; "Tidal Patterns" with `subtitle` "A Study", the abstract, `disciplines: ['Marine Science']`, `subjects: ['Oceanography']`, `copyrightHolder` "Ada Author", `copyrightYear` 2026, its galley and that `issue`, its "Prefix", "Pages" and license address typed; "Loose Notes" with `galleys: [{label: 'Elsewhere', urlRemote: 'https://example.org/notes.pdf'}]` and that `issue`; no "License Terms", so the RFC1807 copyright is empty and not read. Scenario 9 (OJS): scenario 8's section, `issues: [{volume: 1, number: 2, year: 2026, published: true}]`, the three articles with that `issue`: "Tidal Patterns" with `copyrightHolder`, `copyrightYear`, its PDF galley, `jats: {file: 'article.xml'}` (without `makePublic`, which this version does not have) and its license address typed; "Marked Tides" with its `abstract` and `galleys: [{label: 'XML', file: 'article.xml'}]` (the JATS fixture; the component is the first the wizard's list offers, "Article Text"); "Side Tides" with `galleys: [{label: 'XML', file: 'article.xml', genre: 'Other'}]`; no `plugins` key, so "JATS Metadata Format" is off and "JATS Template Plugin" on, as on every new journal (seed-facts). Of the `jats` records the fixture's own second publication date and its journal identifier "jpk" (Rule 22a), and the words shown for the license, are not read. Scenario 10 (OJS): "Paid Letters" with `publishingMode: 'subscription'`, `plugins: {oaimetadataformatplugin_jats: {enabled: true}, driverplugin: {enabled: true}}` ("DRIVER" by its class name, lowercased) and `issues: [{volume: 1, number: 1, year: 2026, published: true, accessStatus: 'open'}, {volume: 1, number: 2, year: 2026, published: true}]` (an issue published under subscriptions is "Subscription"); "Open Tides" into the first issue, "Closed Tides" and "Opened Tides" (`accessStatus: 'open'`) into the second, each with its galley: one article alone is outside the set, so its list offers no "Resume" (A24); "Print Letters" with `publishingMode: 'none'`, `plugins: {driverplugin: {enabled: true}}`, a `reader`, and "Paper Tides" published with its galley; the `manager` and the `author` are enrolled in both journals (naming an existing account adds its roles). Ada Author's email address is the account's default. Scenario 11: OJS and OPS "Sea Letters" with `doiPrefix: '10.1234'`, on OPS with `doiVersioning: true` (scenarios.md: DOIs on and "Default" as on every new context, so the seeded version carries a DOI), "Tidal Patterns" published with its galley or format; "Hill Notes" with "Mountain Air"; the second version is created, retitled, published and unpublished by the `manager` on the workflow screen; its datestamps are not read (Rules 5b, 5c). Scenario 12: context `name: {fr_CA: 'Lettres de mer', en: 'Sea Letters'}`, `primaryLocale: 'fr_CA'`, `supportedLocales`, `supportedFormLocales` and `supportedSubmissionLocales` `['fr_CA', 'en']`; "Tidal Patterns" with `locale: 'en'`, its `title` and `abstract` in English alone, on OJS and OPS `copyrightHolder` "Ada Author" in both languages and `copyrightYear` 2026; on OJS the "License Terms" typed in both languages on Settings › Distribution › "License"; the browsers are contexts with the `locale` `de-DE` and `en-US`, and no request names a language in any other way. `publicknowledge` is never changed, and read in scenario 5's "Another press's set" alone: it has no published item on a fresh fleet, and on a used fleet the suites publish into it and it holds deleted records on every app; a journal's own lists hold its own deleted records alone (note q8a), so scenario 3 reads "Empty Shelf" as empty on any fleet. A context with more than one language answers its plain address with a redirect and the app remembers the last language a browser asked for, hence the fresh request context. The mail catcher is not read: nothing is emailed (Side effects). Live-probed 2026-09-26 (the preamble): every probe of this spec ran this way, all three apps; a signed-in staff browser reads a different `jats` answer from a harvester's (Actors), so the visitor stays signed out.

<a id="fn-t"></a>
**t** — Configuration `[oai]` (`config.TEMPLATE.inc.php`): `oai = On` ("Enable OAI front-end to the site"), `repository_id` ("OAI Repository identifier. This setting forms part of OAI-PMH record IDs. Changing this setting may affect existing clients and is not recommended."), `oai_max_records = 100`. The installer (`lib/pkp/templates/install/install.tpl`, `InstallForm`) asks "Repository Identifier" under "OAI Settings", proposing "ojs2.{server host}" on OJS, "omp.{server host}" on OMP and "ops.{server host}" on OPS. Off: OJS and OPS `OAIHandler::validate()` redirect to the context's (site's) `index`; OMP `authorize()` returns false → `handleAuthorizationFailure()` (Login signed out, else `user/authorizationDenied`). The test installs run with `oai = On`, `oai_max_records = 100` and, as `repository_id`, the test database's name with dashes and ".localhost" (`ojs-test-s1-3-5.localhost` for `ojs_test_s1_3_5`), so it differs per install. PRINCIPLES D9 forbids editing the running configuration, so the interface's off end was driven on private copies. Live-probed 2026-12-28 (Rule 24; Actors row 1), three apps, two runs, `oai = Off` on a copy: OJS and OPS sent both addresses to the home page, signed out and at every level, but a signed-out request to a context not enabled publicly to `login`; OMP sent both to `login` signed out and, signed in at every level, the Site Administrator and a person with no role included, showed "Access denied."; "System Information" showed "oai" empty; no page had a switch. Live-probed 2026-09-26 (Settings bullet 14; Rule 24's last sentence), all three apps: Administration › "System Information" lists the group "oai" with "oai" 1, "repository_id" and "oai_max_records" 100, read-only; no settings page of a context, nor Site Settings, Hosted Journals or the Administration index, carries an OAI switch.

<a id="fn-u"></a>
**u** — Language: every localized value is written per locale (`addLocalizedElements`), `xml:lang` from the locale key. `Locale::getLocale()` (the request's locale: the URL's segment, pkp/pkp-lib#13124) decides `getLocalizedName()` (Repository Name, journal set names), `getLocalizedAbbrev()` and `getLocalizedTitle()` (section sets) and the `metadata.pkp.peerReviewed` / `rt.metadata.pkp.dctype` words. Upstream sync (rr4, 2026-09-10/11, the pkp/pkp-lib#12375 matrix on the three apps): the bare OAI address answered one hop to `/en/`, and `/en/` and `/fr_CA/` answered in place, without a cookie. The app keeps the language of the last page a browser opened on the site in the session and a `currentLocale` cookie and sends the bare address there next time; without one, `Locale::getLocale()` takes the browser's `Accept-Language` when the context has it, else the primary locale (Rule 19a). Live-probed 2026-12-28 (Rules 19, 19a; the two addresses), three apps, two runs: a fresh browser set to French went to `…/fr_CA/oai`, and so did one that had opened only the French home page; on a context whose primary language is French a client that named no language, or preferred German, went to `…/fr_CA/oai`, one that preferred English to `…/en/oai`. A one-language context answered `…/oai` in place and sent `…/en/oai` and `…/fr_CA/oai` on to it. Live-probed 2026-09-26 (Rules 19, 19a; the two addresses): note q19.

<a id="fn-v"></a>
**v** — RFC1807: `plugins/oaiMetadataFormats/rfc1807/OAIMetadataFormat_RFC1807::toXml()` writes, in this order, `bib-version`; `id` the `article/view/{bestId}` URL with the journal's own path; `entry` `$record->datestamp`; `organization` `publisherInstitution` else the name in the primary locale; `organization` the issue identification plus "; {pages}" when set; `title` `getLocalizedTitle($publicationLocale)`; `type` `$section->getLocalizedIdentifyType()`; `author` `getFullName(false, true, $publicationLocale)` each; `date` `datePublished`; `copyright` `strip_tags()` of the journal's localized `licenseTerms` ("License Terms", `PKPLicenseForm`); `other_access` when `publishingMode != PUBLISHING_MODE_NONE` or `IssueAction::subscribedUser()`; `keyword` the keywords then the subjects of the publication's locale, else the journal's primary one; `period` the coverage; `monitoring` from the publication's `sponsor`, which no longer exists (A6); `language` the publication's locale; `abstract` `strip_tags()`. `formatElement()` casts the value to an array, so null writes no element and an empty string an empty one. `oai2.xsl` has no template for it.

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-28 (Actors row 4; the formats table; Rule 10; Settings bullet 2), three apps, two runs: on OJS "DC", "MARC", "MARC21" and "RFC1807 Metadata Format" stood ticked and disabled, a press on them sending nothing, and "JATS Metadata Format" unticked; the Journal Manager, the Editor and the Site Administrator each ticked and unticked it, and `jats` came and went in ListMetadataFormats, whose order differs between installs. OMP and OPS had "DC Metadata Format" and `oai_dc` alone. The same on a context made in the "Create Journal" ("Create Press", "Create Server") window. Code: note p.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-28 (the RFC1807 table; Rules 12, 19), OJS, two runs: an article with everything filled gave the elements in the table's order; one with nothing filled had no "type" and no "period", no pages in the second `organization`, and an empty `copyright`, `keyword` and `abstract`. "title" carried the "Prefix" and no subtitle. At `…/fr_CA/oai` "type" and `copyright` followed the request's language, while "title", `keyword` and `language` ("fr_CA") kept the submission's. The copyright line read "Copyright (c) 2026 Ann Tidewell (Author)" in English and "© Ann Tidewell (Author) 2026" in French, in Dublin Core (OJS, OPS) and MARC 540. Code: note v.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-12-28 (Rules 3, 5 to 5c), three apps, two runs: an article published on screen in a published issue was listed; one scheduled in an unpublished issue, one at Production, one just submitted, a declined one and a book or preprint with a future date were not, and GetRecord refused each. With no issue chosen the publishing window answered "The issue for this publication could not be found." and stayed open. OJS: the datestamp moved to the moment of publishing and of each save of "Title & Abstract", keywords, license, "Issue" and the issue's "Issue Data"; a contributor added and a galley deleted left it (A30). OMP and OPS: A18. Code: note e.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-28 (Rules 4a, 4c), OMP, two runs: a two-format book gave two records; "Not Available" made a deleted record, which GetRecord answered at both addresses, and "Available" brought the live one back; publishing version 2 listed new identifiers live and the old ones deleted, "Unpublish" turned that round and a second publishing turned it back. The losses: note f-omp10; a format never published: note f-omp11. Code: note n.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-12-28 (Rules 4, 4b, 15), three apps, two runs: "Unpublish" ("Unpost"), and on OJS "Unpublish Issue" and "Delete" of a published issue with two articles, left one deleted record per item with the same identifier, its set and the moment of the press, in the item's own context and at the site-wide address, with and without `set`, and in no other context; published again, the live record was back and the deleted one gone. The answers were the same for every signed-in role. OJS and OPS offer no way back to the workflow on a published item; a press's "Back To Copyediting" ends on "You can not record a decision or recommend a decision for this submission because it has already been published.". Code: note n.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-12-28 (Rule 15; Errors; A17), three apps, two runs, at both addresses: the number followed by "abc", ".9", "/1" or "/version/VoR/1" answered the record under its correct identifier, and ListMetadataFormats its formats; "abc", 0 or nothing after the start answered "No matching identifier in this repository"; `foo`, another repository identifier or another app's word answered "Identifier is not in a valid format" from GetRecord and "No matching identifier in this repository" from ListMetadataFormats. Code: note e.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-12-28 (Rules 5b, 5c, 20, 20a; the header table; "Relation"), three apps, two runs: with version 2 published an article or preprint kept its one record and identifier, a book's formats new ones; title, "Date" and galleys were version 2's, and no field named version 1, `marcxml` included. After "Unpublish" version 1's texts were back, with no deleted record on OJS and OPS. OJS: version 1 07:32:26, version 2 07:32:55, after "Unpublish" at 07:33:24 again 07:32:26, and a list from just before the unpublishing answered "No matching records in this repository". On OMP and OPS the datestamp never moved. Code: notes e, f, g, r.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-12-28 (the Dublin Core table), three apps, two runs: a title saved with a "Prefix" carried it in every record; "Source" had the third part with "Pages" filled and not when emptied, and no workflow page has an "Article Number"; a press's read "{press}; ". An abstract emptied again (three apps) and one never typed (OJS, OPS) gave no "Description", in the page or the XML, and ListRecords still answered. A galley that is a link to another site (OJS; a preprint server's was not driven) gave no "Format" and an empty 856 `q`. On a submission in French (seeded), an author whose account has a name in English only read as the given name alone in the French of Dublin Core, MARC and RFC1807; *Contributors & affiliations* owns the stored name. OMP's French "Resource Type" reads "##rt.metadata.pkp.dctype##", a missing translation. Code: note f.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-12-28 (the paragraph under the Dublin Core table), three apps, two runs: at the site-wide address OJS gave `{site address}/index.php/index/article/view/…` in "Resource Identifier" and "Relation", each opening the site's Login page for a signed-out visitor; at the journal's address they opened the article. `marcxml` and `rfc1807` kept the journal's path at both. OMP's and OPS's addresses were the same at both and opened the item. Code: note f.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-12-28 (the MARC table), OJS, two runs: six records in the two formats gave the fields of the table and no 251, no 780, one 500 and no pages; 773 stood in `oai_marc` alone and 786 in `marcxml` alone, the same with "Pages" filled; 260 read "2026-02-20 00:00:00"; 245 took the primary language's title, else the submission's, with the "Prefix". An article in French read "eng" in 008 and "fre" in 546. A version 2 named no version. Checked against the two schemas, all six were invalid for A12's reasons alone. Code: note g.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-12-28 (the JATS record; Rule 21b), OJS, two runs: an article with a PDF galley or none gave a generated document; a file uploaded on the workflow's "JATS XML" page, and a JATS galley with the component "Other", were not used. The collection year was 2024 for an issue that shows 2024 and "%2025" for one published in 2025 that shows no year, its article published in 2026. With "JATS Template Plugin" off, an article with a JATS galley was served and the others answered "Cannot disseminate format (JATS XML not available)", as did a list that held one; with "Ignore uploaded JATS XML documents" ticked as well, the first was refused too. Live-probed 2026-12-31 (Rule 21b), OJS, two runs: with the template plugin off, an article with no JATS galley and a JATS file in "Production Ready Files" was served that file, and one whose production-ready file is a PDF answered "(JATS XML not available)" (`lines/stable-3_5_0/shared/playwright/checks/U48-stable-3_5_0/K1/k1.js`, `PART=goes`). Code: note h.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-12-28 (the JATS record; Rules 22 to 22b), OJS, two runs, with a file filled in every part: the parts replaced and kept are Rule 22a's; volume "1" became "11", issue "3" "31", the issue identifier "77" had the issue's ID added and "filejournal" the journal's path; copyright and license stayed when the file had them. Of two JATS galleys the first was taken. The article type read "case study" for "Case Study". Ticked: the body held the HTML galley's text with its tags, else the PDF's on a private copy whose configuration names a reader, else the XML's text, and was empty for a PDF alone on an install without one; two references or an empty back matter. Live-probed 2026-12-31 (the JATS record; Rule 22), OJS, two runs: an article with no JATS galley and a JATS file in "Production Ready Files" was handed out with that file's body under the journal's title, the template plugin on or off; that "Ignore uploaded JATS XML documents" passes over that file too is read from the code (the script of note td11). Code: note h.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-12-28 (Rules 23, 23a; A24), OJS, two runs: one record outside the set gave no "Resume", two gave "There are more results."; on a journal of 505 open articles the list ended at 100 (500 identifiers), with 100 open ones first and closed ones after at 100, and with three closed first and 105 open at 97, then 11 through "Resume", 105 different ones. On a journal that does not publish online ListSets named `driver` and `set=driver` answered "No matching records in this repository". Code: note i.

<a id="fn-td14"></a>
**td14** — Live-probed 2026-12-28 (Rule 23b; A32), OJS, two runs, on scratch journals: a member unpublished, or whose issue was unpublished, stayed in `set=driver` as a deleted record naming "driver"; one whose issue was deleted left a deleted record without it; a second journal's set listed none of them, and the site-wide address had no such set. Code: notes i, n.

<a id="fn-td15"></a>
**td15** — Live-probed 2026-12-28 (Rules 17, 17a), OJS and OPS, two runs: with one article live and one unpublished, "Disable" left the deleted record alone in the lists, by GetRecord and in its set, at both addresses, and "Earliest Datestamp" at its datestamp; with nothing deleted both lists answered "No matching records in this repository" and "Earliest Datestamp" was the moment of the request. "Enable" brought the live record back with its identifier and datestamp. A journal at "Disable" that is also unticked under Hosted Journals shows its withheld articles as deleted records site-wide until it is ticked again. Code: notes e, n.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-12-28 (Rules 16b, 18), three apps, two runs: unticked under Hosted Journals › "Edit", two live items turned deleted at the moment of the save, in the site-wide lists and, signed in at every level and with no role, in the context's own; an item unpublished before kept its own deleted record. An item published while the context was not public had no record at all until the box was ticked, then a live one. With nothing published the lists answered "No matching records in this repository". Code: notes b, n.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-12-28 (Rules 2, 2a; Errors), three apps, two runs, at both addresses: `metadataPrefix`, `set`, `from`, `until`, `identifier` and `resumptionToken` given twice in the address each answered "Multiple values are not allowed for the {argument} parameter", `verb` twice "Illegal OAI verb"; sent by a form, each was answered for its last value. By hand, `curl -L -d 'verb=Identify' '{journal address}/oai'` sends the request as such a form (run on OJS, `publicknowledge`: "Illegal OAI verb"; at `…/en/oai`, its Identify). The plain address with a form: note f-a29. Code: note m.

<a id="fn-td18"></a>
**td18** — Live-probed 2026-12-28 (Actors preamble; Rule 11a; A9), OJS, two runs: signed out, `oai_dc` had no address under "Resource Identifier" and "Relation" and `rfc1807` no `other_access`, while its `id` and MARC 856 kept the article page's, on GetRecord, ListRecords and at the site-wide address. The Journal Manager, the Editor, the Section Editor, the Copyeditor, the Funding Coordinator, the Subscription Manager, the article's Author and a reader with a valid subscription got the addresses; an External Reviewer, another Author, a Reader and a Site Administrator with no role in the journal did not. Code: notes f, g, v; `IssueAction::subscribedUser()`, `Repo::submission()->canPreview()`.

<a id="fn-td19"></a>
**td19** — Live-probed 2026-12-28 (Settings bullet 6; Rule 20b), three apps, two runs: a new journal's "DOIs" tab had its box and "Articles" ticked and an empty "DOI Prefix"; "DOI Versioning" stood on OPS alone, at "Yes, …". OPS: version 2 had a DOI of its own at "Yes" and version 1's at "No", one record each time. OJS: the DOI in `oai_dc` and `marcxml`, not in `oai_marc` or `rfc1807`. Code: note r.

<a id="fn-td20"></a>
**td20** — Live-probed 2026-12-28 (Settings bullet 13), OJS, two runs: "Pages" is on the workflow's "Issue" page, empty at first, and no page has an "Article Number"; "15-20" saved and emptied again came and went in "Source" and the second `organization`, and left MARC 773 and 786 as they were. Code: notes f, g, v.

<a id="fn-q1"></a>
**q1** — Live-probed 2026-09-26 (Actors preamble, rows 1–3; Rule 18), all three apps, two runs each: on a scratch context the signed-out answer and the Journal (Press, Preprint Server) Manager's, the Reader's and the Section Editor's were the same apart from the response date. With "Users must be registered and log in to view the journal site." ticked and saved on screen, a signed-out ListRecords or ListSets answered 302 to `{journal}/login?source=…`; signed in as the Manager, the Editor (OJS, OMP), the Section Editor, the Author, the Reader, the Site Administrator or a user with no role in that journal, the list answered. On a context created not enabled, signed out went to `{journal}/login`; signed in, every level was answered, its lists without a live record, while ListSets and Identify named the context (its deleted records: td16). The Manager, the Editor and the Site Administrator opened Settings › Distribution; the Section Editor, the Author, the Reader and an Editor whose role had "Permit changes to Settings" unticked (OJS, OMP) got "The current role does not have access to this operation.".

<a id="fn-q2"></a>
**q2** — Live-probed 2026-09-26 (Actors row 4; the formats table), all three apps: under "OAI Metadata Format Plugins" "MARC Metadata Format", "MARC21 Metadata Format" and "DC Metadata Format" stood ticked and disabled on OJS, and "JATS Metadata Format" unticked (the RFC1807 row: td1); OMP and OPS list "DC Metadata Format" alone, ticked and disabled. A click on a disabled box does nothing and sends no request. OJS lists "DRIVER" under "Generic Plugins", unticked; OMP and OPS have no such row. "Dublin Core 1.1 metadata" is listed under "Metadata Plugins", ticked and disabled, on the three apps. The Section Editor, the Author and the Reader were refused Settings › Website.

<a id="fn-q3"></a>
**q3** — Live-probed 2026-09-26 (Actors row 5; the window; Settings bullet 2), OJS, two runs: ticking "JATS Metadata Format" asked nothing and showed 'The plugin "JATS Metadata Format" has been enabled.'; the row's arrow then offered "Settings" alone. The window read as the Fields section quotes it, its box unticked. Ticked and "OK": "Your changes have been saved.", the window closed and reopened ticked (`forceJatsTemplate` 1). Unticked and "Cancel": no question, the change dropped. The window's "Close" with the box changed raised the browser question "The data on this form has changed. Do you wish to continue without saving?"; dismissed, the window stayed open. Unticking the plugin asked "Are you sure you want to disable this plugin?" and removed "Settings".

<a id="fn-q4"></a>
**q4** — Live-probed 2026-09-26 (A12), OJS: `xmllint --schema` with MARC21slim.xsd (the Wayback Machine's copy; loc.gov answers a challenge page) on two `marcxml` records refused 022's indicator "#", the `dataField` element and 024's `ind2` "#". The `oai_marc` record writes the 100 and 720 affiliations as `<subfield code="u">` and 022's subfield as `label="$a"`.

<a id="fn-q5"></a>
**q5** — Live-probed 2026-09-26 (Rules 21, 21a; A10), OJS, two runs: (1) unticked, ListMetadataFormats listed no `jats` and every `jats` request answered "The requested metadataPrefix is not supported by this repository"; ticked, `jats` was listed; unticked again, gone; (2) signed out, GetRecord in `jats` gave a JATS `<article>` with `xml:lang` ("fr-CA" for a French submission), `specific-use="eps-0.1"`, the title, a `pub-date` of type "collection" with the issue's year (2024 for an issue of 2024 published in 2026) and no `<email>`; a signed-in Journal Manager's or Section Editor's browser kept the contributors' emails; (3) on a subscription journal, GetRecord of an article in a subscription issue, and the whole ListRecords, answered only "Cannot disseminate format (unauthenticated access to JATS XML not allowed)", the open-issue article sorted first lost too; so did an article marked "Open Access" in that issue; one in an issue past its open access date was served; ListIdentifiers in `jats` listed the restricted article; the journal's Reader signed in got the refusal, its Journal Manager and Section Editor the records. What an uploaded XML file and the switched-off template give: td11, td12.

<a id="fn-q6"></a>
**q6** — Live-probed 2026-09-26 (the "Enable OAI" field; Actors row 3; Settings bullet 1), OJS and OPS, two runs: a new journal and preprint server open the "Access" tab with "Enable" chosen, after "Publishing Mode" (none of its three choices chosen) on a journal and "Posting Mode" on a preprint server; the help "Provide metadata to third-party indexing services through the Open Archives Initiative." links "Open Archives Initiative" to `https://www.openarchives.org/`. "Disable" and "Save" showed "Saved" inline, no page notice, and the tab reopened with "Disable" after a reload; the save stored `enableOai` alone. A changed "Enable OAI" left by leaving the page was dropped with no question. OMP, as the Press Manager, the Press Editor and the Site Administrator: Settings › Distribution has the tabs "License", "DOIs", "Search Indexing", "Payments", "Statistics", and no settings page carries "Enable OAI".

<a id="fn-q7"></a>
**q7** — Live-probed 2026-09-26 (Rules 3, 3a, 3b; OMP1), all three apps: a scratch journal listed its published articles, each with its current version's title, and not one in the workflow, one scheduled in an unpublished issue (OJS), a declined one or a second journal's; a newer unpublished version's title did not reach the record. A press listed one record per available format (two for a two-format book), none for a book published with no format; a preprint server listed its posted preprints only.

<a id="fn-q8"></a>
**q8** — Live-probed 2026-09-26 (Rules 4, 4a, 6), all three apps, two sweep runs: "Unpublish" ("Unpost") on the workflow screen, and on OJS "Unpublish Issue" and "Delete" of a published issue, left at the site-wide address a record with the same identifier, a deleted header, the datestamp of the action, its set and no metadata, with "This record has been deleted." on the page; published again ("Schedule For Publication", "Publish", "Post"), the record was back with the same identifier. After "Unpublish" the workflow offered no "Delete" on any app. A format set "Not Available" in "Format Availability" became a deleted record; unpublishing a two-format book made two.

<a id="fn-q8a"></a>
**q8a** — Live-probed 2026-10-22 (Rules 4b, 8, 15; A1), on this version at OJS `0b1ae35f04` and OMP `a150eee76b` (the commits of pkp/pkp-lib#13566's fix), PostgreSQL, freshly loaded from PKP's default test dataset: a second journal `u19a1` given a copy of article 17 that it then unpublished listed `article/21` as deleted (setSpec `u19a1:ART`) in ListRecords and ListIdentifiers, with `set=u19a1` and `set=u19a1:ART`, and at the site-wide address with `set=u19a1`, and answered it by GetRecord; its "Earliest Datestamp" became that moment; after `publicknowledge` unpublished article 17, `u19a1` still listed only its own record and answered `article/17` with "No matching identifier in this repository". OMP the same with `publicationFormat/4` (setSpec `u19a1`). OPS was not reached here: the run stopped at the unpost, the workflow's "Title & Abstract" form answering an error.

<a id="fn-q9"></a>
**q9** — Live-probed 2026-09-26 (Rules 5, 6; A18), all three apps: a context lists by submission ID (OJS, OPS) or format number (OMP). OJS: an article's datestamp moved when its issue's "Number" was saved on "Issue Data", when "Prefix" was saved on its published version, and to the moment it was published again. OMP and OPS: the datestamp did not move after "Prefix" was saved on the published version, and an item published again came back with its first datestamp, older than its deleted record's (twice on each app). The site-wide ListIdentifiers, walked in full, listed the contexts one after another and every deleted record at the end (OJS 741 headers, the deleted ones at 728–740).

<a id="fn-q10"></a>
**q10** — Live-probed 2026-09-26 (Rules 7, 7a–7d, 8; OMP6, A19), all three apps: ListSets named the context by its name and each section "{path}:{abbreviation}" by its title; "É D" listed as "{path}:ED", and `set={path}:ED` listed its article; each header named one set. OMP: series "{press path}:ser1" named " Series One" (a leading space; no prefix), a book in no series in the press's set only. A section deleted on Settings › Sections while it held a deleted record stayed listed under its old name, and asking for it answered "No matching records in this repository" at both addresses (OJS, OPS); once the record was published again, the set was gone. `set` with another journal's path, `nosuchset` or "{path}:NOPE" answered "No matching records in this repository" on OJS and OPS. Re-walked 2026-10-05 (Rules 7b, 7d, 8), OMP, two runs: a scratch press seeded with a series and a book in it beside a book in none showed the same sets and headers. Live-probed 2026-12-16 (Rules 7, 7a, 7c–7f, 8, 9, 9d; the header table; Settings bullet 11; A19, A21, A28), OJS and OPS with pkp/pkp-lib#13144 in, three runs, signed out, each answer read raw: a scratch journal (server) whose manager saved on Settings › Journal (Server) › "Sections" the abbreviations "0", "+" and "@", created a section "+", and had one section's abbreviation rows deleted from the database (a section from an older version); each listed as "{path}:section-{id}" by its title, in ListSets, in its live and deleted records' headers, in GetRecord and at the site-wide address, and `set` with that name listed the section's live and deleted records while `{path}:0`, `{path}:%2B` and `{path}:section-999999` answered "No matching records in this repository". "É D" listed as "{path}:ED". Pressing "Records" and "Identifiers" of the "+" section's block opened its `oai_dc` lists. A section at "@" deleted once its unpublished article had moved to another section stayed listed, last, under its "section-{id}" name, and asking for it answered "No matching records in this repository" at both addresses. A section at "0" later given "ZN" listed both "{path}:ZN" and "{path}:section-{id}" under its title; "…:ZN" listed its live article only, the deleted record kept "section-{id}", and that set answered "No matching records in this repository" at both addresses (A19). On a second journal in English and French, "0" in English with "ZF" in French listed as "{path}:ZF" at `…/en/oai` and `…/fr_CA/oai`, "+" with "PF" as "{path}:section-{id}" and "{path}:PF". Sections typed "ART" twice, and one typed as another's "section-{id}" name, were each listed twice under the two titles; each article's header named the shared set, and `set` with it listed only the first section's records (A28). The section window refused an emptied "Abbreviation" with "This field is required."; "0" and "+" saved and read back after a reload. "Field Note" saved in "Identify items published in this section as a(n)" became the record's third Dublin Core type in place of "Peer-reviewed Article", and MARC 655, on OJS, and changed neither of OPS's two types. Kept script: `shared/playwright/checks/U19/S13144/sets.js` (with `dates.js` and `type.js`).

<a id="fn-q11"></a>
**q11** — Live-probed 2026-09-26 (Rules 9, 9b; A3), all three apps, two runs of the dates: `from` today listed today's records, tomorrow none; `until` yesterday none, today all; `from=2026-13-01` listed as with no date and `until=2026-13-01` nothing; `from=…T25:00:00Z` listed as with no date; "2026-09-31" rolled into October; `from=26-09-2026` and `until=2026/09/26` answered the "Illegal" messages; `from` after `until` and mixed granularity answered the two ordering messages. The time of day, OPS's `until` and a section's deleted records: note l.

<a id="fn-q12"></a>
**q12** — Live-probed 2026-09-26 (Rule 10), all three apps: with an `identifier` of a held record, ListMetadataFormats gave the same list as without; an identifier the address does not hold answered "No matching identifier in this repository". ListRecords, ListIdentifiers and GetRecord in `marcxml` or `oai_marc` on OMP and OPS answered "The requested metadataPrefix is not supported by this repository".

<a id="fn-q13"></a>
**q13** — Live-probed 2026-09-26 (the Dublin Core table; Rules 11, 11a; A6, A7, A8, A14), all three apps, on an item with a title and subtitle in English and French, two contributors, keywords "tides" and "moon", a subject, a discipline, a supporting agency, an abstract with bold and italic, a PDF galley and "Coverage" "Pacific": every row as the table gives it, each language once with `xml:lang` "en" or "fr-CA"; no "Array"; the discipline not in the Dublin Core record; no "Supporting Agencies", "Rights" or "Source" words in any record. "Publisher": the journal's name in both languages until "Publisher" was typed on "Masthead", then that alone; OMP the "Press Publisher Name". "Resource Type": OJS "Peer-reviewed Article" only for a section never saved in its window, the typed "Identify items…" words, the version's "Type"; OMP "Book" and the "Type"; OPS the two eu-repo words. OMP "Format" "Digital (on physical carrier) (DA)". OJS: a "Publisher ID" saved on the Metadata page was not written. "Source" "{journal}; Vol. 1 No. 2 (2026); 15-20" with "Pages" filled. "Language" "en", and "fr_CA" for a French galley (OJS, OPS); OMP "eng". "Rights Management" the copyright line and, once a license was saved, its address; OMP the format's sales rights. On a journal set to "OJS will not be used to publish the journal's contents online.", only the DOIs stayed under "Resource Identifier" and "Relation". The book's URN under "Relation": live-probed 2026-12-30, OMP, with the "URN" plugin on ([Identifiers](U44-identifiers.md), scenario 10).

<a id="fn-q14"></a>
**q14** — Live-probed 2026-09-26 (the MARC table; Rule 12; A12, A15), OJS: both formats carry 042 "dc"; 008 read "%26%09%26 %2026" in every record; 022 the two ISSNs; 024 the DOI in `marcxml` only; 245 the title without the subtitle; one contributor under 100, two under 720, with the affiliation's name or ROR address, the URL and a verified ORCID iD (an unverified one not written); 653 the discipline then the subject; 260 the publisher and the issue's date; 655 the section's typed words; 856 the file type and the article page. OMP and OPS refuse both formats. Fields 773 and 786, and what is absent: td10.

<a id="fn-q15"></a>
**q15** — Live-probed 2026-09-26 (Rule 13; Errors; A4), all three apps: `resumptionToken=abc` answered "The requested resumptionToken is invalid or has expired", and beside `metadataPrefix` "metadataPrefix is an illegal parameter". ListRecords paged by 100 (OJS: 513 records in 6 parts), ListIdentifiers by 500, ListSets by 100; each token answered the next part alone, the last part's token was empty, and its page still read "There are more results." with a "Resume" that answered the error; `expirationDate` was 24 hours after the response. Every refusal of the table was followed by an ordinary answer to the next request.

<a id="fn-q16"></a>
**q16** — Live-probed 2026-09-26 (Rule 15; Errors; A17), all three apps: at a scratch context, GetRecord of a second context's item and of no item answered "No matching identifier in this repository"; the site-wide address answered both contexts' items. OMP and OPS answered "Identifier is not in a valid format" only without their own start, and after it `abc` answered "No matching identifier in this repository" and `390abc` record 390; a journal: td6.

<a id="fn-q17"></a>
**q17** — Live-probed 2026-09-26 (Rules 16, 16a, 16b), all three apps, two runs: the site-wide Identify's "Repository Name" was empty with the site's "Site Name" empty, and "Admin Email" followed "Email of principal contact" when it was changed on Site Settings › "Information" (restored afterwards). The site-wide lists held every enabled context's live records; a journal (server) with "Enable OAI" at "Disable" was still named in ListSets with its sections, one unticked publicly or created not enabled was not. Unticked under Hosted Journals › "Edit", a context's items read as deleted at the site-wide address and its set answered "No matching records in this repository"; ticked again, they were live with the same identifiers. `{site address}/index.php/nosuchjournal/oai?verb=Identify` answered "404 Not Found" on the three apps.

<a id="fn-q18"></a>
**q18** — Live-probed 2026-09-26 (Rules 17, 17a), OJS and OPS, two runs: with "Disable" saved on screen, GetRecord and ListMetadataFormats with the published item's identifier answered "No matching identifier in this repository", while Identify, ListSets and ListMetadataFormats answered. The deleted item stayed listed at the site-wide address on both apps and at the server's own address on OPS, whose "Earliest Datestamp" moved to the deleted record's; a journal's own address: td15. "Enable" saved again, the same identifiers came back at both addresses.

<a id="fn-q19"></a>
**q19** — Live-probed 2026-09-26 (Rules 19, 19a; A21), all three apps: a fresh browser's `{journal address}/oai` answered 302 to `…/en/oai`, and "Base URL" and "Request URL" read that address; after one request at `…/fr_CA/oai` the same browser's plain address went to `…/fr_CA/oai`. At `…/fr_CA/oai`: "Repository Name" and the set names in French, "Article évalué par les pairs" for a section never saved in its window, a section with the French abbreviation "ARTF" (OPS "PREF") listed as "{path}:ARTF", and OMP's "Resource Type" "##rt.metadata.pkp.dctype##".

<a id="fn-q20"></a>
**q20** — Live-probed 2026-09-26 (Rule 20; Settings bullet 6), OJS: a new journal had DOIs on, "Articles" ticked and no "DOI Prefix". Without a prefix no DOI reached the record; with one, the DOI was in "Resource Identifier" and `marcxml` 024, not in `oai_marc`. On a journal without DOI versioning, two published versions gave one record, and `…/version/VoR/1` gave none of its own.

<a id="fn-q21"></a>
**q21** — Live-probed 2026-09-26 (Rule 23; A23, A24), OJS, two runs: "DRIVER" ticked on screen asked nothing and showed 'The plugin "DRIVER" has been enabled.'; ListSets added `driver` "Open Access DRIVERset". On an open journal an article with a galley and one with none were both members, each header naming "driver". On a subscription journal an article in an open issue and one marked "Open Access" in a subscription issue were members; one in a subscription issue and one past its open access date were not. "Users must be registered and log in to view open access content." (and the site box) ticked emptied the set; unticked, the members were back. The set's "There are more results.": td13 and note f-a24.

<a id="fn-q22"></a>
**q22** — Live-probed 2026-10-01 (Rule 23b), OJS: on `publicknowledge` with "DRIVER" enabled and article 17 unpublished from its issue, `set=driver` listed `article/1` and the deleted record of `article/17`, its header naming `publicknowledge:ART` and `driver`.

<a id="fn-q23"></a>
**q23** — Live-probed 2026-12-28 (Actors preamble; Rule 21a), OJS, two runs: on a subscription journal the `jats` record and list of a subscription issue were served to a signed-in Journal Manager, Editor, Section Editor, Guest Editor, Copyeditor, Funding Coordinator and Subscription Manager, and refused, as to a harvester, to an External Reviewer, the article's Author, another Author, a Reader, a reader with a valid subscription and a Site Administrator with no role in the journal (one who holds the Journal manager role there is served). On an ordinary journal, press and server every level's answer equaled the signed-out one in every format but `jats`. A signed-out client whose address was in the range of an institution with a valid subscription was served the `jats` record and list of the subscription issue; `set=driver` still left the article out. Code: `IssueAction::allowedIssuePrePublicationAccess()`, `subscribedDomain()` (note h).

<a id="fn-f-a3"></a>
**f-a3** — Live-probed 2026-09-26: note q11, `2026-13-01` as `from` and `until`, "2026-02-30", `T25:00:00Z` and the roll-over of "2026-09-31". Live-probed 2026-12-28, three apps, two runs: `until=2026-13-01` alone listed nothing, beside a real `from` it answered "until parameter must be greater than or equal to from parameter", and `until=2026-13-01T00:00:00Z` listed everything; an impossible `from` beside a real `until` was dropped; day 32, day 00 and month 00 did as month 13, minute 60 as hour 25; "T24:00:00Z" and "T23:59:60Z" were the next day's first second. Code: note l.
Issue report: [pkp-e2e#301](https://github.com/pkp/e2e/issues/301) ([docs/issues/U19-A3-oai-impossible-date-accepted.md](../../../../docs/issues/U19-A3-oai-impossible-date-accepted.md)).

<a id="fn-f-a4"></a>
**f-a4** — Live-probed 2026-09-26: note q15, the last part of each list. Live-probed 2026-12-28, three apps, two runs: the same on records, identifiers and sets, and on a private copy with `oai_max_records` at 3; on OJS a `driver` list of three records that A24 cuts in parts ended on the same refused "Resume". Code: note k.
Issue report: [pkp-e2e#303](https://github.com/pkp/e2e/issues/303) ([docs/issues/U19-A4-oai-browser-last-part-says-more-results.md](../../../../docs/issues/U19-A4-oai-browser-last-part-says-more-results.md)).

<a id="fn-f-a5"></a>
**f-a5** — Live-probed 2026-09-26, all three apps: "formats" on a record's header opened ListMetadataFormats with the identifier, which read "This is a list of metadata formats available from this archive." and linked each prefix to the whole archive's records. Live-probed 2026-12-28, three apps, two runs: the same. Code: `oai2.xsl` sets `$identifier` from the text of `oai:request` after "identifier=", but that text is the base URL (the arguments are attributes), so the "for the record" branch never shows.
Issue report: [pkp-e2e#304](https://github.com/pkp/e2e/issues/304) ([docs/issues/U19-A5-oai-browser-record-formats-shown-as-archive.md](../../../../docs/issues/U19-A5-oai-browser-record-formats-shown-as-archive.md)).

<a id="fn-f-a6"></a>
**f-a6** — Live-probed 2026-09-26: note q13; "Supporting Agencies", "Rights" and "Source" were saved on a published version's "Metadata" page on each app and reached no `oai_dc`, `oai_marc` or `marcxml` answer. Live-probed 2026-12-28: the same on this version, `rfc1807` included, which had no "monitoring". Code: notes f, v; `sponsor` left `schemas/publication.json` in `718ad72e5` "pkp/pkp-lib#2072 Working prototype of versioning based on new publication entity" (2019-06-26); no adapter reads `supportingAgencies`, `rights` or `source`.

<a id="fn-f-a7"></a>
**f-a7** — Live-probed 2026-09-26, OJS: the same article was typed "Peer-reviewed Article" before its section "Articles" was saved in its window and not after; a second journal's untouched "Articles" gave it ("Article évalué par les pairs" at `…/fr_CA/oai`) until the window was opened and saved unchanged; a section created on screen with "Will not be peer-reviewed" ticked gave none. The saved box is stored as an empty string per language, which the adapter's fallback to `metadata.pkp.peerReviewed` does not replace. Live-probed 2026-12-28, OJS, two runs: the same. Code: note f; the "Peer-reviewed Article" default came with `5d177baa85` (2005-07-30); no adapter reads `metaReviewed`.
Issue report: [pkp-e2e#312](https://github.com/pkp/e2e/issues/312) ([docs/issues/U19-A7-oai-dc-peer-reviewed-type-gone-after-section-save.md](../../../../docs/issues/U19-A7-oai-dc-peer-reviewed-type-gone-after-section-save.md)).

<a id="fn-f-a8"></a>
**f-a8** — Live-probed 2026-09-26: a press record read "{press}; ". Live-probed 2026-12-28, OMP, two runs: the same. Code: note f (OMP appends "; " unconditionally).
Issue report: [pkp-e2e#313](https://github.com/pkp/e2e/issues/313) ([docs/issues/U19-A8-oai-dc-source-keeps-empty-part.md](../../../../docs/issues/U19-A8-oai-dc-source-keeps-empty-part.md)).

<a id="fn-f-a9"></a>
**f-a9** — Live-probed 2026-09-26, OJS, two runs: with "OJS will not be used to publish the journal's contents online." chosen, ListRecords listed the article; its Dublin Core record had no address under "Resource Identifier" or "Relation"; both MARC records kept 856 with the article page; that page sent a signed-out visitor to Login and showed a signed-in Reader "This journal does not publish its content online." (`user/authorizationDenied?message=user.authorization.journalDoesNotPublish`). The question and lean are judgment. RFC1807, and who still gets the addresses: td18. Live-probed 2026-12-28, OJS, two runs: the same. Code: notes f, g, v; `OjsJournalMustPublishPolicy` is not added to the OAI handler.

<a id="fn-f-a10"></a>
**f-a10** — Live-probed 2026-09-26: note q5, step 5. Live-probed 2026-12-28, OJS, two runs: the same. Code: note h (`error()` then `exit()` inside `toXml()`, which `listRecords()` calls while building the answer).
Issue report: [pkp-e2e#335](https://github.com/pkp/e2e/issues/335) ([docs/issues/U19-A10-oai-jats-list-refused-for-one-subscription-article.md](../../../../docs/issues/U19-A10-oai-jats-list-refused-for-one-subscription-article.md)).

<a id="fn-f-a12"></a>
**f-a12** — Live-probed 2026-09-26: note q4. Live-probed 2026-12-28, OJS, two runs: the same. Code: note g.
Issue report: [pkp-e2e#305](https://github.com/pkp/e2e/issues/305) ([docs/issues/U19-A12-oai-marc-records-not-valid-for-their-schemas.md](../../../../docs/issues/U19-A12-oai-marc-records-not-valid-for-their-schemas.md)).

<a id="fn-f-a14"></a>
**f-a14** — Live-probed 2026-09-26, OJS and OPS: an article with the galleys "PDF" (en) and "PDF FR" (fr_CA) read "Language" "en" and "fr_CA", and its French values `xml:lang="fr-CA"`. RFC1807: td2. Live-probed 2026-12-28, OJS and OPS, two runs: the same. Code: notes f, v (`dc:language` the galleys' stored `locale`; `xml:lang` turns `_` into `-`).

<a id="fn-f-a15"></a>
**f-a15** — Live-probed 2026-09-26, OJS: every `oai_marc` and `marcxml` record read `"%26%09%26 %2026                        eng  "`, quotes included. Live-probed 2026-12-28, two runs: the same, "eng" for an article in French too, whose 546 read "fre"; a server on Asia/Tokyo gave the day before, one on America/Vancouver the right day. Code: note g (`datePublished|date_format:"%y%m%d %Y"`; the `%` signs are printed as they stand).
Issue report: [pkp-e2e#306](https://github.com/pkp/e2e/issues/306) ([docs/issues/U19-A15-oai-marc-008-date-percent-signs.md](../../../../docs/issues/U19-A15-oai-marc-008-date-percent-signs.md)).

<a id="fn-f-a17"></a>
**f-a17** — Live-probed 2026-09-26: note q16, OMP and OPS. Live-probed 2026-12-28, three apps: note td6. Code: note e (each app accepts any identifier containing its start and casts the rest with `(int)`).
Issue report: [pkp-e2e#290](https://github.com/pkp/e2e/issues/290) ([docs/issues/U19-A17-oai-malformed-identifier-answers-record.md](../../../../docs/issues/U19-A17-oai-malformed-identifier-answers-record.md)).

<a id="fn-f-a18"></a>
**f-a18** — Live-probed 2026-09-26: note q9. OMP: a format published at 08:28:23Z, deleted at 09:09:59Z and published again read 08:28:23Z; OPS the same with 08:28:36Z and 09:13:38Z; `submissions.last_modified` did not change. Live-probed 2026-12-28, OMP and OPS, two runs: a preprint submitted on the wizard at 07:17:53 and posted at 07:18:24 read 07:17:53, and a list from just before the posting answered "No matching records in this repository"; a book published on screen at 06:45:50 read 06:43:46; title, keywords, license, URL path, contributor and format edits, and a galley deleted, left it; after version 2 the list of changes was empty on OPS and held version 1's formats, deleted, on OMP; the public box unticked and ticked again brought the earlier datestamp back. Code: note e (the datestamp is `ms.last_modified` on OMP, `a.last_modified` on OPS).
Issue report: [pkp-e2e#280](https://github.com/pkp/e2e/issues/280) ([docs/issues/U19-A18-oai-datestamp-stays-after-edit-republish.md](../../../../docs/issues/U19-A18-oai-datestamp-stays-after-edit-republish.md)).

<a id="fn-f-a19"></a>
**f-a19** — Live-probed 2026-09-26, OJS and OPS: note q10; re-walked 2026-12-16, OJS and OPS, two runs, for a section named by its number and then given an abbreviation: note q10. Live-probed 2026-12-28, three apps, two runs: the same, and on a press a series whose "Path" was changed and one that was deleted stayed in ListSets and answered "No matching records in this repository" at both addresses. Code: note j.
Issue report: [pkp-e2e#309](https://github.com/pkp/e2e/issues/309) ([docs/issues/U19-A19-oai-deleted-section-set-lists-nothing.md](../../../../docs/issues/U19-A19-oai-deleted-section-set-lists-nothing.md)).

<a id="fn-f-a21"></a>
**f-a21** — Live-probed 2026-09-26, OJS and OPS: note q19; the record headers read at `…/fr_CA/oai` named "{path}:ARTF". Live-probed 2026-12-28, OJS and OPS, two runs: the same. Code: note j (`getLocalizedAbbrev()` under the request's locale).

<a id="fn-f-a23"></a>
**f-a23** — Live-probed 2026-09-26, OJS, three journals, two runs: note q21; the member without a galley had no `publication_galleys` row. Live-probed 2026-12-28, OJS, two runs: the same. Code: note i.
Issue report: [pkp-e2e#340](https://github.com/pkp/e2e/issues/340) ([docs/issues/U19-A23-oai-driver-set-lists-article-without-galley.md](../../../../docs/issues/U19-A23-oai-driver-set-lists-article-without-galley.md)).

<a id="fn-f-a24"></a>
**f-a24** — Live-probed 2026-09-26, OJS: note q21; the issue report walked this version too (2026-10-01): with one record outside the set the two members were listed with no "Resume"; with two outside, the one member came with "There are more results." ("completeListSize" 2) and "Resume" answered "No matching records in this repository"; on a journal with more than a hundred members the list ended after the first hundred. Live-probed 2026-12-28, with the numbers: td13. Code: note i.
Issue report: [pkp-e2e#341](https://github.com/pkp/e2e/issues/341) ([docs/issues/U19-A24-oai-driver-list-says-more-results.md](../../../../docs/issues/U19-A24-oai-driver-list-says-more-results.md)).

<a id="fn-f-a28"></a>
**f-a28** — Live-probed 2026-12-16, OJS and OPS with pkp/pkp-lib#13144 in, on a scratch journal (server) as its manager: "Twin Notes" saved with the abbreviation "ART" beside "Articles" ("ART"), two runs, and "Collide Notes" saved as "section-{id}" with the id of "Plus Notes" ("+"), three runs; the section window took both and closed on the "Sections" list. ListSets listed `{path}:ART` under "Articles" and under "Twin Notes", and `{path}:section-{id}` under "Plus Notes" and under "Collide Notes"; GetRecord of a "Twin Notes" and of a "Collide Notes" article named the shared set in its header; `set={path}:ART` listed only Articles' live and deleted records, `set={path}:section-{id}` only Plus Notes'. Live-probed 2026-12-28, OJS and OPS, two runs: the same. Code: note j (`getSetJournalSectionId()`, OPS `getSetServerSectionId()`, take the first section whose `setSpec()` matches). The "section-{id}" half came with pkp/pkp-lib#13144; the typed-twice half predates it.

<a id="fn-f-a29"></a>
**f-a29** — Live-probed 2026-12-28, three apps, two runs: a form sent to the plain address of a context with English and French, and of the site, answered "Illegal OAI verb" in a browser and in a client that follows the redirect the usual way; the same form to `…/en/oai`, and to a one-language context's `…/oai`, was answered. The command that sends one: note td17. Code: note c.

<a id="fn-f-a30"></a>
**f-a30** — Live-probed 2026-12-28, OJS, two runs: a contributor added to the published version changed "Author or Creator", and a galley deleted from it took "Format" and "Relation" away, each under the datestamp of the save before (a galley added or replaced was not driven); a journal unticked and ticked again read 07:36:59, deleted 07:37:09, then 07:36:59 again. Code: `PKP\author\Repository::add()` and `PKP\galley\Repository::delete()` do not stamp the publication, and `ArticleTombstoneManager::deleteTombstonesByContextId()` only deletes the tombstones; the datestamp is note e's. The contributor's case is pkp/pkp-lib#13074 ([docs/issues/pkp-lib-13074-contributor-edit-keeps-last-modified.md](../../../../docs/issues/pkp-lib-13074-contributor-edit-keeps-last-modified.md)).

<a id="fn-f-a31"></a>
**f-a31** — Live-probed 2026-12-28, OJS and OPS, two runs, on a context in English and French with a section "Two Names" ("Deux noms") of a different abbreviation in each: an article unpublished on English screens left `…/fr_CA/oai` naming the section twice, and one unpublished on French screens was missing from the set at `…/en/oai`; the context's own set listed both. The same with "+" and "PF". Code: note j.

<a id="fn-f-a32"></a>
**f-a32** — Live-probed 2026-12-28, OJS, two runs: note td14. The issue's "Delete" answered 200, and the server log had "Plugin APP\plugins\generic\driver\DRIVERPlugin failed to handle the hook ArticleTombstoneManager::insertArticleTombstone", a TypeError: `APP\issue\Repository::get()` was given null for its `int $id`. No crash word: the request itself succeeds. Code: note i (`isDRIVERArticle()`).

<a id="fn-f-a33"></a>
**f-a33** — Live-probed 2026-12-28, OJS (a journal whose articles had no galley file) and OMP, two runs: after "Remove", the site-wide list and GetRecord gave the deleted records with the removed context's `setSpec`, ListSets did not name it, and `set` with it answered "No matching records in this repository". A removed preprint server leaves no deleted records (OPS4). Question and lean are judgment. Code: note n.

<a id="fn-f-omp1"></a>
**f-omp1** — Live-probed 2026-09-26: note q7; a format set "Not Available" in its "Format Availability" window left the live list; "Available" again brought it back. Live-probed 2026-12-28, two runs: the same, GetRecord answering its deleted record meanwhile. Code: note e (`publication_formats`, `pf.is_available = 1`); the OMP Dublin Core adapter works on a publication format (note f).

<a id="fn-f-omp2"></a>
**f-omp2** — Live-probed 2026-09-26: note q6, the OMP part; the press's records were listed on every scratch press. Live-probed 2026-12-28, OMP, two runs: the same. Code: note o; the OJS/OPS exclusion is pkp/pkp-lib#6503.

<a id="fn-f-omp6"></a>
**f-omp6** — Live-probed 2026-09-26: note q10; the deleted record's set name keeps the space, and the seeded press's series read " Monographs" and " Textbooks" at `…/fr_CA/oai`. Live-probed 2026-12-28, OMP, two runs: the same. Code: note j.
Issue report: [pkp-e2e#334](https://github.com/pkp/e2e/issues/334) ([docs/issues/U19-OMP6-oai-series-set-name-leading-space.md](../../../../docs/issues/U19-OMP6-oai-series-set-name-leading-space.md)).

<a id="fn-f-omp10"></a>
**f-omp10** — Live-probed 2026-12-28, OMP, two runs: GetRecord answered "No matching identifier in this repository" for a format set "Not Available" and then its book unpublished, or its press unticked under Hosted Presses, and still after the book was published again or the press ticked; for the format of an unpublished book published again with a future "Date Published" (a preprint server keeps the deleted record); for version 1's format once the press was unticked and ticked again; and for a format deleted on a published book ("Are you sure you wish to delete this item? This action cannot be undone."). Code: note n; `PublicationFormatTombstoneManager::insertTombstonesByPublicationId()`, `insertTombstonesByPress()`, `deleteTombstonesByPressId()`, `APP\publication\Repository::publish()`.

<a id="fn-f-omp11"></a>
**f-omp11** — Live-probed 2026-12-28, OMP, two runs: a format set "Not Available" in a book never published, and in an unpublished version 2, was listed as deleted at both addresses; version 2's was gone once that version was published. Code: `PublicationFormatGridHandler::setAvailable()` inserts the tombstone whatever the publication's status.

<a id="fn-f-omp12"></a>
**f-omp12** — Live-probed 2026-12-28, OMP, two runs: on a press renamed on "Masthead", and on one in English and French with a book unpublished on English and then on French screens, ListSets gave the press last and by the stored name, while Identify gave the present one; with the last such book published again it was first, by its present name. A journal and a preprint server stayed first under the present name. Code: note j (`getSets()`).

<a id="fn-f-omp13"></a>
**f-omp13** — Live-probed 2026-12-28, OMP, two runs: with a copyright holder, year and license on the version, "Rights Management" gave the format's sales rights alone, and there was no such row for a format without any. The question and lean are judgment. Code: note f (`dc:rights`).

<a id="fn-f-ops3"></a>
**f-ops3** — Live-probed 2026-09-26: "Working Paper" typed in a section's "Identify items posted in this section as a(n)"; its preprint's record read the two eu-repo words only, and the preprint's page, signed out, did not show the words. Live-probed 2026-12-28, OPS, two runs: the same. Code: note f; ops `512707bc6d` "Additional changes to OAI in PPS" (2019-11-21) removed `getIdentifyType()` from the adapter; the section form still offers the field (`sectionForm.tpl`, `manager.sections.identifyType`).

<a id="fn-f-ops4"></a>
**f-ops4** — Live-probed 2026-09-26, all three apps, two runs: after "Remove" under Administration › Hosted Journals ("Are you sure you want to permanently delete … and all of its contents?", "OK"), site-wide GetRecord of a posted preprint answered "No matching identifier in this repository" and no tombstone row was left; a removed journal's and press's items read as deleted, with a tombstone row each. Live-probed 2026-12-28, three apps, two runs: the same. Code: note n.
Issue report: [pkp-e2e#302](https://github.com/pkp/e2e/issues/302) ([docs/issues/U19-OPS4-removed-preprint-server-no-deleted-records.md](../../../../docs/issues/U19-OPS4-removed-preprint-server-no-deleted-records.md)).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| The OAI address and the site-wide address {OJS} | {journal address}/oai, {site address}/index.php/index/oai | ROUTE-044 |
| The OAI address and the site-wide address {OMP} | the same addresses on a press | ROUTE-064 |
| The OAI address and the site-wide address {OPS} | the same addresses on a preprint server | ROUTE-079 |
| The install's OAI configuration (on/off, repository identifier, records per answer) | the configuration file's OAI section; the installer's "OAI Settings" | SET-055 |
| "DRIVER" and its `driver` set {OJS} | Settings › Website › "Plugins", "Generic Plugins" | PLUG-013 |
| "Dublin Core 1.1 metadata", the schema the Dublin Core format reads | Settings › Website › "Plugins", "Metadata Plugins" | PLUG-036 |
| "DC Metadata Format" (`oai_dc`) | "OAI Metadata Format Plugins" | PLUG-037 |
| "MARC Metadata Format" (`oai_marc`) {OJS} | "OAI Metadata Format Plugins" | PLUG-038 |
| "MARC21 Metadata Format" (`marcxml`) {OJS} | "OAI Metadata Format Plugins" | PLUG-039 |
| "RFC1807 Metadata Format" (`rfc1807`) {OJS} | "OAI Metadata Format Plugins" | — |
| "JATS Metadata Format" (`jats`) and its "Settings" window {OJS} | "OAI Metadata Format Plugins" | PLUG-040 |
| "Enable OAI" {OJS OPS} | Settings › Distribution › "Access" (the Access tab's other fields are *Subscriptions & open access control*'s) | — |
| The browser view | `lib/pkp/xml/oai2.xsl`, loaded by every answer | — |

## Reference — code anchors

- Protocol (shared): `lib/pkp/classes/oai/{OAI,OAIConfig,OAIUtils,OAIRecord,OAIIdentifier,OAIRepository,OAIResumptionToken,OAISet,OAIMetadataFormat,PKPOAIDAO}.php` · `lib/pkp/classes/plugins/OAIMetadataFormatPlugin.php` · `lib/pkp/xml/oai2.xsl`
- Handlers: `ojs|omp|ops/pages/oai/{index,OAIHandler}.php`
- App repositories and DAOs: `ojs/classes/oai/ojs/{JournalOAI,OAIDAO}.php` · `omp/classes/oai/omp/{PressOAI,OAIDAO}.php` · `ops/classes/oai/ops/{ServerOAI,OAIDAO}.php` · set names: `ojs|ops/classes/section/Section.php::getLocalizedAbbrev()`, `lib/pkp/classes/core/traits/LocalizedData.php`
- Deleted records: `ojs/classes/article/ArticleTombstoneManager.php` · `omp/classes/publicationFormat/PublicationFormatTombstoneManager.php` · `ops/classes/preprint/PreprintTombstoneManager.php` · `lib/pkp/classes/tombstone/{DataObjectTombstone,DataObjectTombstoneDAO,DataObjectTombstoneSettingsDAO}.php` · callers `ojs/classes/submission/Repository.php`, `ojs/classes/controllers/grid/issues/IssueGridHandler.php`, `omp/classes/publication/Repository.php`, `omp/controllers/grid/catalogEntry/PublicationFormatGridHandler.php`, `ops/classes/submission/Repository.php`, `*/classes/services/ContextService.php`
- Dublin Core: `lib/pkp/plugins/oaiMetadataFormats/dc/{PKPOAIMetadataFormatPlugin_DC,PKPOAIMetadataFormat_DC}.php` · `ojs|omp|ops/plugins/oaiMetadataFormats/dc/` · `lib/pkp/plugins/metadata/dc11/` · `ojs/plugins/metadata/dc11/filter/Dc11SchemaArticleAdapter.php` · `omp/plugins/metadata/dc11/filter/Dc11SchemaPublicationFormatAdapter.php` · `ops/plugins/metadata/dc11/filter/Dc11SchemaPreprintAdapter.php`
- MARC (OJS): `plugins/oaiMetadataFormats/marc/{OAIMetadataFormatPlugin_MARC,OAIMetadataFormat_MARC}.php`, `templates/record.tpl` · `plugins/oaiMetadataFormats/marcxml/{OAIMetadataFormatPlugin_MARC21,OAIMetadataFormat_MARC21}.php`, `templates/record.tpl`
- RFC1807 (OJS): `plugins/oaiMetadataFormats/rfc1807/{OAIMetadataFormatPlugin_RFC1807,OAIMetadataFormat_RFC1807}.php`
- JATS (OJS): `plugins/oaiMetadataFormats/oaiJats/{OAIMetadataFormatPlugin_JATS,OAIMetadataFormat_JATS,OAIJatsSettingsForm}.php`, `templates/settingsForm.tpl` · `plugins/generic/jatsTemplate/JatsTemplatePlugin.php::callbackFindJats()`
- DRIVER (OJS): `plugins/generic/driver/{DRIVERPlugin,DRIVERDAO}.php`
- Settings: `ojs|ops/classes/components/forms/context/AccessForm.php` · `ojs|ops/schemas/context.json` (`enableOai`) · `lib/pkp/classes/components/forms/context/PKPDoiSetupSettingsForm.php` · `lib/pkp/controllers/grid/plugins/PluginGridCellProvider.php` · `config.TEMPLATE.inc.php` `[oai]` · `lib/pkp/classes/install/form/InstallForm.php`
- Access: `lib/pkp/classes/handler/PKPHandler.php::authorize()` · `lib/pkp/classes/security/authorization/RestrictedSiteAccessPolicy.php` · `lib/pkp/classes/core/PKPPageRouter.php::route()`, `handleAuthorizationFailure()` · `lib/pkp/classes/core/PKPSessionGuard.php`
- Locale: `ojs|ops/locale/en/manager.po` (`manager.setup.enableOai*`) · `lib/pkp/locale/en/manager.po` (`plugins.categories.oaiMetadataFormats`) · plugin `locale/en/locale.po` files · `ojs/locale/en/locale.po` (`metadata.pkp.peerReviewed`) · `omp/locale/en/locale.po` (`rt.metadata.pkp.dctype`)
