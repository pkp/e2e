---
name: search
status: verified
---

# Search

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Search is how a reader who does not know where an article lives finds it:
by a word from its title, its abstract, its keywords, a contributor's name
or the text of its files (Rule 3). The reader types
words into the Search page (reached from the "Search" link in the header
of every reader-facing page inside a journal), presses "Search", and gets a list of published
articles that match, each linking to its landing page, with the option to
narrow by author and by publication date and to page through long lists. Behind the page
sits the **search index**: the site's own copy of the searchable words of
every article, refreshed in the background when an article is
published, unpublished or edited, and rebuildable from the command line. This spec
owns the Search page and its forms in the three applications (a press's
is a different page with its own wording, [OMP2](#omp2)), the results
list, the refinements, the paging, the site-wide search across journals,
the index and what keeps it current, and the search box on a preprint
server's home and Archives pages. It does not cover the editorial
dashboard's "Search submissions" box, which finds submissions in the
workflow rather than published content (see
[Submissions dashboard](U23-submissions-dashboard.md#search)); browsing
published content by category (*Categories*), by section or series
(*Sections*) or through a press's catalog (*Catalog browse*); or the
"Search Indexing" settings (Settings › Distribution) that shape what
outside search engines see (*Search-engine metadata & analytics*).

## Actors & permissions

Search is a public reader surface. A **visitor** is anyone using the site
without signing in; a signed-in user of any role searches exactly as a
visitor does and gets the same results (Rule 15). "The Search page" is the
page headed "Search" inside a journal; "the site-wide Search page" is the
same page opened at the site level, outside any journal, on a site that
hosts several journals (Rule 10). A journal "publishes online" unless its
Distribution settings say otherwise (Rule 13). <sup>a</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Open the Search page** | • Any visitor, and any signed-in user, while the journal publishes online<br>• On a journal that does not publish online {OJS}: a signed-in Site Administrator, Journal Manager, Journal Editor, Production Editor, Section Editor, Guest Editor, Subscription Manager, or a holder of an assistant-level role (Copyeditor, Layout Editor, Proofreader, Designer, Indexer, Funding Coordinator, Marketing and Sales Coordinator, Editorial Board Member) gets the page, though no search on it finds anything (Rule 13). Anyone else who is signed in (a Reader, Author, Translator or Reviewer, or a user with no role in the journal) gets the sentence of Rule 13 instead. A visitor is sent to the Login page [OJS3](#ojs3)<br>• A press has no such gate. A preprint server's gate cannot be reached from its settings screen [OPS2](#ops2) (Rule 13) <sup>l</sup> <sup>td24</sup> |
| **Open the site-wide Search page** | • Any visitor, by typing its address (Rule 10 gives its form); no link on the site's pages leads there <sup>i</sup> <sup>td15</sup> |
| **Search, refine by author or date, page through results** | • Anyone who can open the page. There is nothing to sign in for and nothing a role adds <sup>a</sup> <sup>td7</sup> |
| **See an article that is not published in the results** | • Nobody, whatever their role: the results hold only articles that are published (Rule 2) <sup>c</sup> <sup>td22</sup> |
| **Open a found article** | • Anyone, on an open-access article. On a journal whose content is behind subscriptions, the result is listed for everyone and the article page itself decides what the reader may open (Rule 16) <sup>f</sup> |
| **Rebuild the search index** | • The site's system administrator, from the command line on the server, with the tool named in the Reference table at the end of this spec; no screen offers it (Side effects) <sup>o</sup> |
| **Change what search covers and how it runs** | • The system administrator, in the configuration file (Settings that modify behavior). The Journal Manager sets the results-per-page count and, on a journal, the publishing mode, on the settings screens that section names <sup>n</sup> |

## Fields & validation

Nothing on the Search page is required and nothing is validated: any text,
or none, is accepted, and a date filter is simply applied or not (Rule 9).
The form works with the page's address, so a search can be bookmarked and
shared. <sup>b</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Search box** (the empty box shows the hint text "Search" inside it; its label, "Search articles for", "Search preprints for" on a server, is read out by a screen reader and not shown) | No | The words to look for (Rule 4). Left empty, or holding only spaces, the page behaves as Rule 5 says. Reloaded with results, the box still holds the words searched. {OJS OPS} <sup>b</sup> <sup>td1</sup> |
| **Advanced filters › Published After** (three selects, each starting blank; "Year", "Month" and "Day" are read out by a screen reader and not shown) | No | Keeps only articles published on or after the chosen day (Rule 9). The Year list follows the publication dates entered on the journal's articles, published or not (Rule 9) ⚠ [A15](#a15). The Month list reads "Jan" to "Dec" in English whatever language the site is read in ⚠ [A24](#a24). A Year alone, or a Year and a Month, is enough: the filter starts on the first day of that year or month, but the selects then come back with an earlier date ⚠ [A1](#a1). A Month or Day without a Year is ignored and the selects go blank. The Day list offers 1 to 31 for every month; a day the month lacks rolls over: 31 September is applied as 1 October ⚠ [A14](#a14). {OJS OPS} <sup>h</sup> <sup>td13</sup> |
| **Advanced filters › Published Before** (the same three selects) | No | Keeps only articles published on or before the chosen day (Rule 9). Same Year list ⚠ [A15](#a15) and Month list ⚠ [A24](#a24), same blank Month or Day (the filter then runs to the end of that year or month and a little past it, Rule 9), same earlier date on return ⚠ [A1](#a1) and same handling of an impossible day ⚠ [A14](#a14). {OJS OPS} <sup>h</sup> <sup>td13</sup> |
| **Advanced filters › By Author** (a text box) | No | Words to look for in the contributors' names and biographies only; matched as Rule 4 says. Works alone or together with the search box: an article must then satisfy both, except that words joined by "OR" in one of the two boxes no longer narrow the list when the other holds plain words: two authors joined by "OR" beside a word in the search box list every article holding that word, whoever wrote it. Round brackets around the "OR" pair make both boxes count again. On a server it also finds a preprint by a word of its keywords. Reloaded with results, the box still holds the words. {OJS OPS} <sup>b</sup> <sup>td7</sup> |
| **Advanced filters › By Journal** (a select, first entry blank) | No | On the site-wide Search page of a journal site only (Rule 10): limits the results to one journal and stays chosen on every page of results. Inside a journal the select is absent, and a press or preprint server site never shows one ⚠ [A10](#a10). {OJS} <sup>i</sup> <sup>td15</sup> |
| **"Search"** button | — | Runs the search with the boxes and filters as they stand. |
| Press: **search box** and **"Search"** button, at the foot of the Search page | No | The box shows no label and no hint text; a screen reader reads it out as "Search Query". The press's Search page carries only these two controls, under the results (on the page as first opened, right under "0 Titles"), and no Advanced filters [OMP2](#omp2). <sup>b</sup> <sup>td1</sup> |
| Preprint server: **search box** and **"Search"** button in the archive header | No | On the server's home page and its Archives page, the list of all preprints (Rule 17). The box shows no label and no hint text; a screen reader reads it out as "Search Query". Submitting it opens the Search page with the results for the typed words. {OPS} <sup>p</sup> <sup>td26</sup> |

## Rules & state

1. **Where the Search page lives.** Every reader-facing page inside a
   journal (the home page, About, Login, Register, the archive or catalog,
   an article's landing page, Contact, Submissions) carries a "Search" link
   in its header, beside the navigation menu. The link is absent on the
   Search page itself and on the site's own pages outside any journal, and
   the Dashboard, My Submissions and the reviewer dashboard have their own
   header without it. In a narrow window the link is folded away with the
   menus, behind "Open Menu". The header belongs to
   [Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)
   (its Rule 15b for the narrow window); this spec owns the page the link
   opens.
   The link opens the Search page: breadcrumb and heading "Search",
   the search box, the Advanced filters (on a journal or server) and the
   "Search" button, with the results below (on a press, above the box).
   <sup>a</sup>
2. **Only published articles are found.** An article is in the results only
   while it is published, and on a journal only while the issue it belongs
   to is published too (Rule
   12 for what happens when a newer version is unpublished). A submission still in the
   workflow, a version scheduled for a future issue, an unpublished article,
   a declined one
   and a deleted one are never listed, for any user (Actors & permissions).
   A published article cannot be declined or deleted as it stands: it is
   unpublished first ("Unpublish", "Unpost" on a server), and that already
   takes it out of the results. The decline
   itself is described in [Submission stage](U25-submission-stage.md).
   <sup>c</sup> <sup>td22</sup>
3. **What text is searched.** The search box finds words in the texts
   the first two bullets below name, in every language the article carries
   metadata in, whatever language the site is being read in. The words are
   those of the version readers see. <sup>c</sup> <sup>td4</sup>
   - **Searched, of the article's own details**: its title (on a journal or
     server with its prefix and subtitle; on a press the title alone, so a
     word that stands only in a book's prefix or subtitle finds nothing),
     its abstract, its keywords, subjects, disciplines, type and coverage,
     and its contributors' given names, family names, Preferred Public
     Names and biographies. A contributor who has a Preferred Public Name
     is found by all three names. The formatting of an abstract is searched
     as if it were part of its text: "strong" finds every article with a
     bold word there, "href" one with a link and "amp" one with an "&", and
     a phrase in quotation marks is not found when one of its words is bold
     or an "&" stands inside it. On a press an "&" in the title does the
     same. <sup>c</sup> <sup>td4</sup>
   - **Searched, of its files**: the text of the article's galleys (a
     book's publication-format files), when the file is plain text, HTML or
     XML. A PDF, PostScript or Word galley is searched only on a site whose
     system administrator has set up a converter for it (Settings that
     modify behavior). In an HTML or XML galley, two words with nothing but
     tags between them on one line of the file, such as the last of one
     paragraph and the first of the next, are read as one word, so neither
     finds the article there; paragraphs on lines of their own are searched
     rightly. The galleys of superseded versions count too
     ⚠ [A7](#a7). <sup>c</sup> <sup>td6</sup>
   - **Not searched**: a contributor's affiliation, the section's or
     series' name and the supporting agencies. <sup>c</sup> <sup>td4</sup>
4. **How words match.** Matching is on whole words, and a word finds only
   itself: "publi" does not find "Publications", "publication" does not
   find "publications", "study" does not find "studies" and "child" does
   not find "Children". Capitalisation does not matter. Nothing on the page
   explains these rules. <sup>d</sup> <sup>td2</sup>
   - **Part of a word**: an asterisk stands for any letters, with at least
     two letters typed beside it: "publi*" finds "publications", "p*" finds
     nothing. <sup>d</sup> <sup>td2</sup>
   - **Several words**: an article is listed when it holds every typed
     word, each in any of its searched texts. "OR" between two words lists
     the articles holding either; "NOT" before a word, or "-" in front of
     it, leaves out the articles holding that word; "AND" and "+" change
     nothing; round brackets group words. A word that stands beside an "OR"
     pair without brackets decides alone: "harbour study OR survey" lists
     every article holding "harbour". A word joined by "OR" cannot be left
     out as well: "harbour OR NOT survey" and "harbour OR -survey" list what
     "harbour OR survey" lists. "NOT" with nothing else typed finds
     nothing. When a bracket follows a word with no space before it, as in
     "article(s) harbour", everything typed after the closing bracket is
     ignored; with a space before the bracket, "article (s) harbour", both
     words count. The three operators work in capitals or small
     letters and are
     read in the language the site is shown in (in French "ET", "OU" and
     "SAUF"). <sup>d</sup> <sup>td2</sup>
   - **Words that must stand together**: words inside quotation marks are a
     phrase, found only where they stand together in that order. Only
     straight quotation marks, and both of them, make a phrase: with curly
     ones, as a phone or a word processor types them, or with one left
     unclosed, the words are searched separately. Words
     joined with no space by a hyphen, a full stop, "&" or another
     punctuation mark are read the same way: "harbour-children" finds a text
     holding "harbour children" as well as one holding "harbour-children",
     and not one holding "children harbour". Dropped words (next bullet)
     standing between them are not counted. Quotation marks, commas,
     brackets and other marks around a single word are ignored. <sup>d</sup>
     <sup>td3</sup>
   - **Dropped words**: common English words ("the", "of", "and", "or",
     "about", "new", "first", "value", "however"; several hundred in all),
     words shorter than three letters (Settings that modify behavior) and
     words made only of digits ("2024") are not searched. Typed alone they
     find nothing, although a title holds them; typed beside another word
     they change nothing. The list of common words is English whatever
     language the site is read in: in French, "les" is searched like any
     other word. <sup>d</sup> <sup>td3</sup>
   - **Accents**: on a site running on PostgreSQL, "etude" does not find
     "étude", nor "étude" "etude". <sup>d</sup> <sup>td2</sup>
5. **The bare Search page.** Opening the Search page, or pressing "Search"
   with the boxes empty (or holding only spaces), lists nothing. A journal
   or a server reads "No Results" under the form, and does so even when a
   date filter is set: a date alone finds nothing. The "By Author" box alone
   is enough to search. A press shows "0 Titles" and the search box, with no
   sentence. <sup>e</sup> <sup>td8</sup>
6. **What a result shows.** Each result is a short summary of the article,
   without galley links: the title (with subtitle), the contributors in one
   line with their role in brackets ("Ada Smith, Cleo Jones (Author)"), the
   page numbers when the article has them, the published date, which a
   journal's issue page does not print, and the cover image when the article
   has one. On a server the result also lists the
   preprint's keywords under its contributors, and the date line opens
   with the download count ("Downloads: {count} - Submitted {date} -
   Posted {date}") and ends, for a preprint with more than one posted
   version, in "Versions: {count}". The title opens the article's landing page
   (*Article landing page & reading*; on a press the catalog's book page,
   *Monograph landing page*). On the site-wide page of a journal site the
   journal's name appears under each title; a press or server site shows
   no such name (Rule 10). On a press the results are book summaries two to
   a row, each with its cover (a default one when the book has none), its
   position in the series when it has one, title, contributors and date
   [OMP2](#omp2).
   <sup>f</sup> <sup>td9</sup>
7. **Counts and the empty result.** Above the results, a journal or server
   carries a status line that only a screen reader (or the browser's
   accessibility inspector) shows: "Found one item." when one
   article was found; with more than one, it reads out a raw code
   instead of the count ⚠ [OJS1](#ojs1) ⚠ [OPS1](#ops1). Under the results sits the visible line
   "{from} - {to} of {total} items", whatever the count, on a press too.
   When nothing matches, a notice reads "No Results". A press has neither
   the status line nor that notice. Under its heading it always shows a
   visible "{N} Titles" count ("0 Titles", "1 Titles"), and after a search
   the line "{N} titles were found which
   matched your search for "{words}"." (or "One title was found which
   matched your search for "{words}"."), followed by a "Search again"
   link that jumps to the search box at the foot of the page; when nothing
   matches, "No titles were found which matched your search for "{words}"."
   with the same link [OMP2](#omp2). <sup>g</sup> <sup>td10</sup>
8. **Paging.** Results come 25 to a page, or whatever the journal's "Items
   per page" setting says (Settings that modify behavior). Under the list
   sit "{from} - {to} of {total} items" and the page links: "<<" and "<" to
   go back, the page numbers, ">" and ">>" to go forward; the current
   page's number is plain text among them. At most ten page numbers show at
   once, or as many as the journal's "Page links" setting says. Moving
   between pages keeps the
   searched words, the "By Author" words, the date filters and the site-wide
   page's journal choice; the form
   shows them still. A sort or refinement carried only in the address
   is not kept (Rule 14). Page links appear only when there is more than one page.
   <sup>g</sup> <sup>td11</sup>
   - **A page number beyond the last page**, in a bookmarked or shared
     address: a journal or server shows "No Results" with the searched
     words kept. A press shows the count and the "titles were found"
     sentence with no book under them, and a line of the form "201 - 1 of 1
     items". <sup>g</sup> <sup>td11</sup>
   - **A page number that is not a number** gives a completely empty page
     instead, on every search and on the bare page: no
     heading, no search form, no message of any kind ⚠ [A13](#a13).
     <sup>g</sup> <sup>td11</sup>
9. **The date filters** {OJS OPS}. "Published After" keeps
   articles published on the chosen day or later, "Published Before"
   those published on the chosen day or earlier, so the same day in both
   keeps the articles of that one day. Both go by the
   article's published date as shown in its summary, and only narrow a
   search that has words in the search box or "By Author" (Rule 5). A press
   has no date filters [OMP2](#omp2). <sup>h</sup> <sup>td12</sup>
   - **A Year alone, or a Year and a Month**, is applied. "Published After"
     starts on the first day of the year or month. "Published Before" runs
     to its last day and a little past it: a Year alone takes in 1 January
     of the next year, and a Year and Month one to four days of the next
     month (January to 1 February, June to 2 July, February to 3 or 4
     March). After the search the selects show a date the
     reader never chose, and pressing "Search" again searches by that date
     ⚠ [A1](#a1). <sup>h</sup> <sup>td13</sup>
   - **A Year and a Day without a Month**: "Published After" takes that day
     of January, "Published Before" that day of December. After the search
     the selects show that day of December of the year before ⚠ [A1](#a1).
     <sup>h</sup> <sup>td13</sup>
   - **A Month, a Day or both without a Year** are
     ignored and the selects go blank. <sup>h</sup> <sup>td13</sup>
   - **A day the month does not have**: the Day list offers 1 to 31 whatever
     the month; such a day is applied, and shown, as the
     following month's date: 31 September becomes 1 October ⚠ [A14](#a14).
     <sup>h</sup> <sup>td14</sup>
   - **The Year lists** run from the earliest to the latest publication date
     entered on any version of any of the journal's articles, published or
     not: an unpublished article backdated to an earlier year widens
     the lists ⚠ [A15](#a15). On the site-wide page (Rule 10) they cover
     every journal of the site or, once a journal chosen in "By Journal" has
     been searched, that journal alone. On a journal where no publication date has ever
     been entered, the lists offer only blank entries and the page still
     opens, reading "No Results". <sup>h</sup> <sup>td14</sup>
10. **Site-wide search.** On a site that hosts several journals, the Search
    page opened at the site level searches the whole site at once;
    whether a journal's own configuration should govern whether its content
    appears there is an open question ⚠ [A16](#a16). Each result opens in
    its own journal. On a journal site each result
    carries its journal's name under the title, and the Advanced filters
    gain a "By Journal" select listing the enabled journals, one that does
    not publish online included ⚠ [OJS5](#ojs5); choosing one limits
    the results to it, and the choice stays, in the select and on every page
    of results. A press or preprint server site has the site-wide page
    too, but no such select and no press or server name under the results,
    so results from different presses cannot be told apart ⚠ [A10](#a10).
    <sup>i</sup> <sup>td15</sup>
    Nothing links to the site-wide page: the header's
    "Search" link exists only inside a journal (Rule 1), so the page is
    reached by typing its address: the site's own address followed by
    /index.php/index/search, with no journal's path in between (for
    example https://example.org/index.php/index/search).
    The address the browser shows once the site's home page has opened is
    /index.php/index, with a language code after it on a site with several
    languages (/index.php/index/en). Adding /search to that address opens
    the site-wide page; adding /index/search gives a page-not-found error.
    On a site with one enabled journal the site's address opens that
    journal instead, and the site-wide page opens only by its full address.
    <sup>i</sup> <sup>td15</sup>
11. **Order of results.** The article in which the typed words occur most
    often comes first, counting every occurrence in its searched texts,
    galley text included. Articles with the same number of occurrences
    follow each other in no order a reader can rely on. No control on the page
    changes the order; another sort can be asked for
    only through the page's address (Rule 14). <sup>j</sup> <sup>td16</sup>
12. **The index stays current.** Three things decide whether a search lists
    an article: that it is published (Rule 2), which counts at once; the
    words the index holds for it, which the site's background jobs refresh;
    and the filters, which read the article itself. On a live site the jobs
    run within moments; on a test install only when somebody runs them (the
    scenarios' footnote says how). <sup>k</sup> <sup>td17</sup>
    - **Publishing** an article (or a new version of it) queues a refresh,
      and the article is findable once that has run at the latest. It is
      findable at once when the index already holds its words, as it does
      when a job queued by an earlier save of the article's pages or files
      has run. <sup>k</sup> <sup>td17</sup>
    - **Unpublishing** removes the article from the results at once, and
      queues a refresh that empties its words from the index. Published
      again before that job has run, the article is listed again at once;
      published again after it has run, with nothing saved in between, only
      once the new refresh has run.
      Unpublishing the issue that holds it, and publishing the issue again,
      behaves the same way {OJS}. <sup>k</sup> <sup>td17</sup>
      <sup>td20</sup>
    - **Saving a change** to a published article without republishing it (a
      corrected title or abstract, a keyword, a galley file) queues the same
      refresh: the result shows a new title at once, and once the jobs have
      run search finds the new words and no longer the old ones. On a
      press, "Change File" on a publication format adds a second file beside
      the first, so the words of both find the book. A
      contributor who is added, renamed or removed is the exception: the
      result line changes at once, but search keeps to the old names until
      something else about the article is saved, it is published again, or
      the index is rebuilt ⚠ [A3](#a3). <sup>k</sup> <sup>td18</sup>
    - **A published date** saved the same way (on the workflow's "Issue"
      page, "Date Published"; a press's "Catalog Entry" page, "Date
      Published"; a server's "Preprint entry" page, "Date Posted") shows in
      the result, and the date filters (Rule 9) follow it, at once.
      <sup>k</sup> <sup>td18</sup>
    - **Several versions**: only the details of the version readers see are
      searched. Once a new version is published and the jobs have run, its
      words find the article and the words only the older version had do
      not. The galley text of superseded versions still does ⚠ [A7](#a7). When the
      newest of two published versions is unpublished, the article stays
      listed, under the older version's title at once and by the older
      version's words once the jobs have run. <sup>k</sup> <sup>td19</sup>
    - **Imported content**: an article, book or preprint brought in
      published by a Native XML import is found once the jobs have run.
      <sup>k</sup> <sup>td21</sup>
    - **A deleted file**: once the jobs have run, the words of a deleted
      galley file no longer find the article or preprint. On a press the
      words of a deleted publication-format file, or of a whole deleted
      format, go on finding the book until the index is rebuilt, or until
      the book is unpublished and the background jobs run before it is
      published again. <sup>k</sup> <sup>td23</sup>
13. **A journal that does not publish online** {OJS}. When the journal's
    Distribution settings set the publishing mode to "OJS will not be used
    to publish the journal's contents online.", the Search page is gated. A
    visitor who opens it is sent to the Login page, with no word about why
    ⚠ [OJS3](#ojs3). Anyone else who is signed in (a Reader, Author,
    Translator or Reviewer, or a user with no role in the journal) gets,
    instead of the page, the sentence "This journal does not publish its
    content online." The roles listed in Actors & permissions still get
    the page, but every search on it reads "No Results", the journal's
    published articles included, and the site-wide page lists none of them.
    The header's "Search" link is shown regardless. A press has no
    publishing mode and no such gate. A preprint server is built with the
    same gate for its posting mode "OPS will not be used to post the
    server's contents online.", but that choice cannot be stored from the
    server's settings screen, so the gate is never met ⚠ [OPS2](#ops2).
    <sup>l</sup> <sup>td24</sup>
14. **Refinements no control offers.** The page also honours refinements
    typed into its address that no control on it offers
    ⚠ [A8](#a8). A bookmarked or shared address can carry them; a reader
    working the page never meets them, and no scenario exercises them.
    Paging drops the sort and the refinements. Footnote m has every name.
    <sup>m</sup> <sup>td25</sup>
    - **Words for one kind of text** {OJS OPS}: words to find in the title
      only (`search?title=harbour`), in the abstract only, in the galley
      text only, in the disciplines, the subjects and keywords, the type or
      the coverage.
      <sup>m</sup> <sup>td25</sup>
    - **A sort**, ascending or descending
      (`search?query=harbour&orderBy=title&orderDir=asc`, or `desc`): by
      contributor (by the given name of the first one listed), by title, by
      published date or by popularity (all time or the last month), on a
      journal also by the issue's date, and on the site-wide page by the
      journal's, press's or server's name.
      A sort the page does not know is ignored and the results come in their
      usual order (reversed when the address asks for ascending).
      <sup>m</sup> <sup>td25</sup>
    - **A popularity sort** (`orderBy=popularityAll`) opens a completely
      blank page on a press unless the search finds exactly one book, and on
      a journal or server when the search finds nothing or no words are
      given. <sup>m</sup> <sup>td25</sup>
    - **The keywords of one given article**: on a journal,
      `search/similarDocuments?articleId=` and the article's number opens
      the Search page with that article's keywords already searched. On a
      server that address, with `preprintId=`, opens a blank page for a
      posted preprint (no page links to it); a press answers "404 Not
      Found". <sup>m</sup> <sup>td25</sup>
15. **Signing in changes nothing.** A signed-in user, whatever their roles,
    sees the same Search page and the same results as a visitor: no extra
    filter, no unpublished content (Rule 2), no personal history. The only
    role-dependent behavior is the gate of Rule 13. <sup>a</sup>
16. **What a found article opens** {OJS}. On a journal that restricts
    content to subscribers, articles in restricted issues are listed like
    any other, with no lock or note in the result. Whether the reader may
    open the article is decided on the article page by the subscription
    rules (*Subscriptions & open access control*). <sup>f</sup>
    <sup>td9</sup>
17. **The archive header's search box** {OPS}. A preprint server's home
    page and its Archives page (the list of all preprints) carry an archive
    header: a grey panel whose contents are centred and stacked. On the home
    page it stands above "Latest preprints", on Archives under the heading.
    First in it comes the search box, without a visible label, with the
    "Search" button beside it, and on a line below them the top-level
    category links (the category links belong to *Sections*, which owns those
    two pages). The box is empty
    whenever the page is opened; going back to the page with the
    browser's Back button shows the words typed there before. Submitting
    it opens the Search page with the typed words in the box and their
    results below. The box is built to
    hide while the server's posting mode says it will not post online, a
    state the settings screen cannot store (Rule 13, [OPS2](#ops2)).
    <sup>p</sup> <sup>td26</sup>

## Side effects

- Searching writes nothing: no log entry, no notification, no email, and
  no record of what was searched. <sup>a</sup>
- Publishing or unpublishing a version of an article, and saving a change
  to one of its publication pages (but not "Contributors", [A3](#a3)) or
  galley files, queues a background job that rebuilds the article's
  index entry (Rule 12). Until the job has run the index
  keeps the words it had. The
  publishing flow itself is owned by
  [Publish, schedule & versions](U49-publish-schedule-and-versions.md).
  <sup>k</sup> <sup>td17</sup>
- Unpublishing an issue removes its articles from the results at once,
  and their landing pages answer a page-not-found error {OJS}; publishing
  the issue again queues the jobs that index them (Rule
  12). The issue flow belongs to *Issues*. <sup>k</sup> <sup>td20</sup>
- Deleting a submission takes it out of the results, and its words out of
  the index, at once. A rebuild job that an
  earlier publish, unpublish or edit queued for the
  article and that is still waiting when the submission is deleted fails
  when the site's background jobs run, and is listed on the Site
  Administrator's Failed Jobs page ⚠ [A20](#a20). No screen deletes a
  published article directly: it is unpublished, and then deleted from a
  stage that offers "Delete"
  ([Submission stage](U25-submission-stage.md#delete)). <sup>k</sup>
  <sup>td22</sup>
- Nothing rebuilds the whole index by itself, and an upgrade of the site
  does not either. <sup>r</sup>
- The system administrator can rebuild the whole index at any time from the
  command line (the tool is named in the Reference table at the end of this
  spec). The tool prints
  what it clears and how many articles it queues, journal by journal; the
  articles are indexed again by the background jobs, so searches find
  nothing for the articles not yet indexed again. <sup>o</sup>
  <sup>td28</sup> With a path after the command:
  - On a journal site only the named journal is emptied and indexed again;
    the other journals stay searchable. <sup>o</sup> <sup>td28</sup>
  - On a press site the tool refuses: "This search implementation does not
    allow per-press re-indexing.", and changes nothing. <sup>o</sup>
    <sup>td28</sup>
  - On a preprint server site a server's path is ignored: every server's
    index is emptied and queued again, and Search on all of them finds nothing until
    the jobs have run ⚠ [OPS3](#ops3). <sup>o</sup> <sup>td28</sup>

## Settings that modify behavior

The search settings proper are the system administrator's, in the site's
configuration file (config.inc.php), search section; no screen changes them.
<sup>n</sup>

- **"Minimum indexed word length"** (3): words with fewer letters are
  neither indexed nor searched (Rule 4). Raised, it applies to typed words
  at once: a shorter word finds nothing from then on. Lowered, it finds the
  newly allowed words only in articles that have been indexed again.
  <sup>n</sup> <sup>td29</sup>
- **"The maximum number of search results fetched per keyword"** (500):
  each typed word or phrase brings in at most this many articles, those
  where it occurs most often, before the lists are combined; on a site with more
  matching articles, the rest are missing from the results and from the
  count. An article that holds both of two typed words is missed when one of
  them has more matches than the limit and the article is not among its
  best. <sup>n</sup> <sup>td29</sup>
- **Converters for non-text galleys.** One line per file type names a
  program that turns the file into text (the file offers commented examples
  for PDF, PostScript and Word); a line set to an empty value switches off
  even the built-in reading of that type. With no line set, only plain
  text, HTML and XML galleys are searched (Rule 3). The three examples
  switched on cover PDF, PostScript and the older Word format (.doc); a
  .docx file is searched only once it has a line of its own. A program that cannot
  run leaves the file unsearched and a failed job on Administration › "View
  Failed Jobs"; the article's other text stays searchable. <sup>n</sup>
  <sup>td29</sup>
- **"Items per page"** on the journal's Settings › Website › Setup › Lists
  screen (a required field, 25 unless changed) sets the results-per-page
  count (Rule 8). The site-wide Search page keeps 25 whatever a journal
  sets. The setting belongs to
  [Appearance & theming](U10-appearance-and-theming.md) (its Rule 29).
  <sup>g</sup> <sup>td11</sup>
- **"Page links"** on the same screen (10 unless changed) sets the most page
  numbers shown at once (Rule 8); the same feature owns it (its Rule 30).
  <sup>g</sup> <sup>td11</sup>
- **The publishing mode** on the journal's Distribution settings gates the
  page and empties its results (Rule 13); the setting belongs to *Subscriptions & open access
  control*. A preprint server's "Posting Mode" on the same screen says
  "Saved" and stores nothing ([OPS2](#ops2)). <sup>l</sup> <sup>td24</sup>
- **Requiring sign-in to view the site** (Users & Roles › Site Access
  Options) puts the Search page behind Login like every other reader page;
  that rule is site-wide and not this feature's. <sup>a</sup>

## Cross-feature interactions

- [Submissions dashboard](U23-submissions-dashboard.md#search) owns the
  editorial "Search submissions" box; it searches the workflow, not the
  index, and is unrelated to this page.
- [Publish, schedule & versions](U49-publish-schedule-and-versions.md)
  owns publishing and unpublishing; what they do to the index is Rule 12.
- [Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)
  owns the header's "Search" link
  (Rule 1).
- *Article landing page & reading* and *Monograph landing page* own the
  pages a result opens (Rule 6). With the plugin "Recommend Similar
  Articles" switched on {OJS} (it is off on a new journal), an article's
  landing page ends, when other published articles share one of its keywords,
  in a list of them and a link "start an advanced similarity search", which
  opens this Search page with the article's keywords typed in; the list
  belongs to that feature.
  *Galleys* owns the files whose text feeds
  the index (Rule 3). <sup>q</sup> <sup>td27</sup>
- *Sections* owns the preprint server's home-page archive and Archives
  page, whose archive header carries this feature's search box (Rule 17),
  and the section browse pages. *Categories* owns category browse. *Catalog
  browse* owns the press's catalog pages. None of them searches.
- *Subscriptions & open access control* owns the publishing mode (Rule 13),
  the server's "Posting Mode" that does not save ([OPS2](#ops2)), and what
  a subscriber-only article shows when opened (Rule 16).
- [Submission stage](U25-submission-stage.md) owns Decline and Delete
  (Rules 2 and 12); [Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#delete-dialog)
  owns the "Delete" dialog.
  *Issues* owns publishing and unpublishing an issue (Rule 12).
- [Appearance & theming](U10-appearance-and-theming.md) owns "Items per
  page" and "Page links", on Settings › Website › Setup › Lists (Rule 8).
- [Contributors & affiliations](U41-contributors-and-affiliations.md)
  owns a contributor's names, biography and "Preferred Public Name", all of
  which the search box searches (Rule 3), and whose edits do not refresh the
  index (Rule 12, [A3](#a3)).
- *Import/Export* owns the Native XML import (Rule 12).
- *Search-engine metadata & analytics* owns the "Search Indexing" tab of
  Settings › Distribution, which concerns outside search engines, not
  this index. <sup>q</sup>

## Canonical scenarios

Every scenario runs on a scratch journal holding the published articles it
names, each carrying a made-up word that appears nowhere else on the site
(scenario 13's articles hold the everyday words it quotes instead);
scenarios 4, 5, 7, 9, 12, 14 and 15 sign in with throwaway accounts on it.
The site's background jobs have run since the articles were published, so
the index holds them (Rule 12): a search that expects a hit is judged only
once the jobs have run. The tooling recipe, the mail catcher's address and
how the jobs are run are in the footnote. <sup>s</sup>

1. **Find an article by a word in its title**

   Given: a visitor, on a scratch journal holding two published articles,
   each with its own made-up word in its title, the first with a cover
   image on a journal or server.

   - **The header's "Search" link**: on the journal's home page press
     "Search" in the header: the page "Search" opens with an empty search
     box and no article listed: it reads "No Results" (on a press, "0
     Titles" and no sentence) (Rules 1, 5).
   - **The box's hint and label**, on a journal or server: the empty box
     shows the hint text "Search" inside it and no label beside it; a
     screen reader (or the browser's accessibility inspector) reads out
     "Search articles for" ("Search preprints for" on a server) as the
     box's name (Fields "Search box"). A press's box is read in scenario
     11.
   - **A title word**: type the made-up word from the first article's title
     and press "Search": the list holds exactly that article: its title, its
     contributors with their role in brackets and its published date, and
     no galley links (Rule 6).
   - **The cover image** {OJS OPS}: the result shows the article's cover
     image (Rule 6). A press's is read in scenario 11.
   - **Under the list**: the line "1 - 1 of 1 items" and no page links,
     the list being a single page (Rules 7, 8); a press also shows its
     "1 Titles" count above the list (scenario 11).
   - **The status line**, on a journal or server: above the results, a
     line that only a screen reader or the browser's accessibility
     inspector shows reads "Found one item." (Rule 7).
   - **The title**: pressing it opens the article's landing page.
   - **Back**: use the browser's Back button to return to the Search page:
     the box still holds the word.
   - **The mail catcher**: holds no email from the searches (Side effects).
   - **Control**: the other article is absent from the list. <sup>s1</sup>

2. **Abstract and contributor names are searched too**

   Given: a visitor, on a scratch journal read in English and French,
   holding three published articles, each with its own made-up word in its
   title. The first is titled "The publications of children about {its
   made-up word}" and, in French, "Une étude sur les {a French made-up
   word}"; its subtitle, its abstract, its keyword, its subject and its
   discipline each hold a further made-up word of their own; the abstract
   also holds "and", the two-letter word "ox" and "2024"; one of its
   contributors has a made-up family name; and it sits in a section (a
   series on a press) whose name is a made-up word. The second is titled
   "The {its made-up word} study", the third "The {its made-up
   word}-harbour survey". Only the first holds "and", and only the third
   holds "harbour".

   - **A word in the abstract**: type the first article's abstract word and
     press "Search": exactly that article is listed.
   - **The keyword in the result** {OPS}: on a server, the first article's
     result in that list shows its keyword under its contributors (Rule 6).
   - **A contributor's family name**: type the made-up family name and
     press "Search": exactly that article is listed.
   - **"By Author"** {OJS OPS}: clear the search box, type the family name
     in "By Author" under "Advanced filters" and press "Search": exactly
     the first article is listed, and "By Author" still holds the name;
     type the second article's title word in the search box as well and
     press "Search": "No Results", because an article must satisfy both
     boxes; clear "By Author" again (Fields, Rule 5).
   - **Capitals**: type the first article's title word all in capitals and
     press "Search": that article is listed.
   - **The French title**: with the site read in English, type the made-up
     word from the first article's French title and press "Search": that
     article is listed (Rule 3).
   - **The subtitle**: type the first article's subtitle word and press
     "Search": that article is listed on a journal or server; on a press,
     where a subtitle is not searched, "No titles were found…" (Rule 3).
   - **Keyword, subject, discipline and section name**: type the first
     article's keyword and press "Search": that article is listed; type its
     subject, then its discipline: the same each time; type the name of its
     section (its series on a press): "No Results" (on a press, the "No
     titles were found…" line) (Rule 3).
   - **Whole words**: type "publi" and press "Search": "No Results" (on a
     press, the "No titles were found…" line), although the first article's
     title holds "publications"; type "publication": the same; type
     "publications": the first article is listed; type "child": "No
     Results", although its title holds "children"; type "children": the
     first article is listed (Rule 4).
   - **Part of a word**: type "publi*" and press "Search": the first
     article is listed; type "p*": "No Results" (Rule 4).
   - **Dropped words**: type "the" alone and press "Search": "No Results",
     although every title holds it; type "the", a space and the first
     article's title word: the same one article as the word alone; type
     "and" alone, then "ox", then "2024": "No Results" each time, although
     the first article's abstract holds all three (Rule 4).
   - **Punctuation and syntax**: type the first article's title word
     between quotation marks and press "Search": the same one article; type
     the word and "children" with "AND" between them, spaces around it: the
     same one article; type the word and "children" joined by a hyphen, no
     spaces, the word first: "No Results", although both words are in the
     title, because they stand there in the other order; type the word and
     "children" joined by a full stop, no spaces: "No Results" as well;
     type "children" and the word joined by a hyphen, "children" first: the
     first article is listed, the dropped word "about" between them not
     being counted (Rule 4).
   - **A hyphenated pair**: type the third article's made-up word and
     "harbour" joined by a hyphen, no spaces, as its title holds them, and
     press "Search": exactly the third article is listed (Rule 4).
   - **The site read in French**: open the journal's Search page in French,
     type "les" and press the search button: the first article is listed,
     the dropped words being English ones only; type the first article's
     title word, "OU" and the second article's title word, spaces between
     them: both articles are listed (Rule 4).
   - **Accents**, on a site running on PostgreSQL: type "étude" and press
     the search button: the first article is listed; type "etude": nothing
     is listed (Rule 4).
   - **Control**: the second article is absent from every list but the "OU"
     one, and the third from every list but the hyphenated pair's.
     <sup>s2</sup>

3. **Nothing found**

   Given: a visitor, on a scratch journal holding one published article
   with its own made-up word in its title.

   - **A word that appears nowhere**: type a made-up word that appears
     nowhere and press "Search": the list is empty and the page reads "No
     Results" (on a press: "No titles were found which matched your search
     for "{word}"." followed by "Search again", which jumps to the search
     box).
   - **An empty box**: clear the search box and press "Search", then type
     three spaces and press it again: each time nothing is listed and the
     page reads "No Results" (on a press, "0 Titles" with no sentence)
     (Rule 5).
   - **Control**: the article's own title word, searched the same way,
     lists it. <sup>s3</sup>

4. **Only published articles are found**

   Given: a visitor, then the Journal Manager, on a scratch journal holding
   a published article with a made-up word in its title and a submission
   that carries the same word in its title but has never been published.

   - **A visitor**: type the word and press "Search": only the published
     article is listed.
   - **The Journal Manager, signed in**: search the word again: the same
     one article.
   - **Control**: the unpublished submission is listed for neither the
     visitor nor the Journal Manager. <sup>s4</sup>

5. **Unpublishing removes, republishing restores**

   Given: the Journal Manager, then a visitor, on a scratch journal holding
   one published article with one contributor and its own made-up word in
   its title, in a published issue {OJS}.

   - **Before**: the Journal Manager, signed in, searches the made-up word:
     the article is listed.
   - **"Unpublish"**: open the article's workflow, go to its Publication
     area and press "Unpublish" ("Unpost" on a server). A visitor searching
     the word now gets "No Results" (on a press, the "No titles were
     found…" line), without any wait. The site's background jobs then run.
   - **A Preferred Public Name, while unpublished**: the Journal Manager
     gives the article's contributor a Preferred Public Name, a second
     made-up word that appears nowhere else on the site, and saves it (the
     contributor's names are set as
     [Contributors & affiliations](U41-contributors-and-affiliations.md)
     describes).
   - **Published again**: publish it again; before the site's background
     jobs have run once more, the visitor's search for the title's word
     still reads "No Results" (on a press, the "No titles were found…"
     line); then run the jobs: once they have run, the visitor's search
     lists the article again (Rule 12).
   - **The contributor's three names**: the visitor types that second
     made-up word and presses "Search": the article is listed; the
     contributor's given name, then the family name, typed the same way,
     each list it as well (Rule 3).
   - **Unpublished and published again before the jobs run**: the Journal
     Manager unpublishes the article and publishes it again with no run of
     the background jobs in between: the visitor's search for the title's
     word lists it at once (Rule 12).
   - **The issue unpublished and published again** {OJS}: the Journal
     Manager unpublishes the issue that holds the article with "Unpublish
     Issue" ([Issues](U50-issues.md)): the visitor's search for the title's
     word reads "No Results" at once, and the article's landing page, opened by
     its address, answers a page-not-found error. The site's background
     jobs run. The Journal Manager then publishes the issue again with
     "Publish Issue": the visitor's search still reads "No Results" until
     the jobs have run again, and lists the article once they have (Rule
     12, Side effects).
   - **Control**: every "No Results" above answers the same search, the
     title's word, that lists the article in "Before" and once the jobs
     have run. <sup>s5</sup>

6. **Paging through a long list**

   Given: a visitor, on a scratch journal with 27 published articles by one
   contributor with a made-up family name, sharing one made-up word in
   their titles; one of the 27 holds the word in its abstract as well.

   - **Page 1**: type the word and press "Search": the page lists 25
     articles, reads "1 - 25 of 27 items", and offers the page links "2",
     ">" and ">>".
   - **The first result**: the article that holds the word in its abstract
     too heads the list, the typed word occurring there most often (Rule
     11).
   - **The count above the list** {OMP}: "27 Titles" and "27 titles were
     found which matched your search for "{word}"." (Rule 7).
   - **Page 2**: press "2": the page lists the remaining 2, reads "26 - 27
     of 27 items", offers "<<", "<" and "1", and the search box still holds
     the word.
   - **Paging keeps the date filters and the author** {OJS OPS}: under
     "Advanced filters", set "Published After" to the 1st of January of the
     current year (Year, Month and Day all chosen), type the contributor's
     family name in "By Author" and press "Search": the page still reads
     "1 - 25 of 27 items"; press "2": the three "Published After" selects
     still show that date and "By Author" still holds the name (Rule 8).
   - **Control**: on each page the current page's number is plain text
     among the links, not a link: "1" on the first page, "2" on the second.
     <sup>s6</sup>

7. **Narrow by publication date** {OJS OPS}

   Given: a visitor and the Journal Manager, on a scratch journal with two
   articles sharing a made-up word in their titles, one published on the
   1st of a month and one on the 15th, and a second scratch journal on
   which no publication date has ever been entered.

   - **Both listed**: type the word and press "Search": both are listed.
   - **"Published After"**: under "Advanced filters", set "Published After"
     to the 10th of that month (Year, Month and Day all chosen) and press
     "Search": only the article of the 15th is listed, and the three
     selects still show the 10th.
   - **"Published Before"**: set the three "Published After" selects back
     to their blank entries, set "Published Before" to the 10th (again all
     three parts) and press "Search": only the article of the 1st is
     listed.
   - **The chosen day itself**: set both "Published After" and "Published
     Before" to the 15th and press "Search": only the article of the 15th
     is listed, each filter keeping the day chosen (Rule 9).
   - **Empty box with a filter**: clear the search box, leave both filters
     at the 15th and press "Search": "No Results", because a date alone
     finds nothing (Rule 5).
   - **Month and Day without a Year**: type the word again, set the three
     "Published Before" selects back to their blank entries, and under
     "Published After" choose that month in "Month" and 10 in "Day",
     leaving "Year" blank; press "Search": both articles are listed and
     the three selects go blank (Rule 9).
   - **The Journal Manager moves a date**: signed in, open the workflow of
     the article published on the 1st, and on its "Issue" page ("Preprint
     entry" on a server) set "Date Published" ("Date Posted" on a server)
     to the 8th of the same month, a week later, and save it, without
     republishing the article.
   - **The visitor, at once**: with no wait for the site's background
     jobs, type the word and press "Search": that article's result shows
     the 8th as its published date; under "Advanced filters" set
     "Published After" to the 2nd of that month, the day after its old
     date (Year, Month and Day all chosen), and press "Search": both
     articles are listed (Rules 9, 12).
   - **A journal with nothing published**: on the second scratch journal
     open the Search page: the Year lists under both filters offer only
     blank entries and the page reads "No Results" (Rule 9).
   - **Control**: on a press this scenario does not run; check its absence
     instead: the press's Search page shows no "Advanced filters" and no
     date selects, only the search box and "Search" at its foot.
     <sup>s7</sup>

Journal-specific:

8. **Search the whole site** {OJS}

   Given: a visitor, on a site in several languages with two scratch
   journals. The first has "Items per page" at 2 and holds 26 articles
   published this year that share a made-up word in their titles; the
   second holds one article with its own made-up word in its title,
   published in 2019.

   - **The home page's address**: open the site's home page; the address
     the browser then shows ends in a language code (such as
     /index.php/index/en). Adding /index/search after it gives a
     page-not-found error; adding /search after it instead opens the
     site-wide Search page (Rule 10).
   - **The site-wide address**: open the site-wide Search page by typing
     its address in full, the site's own address followed by
     /index.php/index/search, for example
     https://example.org/index.php/index/search (no link leads there;
     Rule 10).
   - **The Year lists**: under both date filters they offer 2019, the
     second journal's year, and this year, the first journal's (Rule 9).
   - **The first word**: type it and press "Search": the page lists 25
     articles and reads "1 - 25 of 26 items", whatever the first journal's
     "Items per page" says; each result has that journal's name under its
     title, and pressing a title opens the article inside that journal
     (Rule 10, Settings).
   - **"By Journal"**: open the site-wide Search page again, choose the
     first journal in "By Journal" under "Advanced filters", type the first
     word and press "Search": "1 - 25 of 26 items", the select still shows
     the journal, and the Year lists no longer offer 2019; press "2": "26 -
     26 of 26 items", and the select still shows the journal (Rules 8, 9,
     10).
   - **The second word**: set "By Journal" back to its blank entry and
     search the second word: the second journal's article is listed with
     that journal's name under its title, and its title opens the article
     inside that journal.
   - **The first journal's own Search page**: open it and search the first
     word: the page lists 2 articles and reads "1 - 2 of 26 items", and the
     page numbers under the list go from 1 to 10, no further, although
     there are 13 pages (Rule 8, Settings).
   - **Control**: on the site-wide page, under "Advanced filters", choose
     the first journal in "By Journal" and search the second word: "No
     Results", and the select still shows the first journal. <sup>s8</sup>

9. **A journal that does not publish online** {OJS}

   Given: a visitor, the Journal Manager and a Reader, on a scratch
   journal that restricts content to subscribers, holding two published
   articles that share a made-up word in their titles, one in a restricted
   issue and one in an open issue.

   - **A restricted issue's article**: the visitor types the word and
     presses "Search": both articles are listed, each with its title, its
     contributors and its published date, and the one in the restricted
     issue carries no lock or note: its result reads like the open one's
     (Rule 16).
   - **Settings › Distribution › Access**: the Journal Manager, signed in,
     sets "Publishing Mode" to "OJS will not be used to publish the
     journal's contents online." and saves.
   - **A visitor**: pressing the header's "Search" link (still shown) lands
     on the Login page ([OJS3](#ojs3)).
   - **A signed-in Reader**: opening the journal's Search page gets "This
     journal does not publish its content online." instead of the page.
   - **The Journal Manager**: opens the same address and gets the Search
     page; searching the word reads "No Results", although both articles
     are published (Rule 13).
   - **The site-wide page**: the visitor opens the site-wide Search page
     (scenario 8 gives its address) and searches the word: "No Results"
     (Rule 13).
   - **Control**: with "Publishing Mode" set to "The journal will provide
     open access to its contents." and saved, the visitor gets the page
     again, and the word lists both articles. <sup>s9</sup>

Preprint-server-specific:

10. **Search from the archive header** {OPS}

    Given: a visitor, on a scratch preprint server with one top-level
    category, holding one posted preprint with its own made-up word in its
    title.

    - **The home page's archive header**: above "Latest preprints", a grey
      panel whose contents are centred and stacked: first an empty search
      box with a "Search" button beside it, and on a line below them the
      category's name as a link. The box shows no label and no hint text; a
      screen reader (or the browser's accessibility inspector) reads it out
      as "Search Query" (Fields "Preprint server: search box", Rule 17).
    - **A search from the header**: type the preprint's made-up word and
      press "Search": the Search page opens with the word in its search box
      and that one preprint listed, its date line reading "Downloads: 0 -
      Submitted {date} - Posted {date}".
    - **Back to the home page**: from those results, use the browser's
      Back button: the home page's archive box holds the typed word (Rule
      17).
    - **The Archives page**: the same box and button sit under its heading
      and behave the same way.
    - **Control**: open the server's home page again by its address (not
      with the browser's Back button): its archive box is empty (Rule
      17). <sup>s10</sup>

Press-specific:

11. **The press's Search page** {OMP}

    Given: a visitor, on a scratch press holding one published book with
    its own made-up word in its title and no cover image of its own, in a
    series at the position "Volume 7".

    - **The header's "Search" link**: on the press's home page press
      "Search" in the header: the page "Search" shows the heading, "0
      Titles", and right under it a search box and a "Search" button.
    - **The box's name**: the box shows no label and no hint text; a screen
      reader (or the browser's accessibility inspector) reads it out as
      "Search Query" (Fields "Press: search box").
    - **The word**: type the book's made-up word and press "Search": the
      page reads "1 Titles" and "One title was found which matched your
      search for "{word}"." with a "Search again" link, and lists the book
      with a default cover, "Volume 7", its title, contributors and date
      (Rules 6, 7).
    - **The title**: opens the book's catalog page.
    - **"Search again"**: back on the results, press it: the page jumps to
      the search box at its foot, which still holds the word.
    - **Control**: the page as first opened, before any word was typed,
      showed no list; the Advanced filters of a journal's page are absent
      throughout. <sup>s11</sup>

Common to every application:

12. **Unpublished, declined, deleted: out of the results**

    Given: the Journal Manager and a visitor, on a scratch journal holding
    two published articles, each with its own made-up word in its title,
    the first published from Copyediting (from Production on a server).

    - **Before**: the visitor types the first article's word and presses
      "Search": the article is listed.
    - **While published**: the Journal Manager opens the first article's
      workflow and each of its stage entries in turn: none offers "Decline
      Submission" or "Delete" (Rule 2).
    - **Unpublished**: the Journal Manager presses "Unpublish" ("Unpost" on
      a server). The visitor's search for the word reads "No Results" at
      once (on a press, the "No titles were found…" line).
    - **Declined**: the Journal Manager presses "Cancel Copyediting" on the
      "Copyediting" entry, which takes the article back to Submission
      ([Workflow screen & stage access](U24-workflow-screen-and-stage-access.md)),
      and there "Decline Submission"
      ([Submission stage](U25-submission-stage.md)); on a server "Decline
      Submission" is on "Production" and nothing comes before it. The
      visitor's search still reads "No Results" (Rule 2).
    - **Deleted**: once the site's background jobs have run (what becomes of
      a job still waiting at the delete is an open question, [A20](#a20)),
      the Journal Manager deletes the declined submission with "Delete"
      ([Submission stage](U25-submission-stage.md#delete)). The search for
      the word reads "No Results" for the visitor and for the Journal
      Manager (Rule 2, Side effects).
    - **Control**: the second article, searched by its word, is listed
      after the decline and after the delete. <sup>s12</sup>

13. **Several words, operators and phrases**

    Given: a visitor, on a scratch journal holding five published articles
    titled "A harbour study", "A harbour survey", "The valley survey", "The
    harbour children" and "The children of the harbour", none of whose other
    texts holds "harbour", "study", "survey", "valley" or "children".

    - **Two words**: type "harbour study" and press "Search": only "A harbour
      study" is listed, the one article holding both; type "harbour AND
      study", then "harbour +study": the same each time (Rule 4).
    - **"OR"**: type "study OR survey": "A harbour study", "A harbour
      survey" and "The valley survey" are listed; type "study or survey",
      in small letters: the same three.
    - **"NOT" and "-"**: type "harbour NOT survey": "A harbour study", "The
      harbour children" and "The children of the harbour" are listed; type
      "harbour -survey": the same three; type "NOT survey" with nothing
      else: "No Results" (on a press, the "No titles were found…" line).
    - **A word beside an "OR" pair**: type "harbour study OR survey": the
      four articles holding "harbour" are listed, "The valley survey" is
      not; type "harbour (study OR survey)": only "A harbour study" and "A
      harbour survey".
    - **"NOT" beside an "OR"**: type "harbour OR NOT survey": all five
      articles are listed, as "harbour OR survey" lists them.
    - **A phrase**: type "harbour children" between straight quotation
      marks: only "The harbour children" is listed; type "children harbour"
      between straight quotation marks: only "The children of the harbour",
      the dropped words between the two not being counted; type "harbour
      children" between curly quotation marks: both, the words being
      searched separately.
    - **Control**: type "valley children": "No Results", although "valley"
      alone lists "The valley survey" and "children" alone lists the two
      titles that hold it. <sup>s13</sup>

14. **Words in an article's files**

    Given: the Journal Manager and a visitor, on a scratch journal holding
    one published article with four galleys (on a press, a book with four
    publication formats of one file each): a plain-text file, an HTML file,
    an XML file and a PDF, each holding a word of its own that stands
    nowhere else on the site; the site has no converter set up for PDF
    (Settings).

    - **Plain text, HTML and XML**: the visitor types the plain-text file's
      word and presses "Search": the article is listed; the HTML file's
      word, then the XML file's: the same each time (Rule 3).
    - **PDF**: type the PDF's word: "No Results" (on a press, the "No titles
      were found…" line) (Rule 3).
    - **A galley deleted** {OJS OPS}: the Journal Manager deletes the HTML
      galley of the published article; once the site's background jobs have
      run, the visitor's search for the HTML file's word reads "No Results"
      (Rule 12).
    - **"Change File"** {OMP}: the Journal Manager presses "Change File" on
      the plain-text file's publication format and uploads a second
      plain-text file, holding another word of its own; once the site's
      background jobs have run, the visitor's search lists the book by the
      second file's word and by the first file's (Rule 12).
    - **Control**: after that change the plain-text file's word and the
      article's title word each still list the article. <sup>s14</sup>

15. **Corrections, new versions and imports reach search**

    Given: the Journal Manager and a visitor, on a scratch journal whose
    workflow offers the type, the coverage and the supporting agencies on
    its "Metadata" page, holding one published article with its own made-up word
    in its title and one contributor with a made-up family name; and a
    Native XML file holding one published article with its own made-up word
    in its title.

    - **Before**: the visitor types the title's word and presses "Search":
      the article is listed; the imported article's word reads "No Results"
      (on a press, the "No titles were found…" line).
    - **A corrected title**: the Journal Manager replaces the made-up word in
      the title with a second one on the workflow's "Title & Abstract" page
      and saves, without republishing. The visitor searches the
      contributor's family name at once: the article is listed under the
      corrected title. Once the site's background jobs have run, the second
      word lists it and the first reads "No Results" (Rule 12).
    - **New metadata**: the Journal Manager adds a made-up keyword on the
      "Metadata" page, fills in the type, the coverage and a supporting
      agency with a made-up word each, and saves. Once the jobs have run,
      the visitor's search lists the article by the keyword, by the type's
      word and by the coverage's; the supporting agency's word reads "No
      Results" (Rules 3, 12).
    - **A new version**: the Journal Manager presses "Create New Version"
      ([Publish, schedule & versions](U49-publish-schedule-and-versions.md)),
      replaces the made-up word in its title with a third one and publishes
      it. Once the jobs have run, the third word lists the article and the
      second reads "No Results" (Rule 12); on a server the result's date
      line ends in "Versions: 2" (Rule 6).
    - **The new version unpublished**: the Journal Manager unpublishes it.
      The visitor searches the contributor's family name at once: the
      article is still listed, under the older version's title. Once the
      jobs have run, the second word lists it and the third reads "No
      Results" (Rule 12).
    - **An import**: the Journal Manager brings the file in with the Native
      XML import (*Import/Export*). Once the jobs have run, the visitor's
      search for the imported article's word lists it (Rule 12).
    - **Control**: after the last step the contributor's family name still
      lists the first article, and the imported article's word lists the
      imported one alone. <sup>s15</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - "Page links" changed on Settings › Website › Setup › Lists, the page
    numbers following it (Rule 8, Settings): the Journal Manager sets it once
    when the journal is set up, not in an ordinary week
  - an address that names a sort, known, unknown or by popularity, words for
    one kind of text, or one article's keywords (Rule 14): met only through a
    typed or shared address
  - "By Author" finding a preprint by a word of its keywords {OPS} (Fields):
    met only by a reader who types a keyword in the author's box
  - "OR" in one of the two boxes switching the other's filter off (Fields),
    an abstract's formatting searched as text, words run together in an HTML
    or XML galley (Rule 3), and what follows a bracket closed inside a word
    ignored (Rule 4): faults of the search rather than rules to hold in place
  - a file or format deleted from a published book, its words still finding
    the book {OMP} (Rule 12): a fault too
- **Nothing new to test**:
  - a title's prefix and a contributor's biography finding the article, and
    an affiliation finding nothing (Rule 3): searched or left out as the
    subtitle, the names and the section's name are in scenario 2
  - an article's page numbers in its result (Rule 6): one more line of the
    summary scenario 1 reads
  - a newly published article found at once because the index already held
    its words (Rule 12): scenario 5 finds a republished one the same way
  - a page number beyond the last page, "No Results" with the words kept
    (Rule 8): met only through a stale or edited address, never from the
    page's links
  - on a journal that does not publish online, the other managerial and
    assistant-level roles getting the page (Actors row 1): scenario 9's
    Journal Manager sees the same page
  - on that journal, an Author, Translator or Reviewer, or a user with no
    role there, getting the sentence (Actors row 1): scenario 9's Reader sees
    the same sentence
  - a press having no publishing mode and no gate (Actors row 1, Rule 13):
    scenario 11's visitor gets the page as any visitor does
  - a site time zone east or west of UTC (Rule 9): the date filters keep the
    chosen day, as at UTC, where scenario 7 runs
- **Register carries it**:
  - OPS2 (a server's gate and hidden archive box unreachable from its
    settings; Rules 13, 17, Settings)
  - OPS3 (the rebuild for one server by path emptying and re-indexing every
    one; Side effects)
  - OJS1 and OPS1 (the screen-reader count with several hits; Rule 7)
  - A1 (a date chosen without its Month or Day coming back as another date;
    Rule 9)
  - A14 (a day the month lacks applied as the next month's date; Rule 9)
  - A15 (the Year lists following the dates on unpublished articles too;
    Rule 9)
  - A24 (the Month lists in English whatever the site's language; Fields)
  - A10 (a press or server site's site-wide page: no picker, no name under
    the results; Rule 10)
  - OJS5 ("By Journal" offering a journal that does not publish online;
    Rule 10)
  - A16 (whether a journal's own configuration should govern its site-wide
    presence; Rule 10)
  - A7 (the words of a superseded version's galley still finding the
    article; Rules 3, 12)
  - A3 (a contributor added, renamed or removed after publication not
    reaching the index; Rule 12)
  - A20 (a rebuild job still waiting when its article is deleted failing
    and listed on the Failed Jobs page; Side effects)
  - A8 (the address-only refinements dropped by paging; Rules 8, 14)
  - A13 (a page number that is not a number giving a completely empty page;
    Rule 8)
- **No seed**:
  - the system administrator's command-line rebuild, whole or for one path,
    and the emptied index it starts from (Actors row 6, Side effects): the
    command-line tools are reference only, so the test tooling runs the
    site's background jobs and no other command-line tool
  - an upgrade of the site leaving the index as it was (Side effects): the
    test tooling does not upgrade
  - the minimum word length, the limit of results per keyword and the
    converters changed (Settings): the test tooling does not change the
    configuration file
  - a book's own cover image in a press's result (Rule 6): no scenario key
    gives a book a cover
  - a site with one enabled journal, whose address opens that journal
    (Rule 10): the scratch journals the other tests make on the install are
    enabled too
- **Owned by another feature**:
  - the "Search" link in every reader-page header, folded away in a narrow
    window, absent on the Search page, the site's pages and the dashboards,
    and no page linking to the site-wide page (Rule 1, Actors row 2, Rule 10;
    *Navigation menus & site chrome*)
  - the link "start an advanced similarity search" under an article {OJS}
    (Cross-feature; *Article landing page & reading*)
  - requiring sign-in to view the site putting the page behind Login
    (Settings; *Users & Roles › Site Access Options*, site-wide)
  - the editorial "Search submissions" box (Cross-feature; *Submissions
    dashboard*)
  - the publishing flow, issues, Decline and Delete, the landing pages and
    the subscription rules (Cross-feature; *Publish, schedule & versions*,
    *Issues*, *Workflow screen & stage access*, *Submission stage*, *Article
    landing page & reading*, *Monograph landing page*, *Subscriptions & open
    access control*)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-27), unreviewed unless
an entry notes otherwise; the team settles them on spec review. The summary
is sorted 🐞 → ❓ → ✅ and the entries below are the source; badges, Impact
and Basis: [Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | A Search date filter chosen without its Month or Day comes back showing another date, and a second "Search" searches by it | 🐞 | medium | issues (claude), 2026-10-15 — re-verified |
| [A3](#a3) | Search never finds a contributor added to, or renamed on, an already published article | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A13](#a13) | A Search results address whose page number is not a number opens a completely blank page | 🐞 | low · crash: server | issues (claude), 2026-10-03 — re-verified |
| [A24](#a24) | The Month lists of both date filters read "Jan" to "Dec" in English whatever language the site is read in | 🐞 | minor | — |
| [OJS1](#ojs1) | Screen readers hear a raw code when a search finds several items | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [OPS1](#ops1) | On a preprint server too, screen readers hear a raw code when a search finds several items | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [OPS3](#ops3) | Rebuilding one server's search index by its path empties Search on every server until the queue re-indexes them | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A7](#a7) | Words from the galleys of an article's superseded versions still find it | ❓ | latent | — |
| [A8](#a8) | The page honours refinements that no control on it offers | ❓ | latent | — |
| [A10](#a10) | The site-wide Search page of a press or server site has no journal picker and names no press or server under its results | ❓ | minor | — |
| [A14](#a14) | A day the month does not have is offered, and applied as the next month's date | ❓ | minor | — |
| [A15](#a15) | The Year lists follow the dates entered on unpublished articles too | ❓ | minor | — |
| [A16](#a16) | Whether a journal's own configuration should govern its presence on the site-wide Search page | ❓ | latent | — |
| [A20](#a20) | A search-index job still waiting when its article is deleted fails and is listed among the failed jobs | ❓ | minor · crash: server | — |
| [OJS3](#ojs3) | On a journal that does not publish online, a visitor is sent to Login instead of being told | ❓ | minor | — |
| [OJS5](#ojs5) | "By Journal" offers a journal whose articles search never finds | ❓ | minor | — |
| [OPS2](#ops2) | A server's does-not-post gate cannot be reached from its settings, and would show a raw code if it were | ❓ | minor | — |
| [OMP2](#omp2) | The press's Search page is a different page: one box at the foot, no filters, its own wording | ✅ | user-visible | — |

### All apps

<a id="a1"></a>
**A1 — A Search date filter chosen without its Month or Day comes back showing another date, and a second "Search" searches by it** · 🐞 · medium.
A reader on the Search page who sets "Published After" or "Published
Before" to a Year alone, or to a Year and Month without a Day, and
presses "Search" gets results filtered by that year or month. But the
selects then show a date the reader never chose: a Year alone comes back
as 30 November of the year before, a Year and Month as the last day of
the month before. A Year and a Day without a Month comes back as that day
of December of the year before (2024 with Day 2 as 2 December 2023). When
the year before is not in the "Year" list, the Year select comes back
blank.

Pressing "Search" again from that form, to change a word for instance,
searches by the date shown, or with no date at all when the Year is
blank. "Published Before" set to 2025 alone then finds nothing published
in 2025, and no message tells the reader why. The page links under the
results still go by the reader's own choice. Choosing all three parts
works. A press's Search page has no date filters.
Basis: probe, 2026-10-15; 2026-12-27. <sup>f-a1</sup> <sup>td13</sup>

<a id="a3"></a>
**A3 — Search never finds a contributor added to, or renamed on, an already published article** · 🐞 · medium.
An editor who adds a contributor to a published article, or corrects a
contributor's name, sees the change on the article page and in the search
result, but the Search page does not find the article by the new name. It
still finds it by the old one, and by the name of a contributor who has
been removed.

Nothing tells the editor. The new name becomes searchable only when
something else about the article is saved on its publication pages (its
title, its keywords, a galley file), the article is unpublished and
published again, a new version is published, or the administrator
rebuilds the search index from the command line. A corrected title or
abstract is found once the site's background jobs have run.
Basis: probe, 2026-10-03; 2026-12-27. <sup>f-a3</sup> <sup>td18</sup>

<a id="a7"></a>
**A7 — Words from superseded versions' galleys still find the article** · ❓ · latent.
An article whose second version replaced a galley is still found by the
words of the first version's galley, because the index keeps the galley
text of superseded versions. The title, abstract, names and keywords of a
superseded version do not find it. A reader who follows the result sees the
current version and no trace of the word they searched.
Question: should only the current published version's galleys feed the
index?
Lean: yes; the article's own details already follow the current version,
and finding the article by a text it no longer shows is confusing.
Basis: probe, 2026-12-27. <sup>f-a7</sup> <sup>td19</sup>

<a id="a8"></a>
**A8 — Refinements that no control offers** · ❓ · latent.
The Search page applies refinements carried in its address (as in Rule
14): words for the title, the abstract, the galley text, the disciplines,
the subjects and keywords, the type or the coverage, on a journal or
server; a sort by contributor, title, published date or popularity on all
three applications. Nothing on the page shows that one is in force: a
refinement standing alone gives a shorter list under an empty search box.
Moving to the next page or pressing "Search" drops them. After a sort,
page 2 goes back to the usual order, so some articles appear on both pages
and others on neither; after a refinement standing alone it reads "No
Results".
Question: should the page offer them, or should they be documented as an
integration surface?
Lean: they are left over from an older advanced-search form; while the page
honours them, they should at least survive paging.
Basis: probe, 2026-12-27. <sup>f-a8</sup> <sup>td25</sup>

<a id="a10"></a>
**A10 — No journal picker and no journal name on a press or server site** · ❓ · minor.
On a site hosting several presses (or servers), the site-wide Search page
searches all of them but offers no "By Journal" select to narrow to one, as
a journal site's page does, and its results carry no press or server name,
so two books from different presses look alike until opened. A journal
site names the journal under each title.
Question: should the press and server pages carry the same select and name
the press or server under each result?
Lean: yes; a server site's page already accepts the choice in its address,
though nothing on the page shows it and pressing "Search" drops it.
Basis: probe, 2026-12-27. <sup>f-a10</sup> <sup>td15</sup>

<a id="a13"></a>
**A13 — A Search results address whose page number is not a number opens a completely blank page** · 🐞 · low · crash: server.
A reader who opens a bookmarked or hand-edited Search results address
whose page number is not a number (`searchPage=abc`, `searchPage=2x`) gets
a completely blank page: no heading, no search form, no message of any kind. The
server fails on the request because it uses the page number without
checking that it is a number. It happens whatever the search finds, and on
the Search page with no words typed. The site-wide Search page fails the
same way.

Nothing is lost, and the reader gets back with the browser's back button
or the journal's address. No link on any page gives such an address, so
only a typed, mangled or shared one reaches it.
Basis: probe, 2026-10-03; 2026-12-27. <sup>f-a13</sup> <sup>td11</sup>
Report: refresh owed — the 3.5 drive of 2026-12-27 widens the reach: a press's and a preprint server's site-wide Search page opens the same blank page, where the report names OJS's site-wide page alone, and a number followed by letters (`searchPage=2x`) does the same as `abc`; it rests on `PKPHandler::getRangeInfo()` and `SubmissionSearch::retrieveResults()` (2026-12-27)

<a id="a14"></a>
**A14 — An impossible day is offered and rolled into the next month** · ❓ · minor.
The Day list under "Published After" and "Published Before" offers 1 to 31
whatever the Month chosen. A reader who chooses 31 September and presses
"Search" gets the filter applied as 1 October, and the selects then read
that date; 31 February becomes 3 March in a year whose February has 28
days. The reader is not told, and the date shown is not the one chosen.
Question: should the Day list follow the chosen month, or an impossible
date be refused rather than silently moved?
Lean: refuse or follow the month; a silently changed date is the same
surprise as [A1](#a1).
Basis: probe, 2026-12-27. <sup>f-a14</sup> <sup>td14</sup>

<a id="a15"></a>
**A15 — The Year lists follow unpublished articles' dates too** · ❓ · minor.
The Year lists under both date filters run from the earliest to the latest
publication date entered on any version of any of the journal's articles,
published or not. A submission that has never been published but carries a
publication date two years back adds those years to the lists, while it
stays out of the results; so do a date in the future, a new version not yet
published and a version since replaced. A reader who chooses one of those years finds nothing.
Question: should the Year lists be built from published articles only?
Lean: yes; a year in which the journal published nothing is a dead
choice.
Basis: probe, 2026-12-27. <sup>f-a15</sup> <sup>td14</sup>

<a id="a16"></a>
**A16 — Whether a journal's own configuration governs its presence on the site-wide page** · ❓ · latent.
The site-wide Search page searches the whole site (Rule 10). Whether a
journal's own configuration should decide whether its content appears there
is open.
Question: should a journal's own configuration govern whether its content
appears on the site-wide Search page?
Lean: it should; a journal's own settings ought to hold wherever its
content is listed.
Basis: judgment. <sup>f-a16</sup>

<a id="a20"></a>
**A20 — A search-index job still waiting when its article is deleted fails and is listed among the failed jobs** · ❓ · minor · crash: server.
Publishing, unpublishing or editing a version queues a job that rebuilds the
article's index entry (Side effects). When the submission is deleted
before that job runs, the job fails when the site's background jobs run.
The Site Administrator finds it on the Administration › "View Failed Jobs"
page ([System administration](U61-system-administration.md)) under a
technical name; "Details" gives the reason only as the code
"invalid.job.payload". The index is not harmed: the article's words went
with the article, and nothing a visitor sees changes.
Question: should a job whose submission is gone finish quietly?
Lean: yes; it has nothing left to do, and a failed job sends the
administrator looking for a fault that does not exist.
Basis: probe, 2026-12-27. <sup>f-a20</sup> <sup>td22</sup>

<a id="a24"></a>
**A24 — The Month lists of both date filters stay in English** · 🐞 · minor.
A reader who uses a journal or server in French gets a French Search form
("Rechercher", "Filtres avancés"), but the Month lists under both date
filters read "Jan" to "Dec" in English. The filter itself works.
Basis: probe, 2026-12-27. <sup>f-a24</sup> <sup>td13</sup>

### OJS

<a id="ojs1"></a>
**OJS1 — Screen readers hear a raw code when a search finds several items** · 🐞 · low.
A reader who searches a journal and finds more
than one item hears a status line before the results. It should say
how many items were found ("Found 2 items."). Instead it reads out the
raw code "##search.searchResults.foundPlural##".

The results and the visible line under them ("1 - 2 of 2 items") are
right. The status line is hidden from sighted readers, so nobody else
notices it. The raw code is already reported to pkp (see Upstream).
Basis: probe, 2026-10-03; 2026-12-27. <sup>f-ojs1</sup> <sup>td10</sup>

<a id="ojs3"></a>
**OJS3 — A visitor is asked to sign in instead of being told** · ❓ · minor.
On a journal that does not publish online, a visitor who presses the
header's "Search" link lands on the Login page, with no word that the
journal does not publish; the sentence "This journal does not publish its
content online." is shown only after signing in, to a Reader, Author,
Translator or Reviewer or a user with no role in the journal.
Question: should a visitor see the sentence directly?
Lean: yes; a Login page suggests the content is there for members, which
is not what the setting means.
Basis: probe, 2026-12-27. <sup>f-ojs3</sup> <sup>td24</sup>

<a id="ojs5"></a>
**OJS5 — "By Journal" offers a journal whose articles search never finds** · ❓ · minor.
On the site-wide Search page the "By Journal" select lists every enabled
journal, one that does not publish online included. Search never finds that
journal's articles (Rule 13), so a reader who chooses it always gets "No
Results".
Question: should the list leave out a journal that does not publish online?
Lean: yes; it is a dead choice, as in [A15](#a15).
Basis: probe, 2026-12-27. <sup>f-ojs5</sup> <sup>td15</sup>

### OMP

<a id="omp2"></a>
**OMP2 — The press's Search page is its own page** · ✅ · user-visible.
The press's Search page has one search box and "Search" button at its
foot, no Advanced filters, a visible "{N} Titles" count that stands even
before anything is searched, its own found /
not-found sentences quoting the searched words, a "Search again" link, and
results shown as book summaries two to a row. The machinery behind it is
the same. The page has been the press's own since the press application
was built, so it reads as a design choice rather than drift.
Basis: probe, 2026-12-27. <sup>f-omp2</sup> <sup>td8</sup>

### OPS

<a id="ops1"></a>
**OPS1 — On a preprint server too, screen readers hear a raw code when a search finds several items** · 🐞 · low.
As [OJS1](#ojs1), on a preprint server: with more than one preprint found,
the status line read to screen readers above the results is the raw code
"##search.searchResults.foundPlural##" instead of "Found 2 items.".
Basis: probe, 2026-10-03; 2026-12-27. <sup>f-ops1</sup> <sup>td10</sup>

<a id="ops2"></a>
**OPS2 — A server's does-not-post gate cannot be reached, and would show a raw code** · ❓ · minor.
A preprint server is built to gate its Search page, and to hide the archive
header's search box, while its posting mode says "OPS will not be used to
post the server's contents online.", and to show a signed-in Reader a
sentence that exists in no language, so a raw code would appear in its
place. But the "Posting Mode" choice on Settings › Distribution › Access
says "Saved", shows the choice until the page is reloaded and stores nothing
(a defect of *Subscriptions & open access control*, cited here), so the
gated state cannot be reached and nobody is ever stopped.
Question: should a server have this gate at all, and if so, a working
setting and a sentence for it?
Lean: as built the gate is dead code and the sentence missing; either
remove the gate or make the setting store and add the sentence.
Basis: probe, 2026-12-27. <sup>f-ops2</sup> <sup>td24</sup>

<a id="ops3"></a>
**OPS3 — Rebuilding one server's search index by its path empties Search on every server until the queue re-indexes them** · 🐞 · medium.
A system administrator who rebuilds the search index for one preprint
server with `php tools/rebuildSearchIndex.php <path>` empties the whole
site's index, and every server on the site is queued for re-indexing, not
only the named one. Search on all of them finds nothing until the queue
reaches their preprints; with the default settings the queue moves
only as visitors open pages. The tool never says that it ignored the path.
Basis: probe, 2026-10-03; 2026-12-27. <sup>f-ops3</sup> <sup>td28</sup>

### Seen on the way, owned elsewhere

- A preprint server's "Posting Mode" on Settings › Distribution › Access
  says "Saved" and stores nothing: *Subscriptions & open access control*
  (cited in [OPS2](#ops2)).
- On a site with several journals, a Subscription Manager who signs in on
  the journal's own Login page reads "The current role does not have access
  to this operation."; on the site's Login page they get the list of
  journals: [Login & sessions](U01-login-and-sessions.md). <sup>td27</sup>
- A journal's and a server's results name a contributor whose "Include this
  contributor when identifying authors in lists of publications." is
  unticked; a press's do not:
  [Contributors & affiliations](U41-contributors-and-affiliations.md).
  <sup>td9</sup>
- A click on the middle of a cover in a server's results opens nothing,
  because the text beside it lies over the picture; on a journal a thinner
  band of the cover does the same: *Article landing page & reading*.
  <sup>td9</sup>
- On a server with many categories (twelve were tried) the links under the
  search box run out of the grey panel on both sides, and on a phone the
  first ones are cut off at the left edge and cannot be reached: *Sections*.
  <sup>td26</sup>

### Retired

<a id="a2"></a>
**A2 — "Published Before" excludes the chosen day** · ✅ · retired. Not on this version.

<a id="a4"></a>
**A4 — Results come in no particular order** · ✅ · retired. Not on this version.

<a id="a5"></a>
**A5 — Typed words match and combine differently on different databases** · ✅ · retired. Not on this version.

<a id="a6"></a>
**A6 — The bare Search page lists everything, except on a press** · ✅ · retired. Not on this version.

<a id="a9"></a>
**A9 — Two search settings in the configuration file still promise an effect but change nothing** · ✅ · retired. Not on this version.

<a id="a11"></a>
**A11 — A reader's search never finds a word that appears only in an article's or book's full text** · ✅ · retired. Not on this version.

<a id="a12"></a>
**A12 — A Search link that sorts the results by published date shows an empty error page** · ✅ · retired. Not on this version.

<a id="a17"></a>
**A17 — A Search link naming an unknown sort shows an empty error page** · ✅ · retired. Not on this version.

<a id="a18"></a>
**A18 — On a site east of UTC, the date filters apply the day before the chosen date** · ✅ · retired. Not on this version.

<a id="a19"></a>
**A19 — An article, book or preprint imported already published with Native XML is never found by search** · ✅ · retired. Not on this version.

<a id="a21"></a>
**A21 — Every Search page and every category page shows an empty error page** · ✅ · retired. Not on this version.

<a id="a22"></a>
**A22 — A contributor who has a Preferred Public Name is not found by their given or family name** · ✅ · retired. Not on this version.

<a id="a23"></a>
**A23 — A keyword or subject typed into the search box does not find the article** · ✅ · retired. Not on this version.

<a id="ojs2"></a>
**OJS2 — On the site-wide Search page, "By Journal" limits the first page only and never shows as chosen** · ✅ · retired. Not on this version.

<a id="ojs4"></a>
**OJS4 — Rebuilding one journal's search index by its path leaves Search empty on every other journal** · ✅ · retired. Not on this version.

<a id="omp1"></a>
**OMP1 — Rebuilding one press's search index by its path empties Search on every other press** · ✅ · retired. Not on this version.

<a id="omp3"></a>
**OMP3 — Returning a published book or preprint to the workflow takes its page offline, while Search still links to it** · ✅ · retired. Not on this version.

<a id="ops4"></a>
**OPS4 — Returning a posted preprint to the workflow takes its page offline, while Search still links to it** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code read at ojs `f773b2bdae`, omp `2b54ca0344`, ops `a01504111a`, each
with lib/pkp `f8d3de8bd3` (2026-12-23), unless a note says otherwise. The
drives of 2026-12-27 ran on the same commits, on PostgreSQL, twice on each
app.

<a id="fn-a"></a>
**a — the page and its handler chain.** Each app has its own handler,
`<app>/pages/search/SearchHandler.php` (`APP\pages\search\SearchHandler`,
extending the app's `Handler`; there is no shared one), ops `index` and
`search`, both running the search; dispatched by `pages/search/index.php`.
**Chain check** (multi-app rule 8): OJS's and OPS's add `authorize()` with
`OjsJournalMustPublishPolicy` / `OpsServerMustPublishPolicy` (fn-l) and
the op `similarDocuments` (fn-m); OMP's has neither and reads only `query`
and `searchPage`. OJS and OPS mark the page `CACHEABILITY_NO_STORE`. The
sign-in-to-view gate is `RestrictedSiteAccessPolicy`, site-wide.
Header link: `lib/pkp/templates/frontend/components/header.tpl`,
`.pkp_navigation_search_wrapper`, rendered
`{if $currentContext && $requestedPage !== 'search'}`, string `common.search` "Search"; no app or
default theme overrides `header.tpl`. The only user-dependent code is
`ArticleSearch::formatResults()`'s issue availability, which no template
reads (fn-f). Nothing in the handler or the search classes writes.
Live-probed 2026-12-27 (Purpose; Rules 1, 15; Side effects; Settings,
sign-in to view), OJS, OMP and OPS: the link stood on every kind of reader
page and not on the Search page, the site's pages, the dashboards, Settings
or Profile; in a narrow window inside "Open Menu". Every role, the Site
Administrator and an account with no role in the journal got the visitor's
page and results. The database compared before and after a search: only the
browser's own session row changed; no mail. With sign-in required to view,
the Search page and a results address led to Login and, once signed in, back
to the results.

<a id="fn-b"></a>
**b — the forms.** OJS and OPS: `<app>/templates/frontend/pages/search.tpl`
(OPS lacks the `searchJournal` select block and `role="form"`). Form
`form.cmp_form method="get"`, sent to `search/index` when the page was
opened as `{journal}/search` and to `search/search` when opened there; box
`input#query name="query"` with `placeholder` `common.search` ("Search")
and `<label class="pkp_screen_reader" for="query">` `search.searchFor`
("Search articles for", OPS "Search preprints for"); fieldset legend
`search.advancedFilters`; `{html_select_date_a11y}` twice
(`PKPTemplateManager::smartyHtmlSelectDateA11y()`, legends
`search.dateFrom` "Published After" and `search.dateTo` "Published
Before"; each select with a leading blank option, its label hidden by the
default theme's `search.less`; years `start_year..end_year`);
`input#authors name="authors"` with a visible label `search.author` "By
Author"; OJS-only `select#searchJournal` `{if $searchableContexts}`, label
`search.journal` "By Journal"; `button.submit`. The
`searchSyntaxInstructions` block is empty, so the string
`search.syntaxInstructions` is printed nowhere. Hook points
`Templates::Search::SearchResults::AdditionalFilters` and `::PreResults`:
no bundled plugin registers either. OMP:
`omp/templates/frontend/pages/search.tpl` includes
`components/searchForm_simple.tpl` after the results: `form.pkp_search`
with `aria-label` `submission.search` ("Book Search"),
`input name="query" type="search"` with `aria-label` `common.searchQuery` ("Search Query"), no
placeholder and no visible label, always sent to `search/search`. OPS
archive form: fn-p. Live-probed 2026-12-27 (Fields): notes td1 and td7.

<a id="fn-c"></a>
**c — what is indexed and what is returned.** `APP\search\ArticleSearchIndex`,
`MonographSearchIndex` and `PreprintSearchIndex`,
`submissionMetadataChanged()`: from `$submission->getCurrentPublication()`
only, one text object per kind: each author's `givenName`, `familyName`,
`preferredPublicName`, `affiliation` and `biography` in every locale
(`getData('affiliation')` holds nothing: affiliations are objects of their
own on this version, so none is indexed); `getFullTitles()` (prefix, title,
subtitle) on OJS and OPS, `getData('title')` alone on OMP; `abstract`;
`subjects`, `keywords`, `disciplines`, `type`, `coverage`. The supporting
agencies, section, series and funders are not among them. Files:
`submissionFilesChanged()` reads the submission's `SUBMISSION_FILE_PROOF`
files, those of superseded versions included, through
`SearchFileParser::fromFile()` (plain text, HTML and XML built in; others
by `[search] index[<mime>]`). Stored as words with positions in
`submission_search_keyword_list`, `submission_search_objects` and
`submission_search_object_keywords`. Query: `ArticleSearchDAO`,
`MonographSearchDAO`, `PreprintSearchDAO`, `getPhraseResults()`, joining
the submission's current publication and requiring the submission's status
to be published; OJS also the journal enabled, the issue published and the
publishing mode not "none". No locale filter. The workflow's "Metadata"
page offers "Supporting Agencies" and nothing for funders.
Live-probed 2026-12-18 on `stable-3_5_0`, OJS, OMP and OPS, two runs,
signed out, each word typed into the Search page's box: a contributor's
given name, family name and Preferred Public Name each listed the item,
an emptied Preferred Public Name gave "No Results" ("No titles were
found…" on OMP); a word of the French title with the site read in English,
and a word of the English title and the family name with the site read in
French, listed it; the keyword listed it on all three apps and the subject
on OJS and OPS (none was seeded on the press); the section's or series'
name listed nothing on any.
Live-probed 2026-12-27 (Rules 2, 3): notes td4, td6 and td22. Six items
holding one word, published, in the workflow, unsubmitted, unpublished,
declined and scheduled: a visitor and one account per permission level each
got the published one alone.

<a id="fn-d"></a>
**d — word matching.** `PKP\search\SubmissionSearch::parseQuery()` and
`_parseQueryInternal()` (`lib/pkp/classes/search/SubmissionSearch.php`)
split the query into signed tokens; `search.operator.and` / `or` / `not`
are compared in lower case with the site's current language's strings (en
"and", "or", "not"; fr_CA "et", "ou", "sauf"). A plain word is required; a
word on either side of "or" is optional, and optional words count only
when no required word stands beside them, so "a b OR c" finds what "a"
finds. "OR" clears a "NOT" or "-" on either side of it. A closing bracket
that matches no opening token of its own ends the parse: `_parseQuery()`
cuts "article(s)" into "article(s" and ")".
`_getMergedKeywordResults()` intersects the required words, adds
the optional ones and takes out the excluded ones.
`SubmissionSearchIndex::filterKeywords()`: every punctuation mark and
symbol becomes a space, "*" becomes `%` in a query; lower case; words in
`lib/pkp/registry/stopwords.txt`, shorter than `min_word_length` or
numeric are dropped (the asterisk counts towards the length, so "*" and
"p*" find nothing and "***" lists every published item); the rest is cut at
40 characters. A token that gives
several words is a phrase: `getPhraseResults()` asks for them at
consecutive positions of the same text object, and dropped words take no
position. A whole word is compared with `=`, one with `%` with `LIKE`, so
accents follow the database's collation.
Live-probed 2026-12-27 on PostgreSQL (Rule 4): notes td2 and td3. MySQL and
MariaDB were not driven on this version: whether "etude" finds "étude"
there, and whether anything else differs, is not known.

<a id="fn-e"></a>
**e — the bare page.** With no words at all
`SubmissionSearch::_getMergedArray()` has nothing to look up and the result
is empty, whatever the dates. OJS/OPS templates then print
`search.noResults`. OMP's `search.tpl` prints `catalog.browseTitles` with
the count before testing `{if $searchQuery == ''}`, and nothing but the
form after it. The A1 issue report's walk of 2026-10-15 met the empty box
listing nothing "whatever the filters" on OJS and OPS `stable-3_5_0`.
Live-probed 2026-12-27 (Rule 5): note td8.

<a id="fn-f"></a>
**f — result summaries.** OJS: `frontend/objects/article_summary.tpl` with
`showDatePublished=true hideGalleys=true heading="h3"` (outside a journal
the full title, and the journal's name as the subtitle span; inside, title
and subtitle; authors via `getAuthorString()`; `pages`; date
`date_format:$dateFormatShort`). OPS: `preprint_summary.tpl` with the same
flags; prints the current publication's `keywords`, then
`publication.galley.downloads`, `submission.dates` and, with more than one
published publication, `submission.numberOfVersions` ("Versions:
{$numberOfVersions}"). OMP: `monograph_summary.tpl` (cover,
`seriesPosition`, full title, `getAuthorString(…, true)`, `datePublished`
`date_format:$dateFormatLong`), wrapped two per `.row` by `search.tpl`.
Landing links: `article/view/{id}` · `catalog/book/{id}` ·
`preprint/view/{id}`, with the result's own context path. Subscription
case: `ArticleSearch::formatResults()` computes `issueAvailable` and no
template reads it, hence Rule 16. Live-probed 2026-12-27 (Rules 6, 16):
note td9.

<a id="fn-g"></a>
**g — counts and paging.** `PKPHandler::getRangeInfo($request, 'search')`:
page from `searchPage`, size from the context's `itemsPerPage` (default 25)
or `[interface] items_per_page` at site level;
`SubmissionSearch::retrieveResults()` slices the ordered list and returns a
`VirtualArrayIterator` whose `count` is the total. OJS/OPS `search.tpl`:
sr-only `div[role=status]` with `search.searchResults.foundSingle` /
`foundPlural` passed a `count` (OJS1, OPS1); past the last page
`wasEmpty()` is true, so "No Results". OMP: `catalog.browseTitles` with
`$results->getCount()`, always; `catalog.foundTitlesSearch` /
`foundTitleSearch` / `noTitlesSearch`, chosen by the total, so past the
last page the found sentence stands with no book; `search.searchAgain` → a
named anchor `search-form`. `{page_info}` → `navigation.items`;
`{page_links}` forwards `query`, `authors`, `searchJournal` (OPS
`searchServer`) and the date parts on OJS and OPS, `query` alone on OMP.
`searchPage=0` or empty is page 1. A negative number lists the first 20
results whatever "Items per page" says, under page 1's own line ("1 - 25 of
30 items"); 1.5 lists a shifted, shorter page. No link gives such an
address. "Items per page" on its screen: driven 2026-12-25 for
[Appearance & theming](U10-appearance-and-theming.md) on this version.
Live-probed 2026-12-27 (Rules 7, 8; Settings): notes td10 and td11.

<a id="fn-h"></a>
**h — date filters.** Two readings of the same six parts. Query:
`ArticleSearch` / `PreprintSearch::getSearchFilters()` call
`getUserDateVar('dateFrom', 1, 1)` and
`getUserDateVar('dateTo', 32, 12, null, 23, 59, 59)`: a missing Day is 1 or 32, a missing Month 1 or 12, a
missing Year no filter. `mktime()` rolls day 32 over: 2024 alone → 1
January 2025, June 2024 → 2 July, February 2025 → 4 March, all at 23:59:59
(checked in PHP). `getPhraseResults()` compares the current publication's
`date_published` with `>=` and `<=`, both built in the site's own time
zone. Display: `SearchHandler::_assignSearchFilters()` rebuilds the dates
with `filter_var(…, ['min_range' => …, 'default' => …])`; the options are
not nested under `options`, so the default is never used and a blank Month
or Day becomes 0: a Year alone → 30 November of the year before. Year range:
`Repo::publication()->getDateBoundaries()` (MIN/MAX `date_published` over
the context's publications, any status); with no dates both ends are empty
and the lists hold blank entries only.
Walked 2026-10-15 on `stable-3_5_0`, OJS and OPS, with a word typed (the
A1 issue report): "Published Before" 2026 / Jan with no Day read "No
Results" (the filter applied), the selects then blank / "Dec" / "31"; the
Year alone came back blank / "Nov" / "30"; 2026 / Jan / 31 kept its parts.
Live-probed 2026-12-27 (Rule 9): notes td12 to td14. Year lists: a published
article of 2024 given a second version dated 2022 brought 2022 and 2023 into
the lists while that version was unpublished, and kept 2024 once it was
published; a date in 2028 on a never-published article added 2026 to 2028.

<a id="fn-i"></a>
**i — site-wide search.** With no context, `ArticleSearch::getSearchFilters()`
takes the journal from `searchJournal` (0 or empty = all; an address may
also name it in `journalTitle`), and the handler assigns
`searchableContexts` (enabled journals) for the select, which marks the
chosen one; `{page_links}` forwards it. OPS's `PreprintSearch` reads
`searchServer` the same way with no select in its template. Address:
`index/search` (`index.php/index/search` without URL rewriting). The
must-publish policy is added only `if ($request->getContext())`. No
template links to the site-wide page. A non-numeric page number on OJS's
site-wide page: walked 2026-10-03 (f-a13). Live-probed 2026-12-27
(Rule 10; Actors row 2): note td15.

<a id="fn-j"></a>
**j — order.** `SubmissionSearch::getResultSetOrdering()` defaults to
`score`, descending; `getSparseArray()` scores each hit by the number of
keyword matches (`COUNT(*)` of `getPhraseResults()`, summed over the
words), ties by the position in which the database returned them, later
first. Live-probed 2026-12-27 (Rule 11): note td16.

<a id="fn-k"></a>
**k — index currency.** Listeners in
`lib/pkp/classes/observers/listeners/`: `UpdateSubmissionInSearchIndex`
(`PublicationPublished`, `PublicationUnpublished` →
`UpdateSubmissionSearchJob`), `MetadataChangedListener` (`MetadataChanged` →
`MetadataChangedJob`), `BatchMetadataChangedListener` (the Native XML
import → `BatchMetadataChangedJob`), `RemoveSubmissionFileFromSearchIndex`
and `RemoveSubmissionFromSearchIndex`. Every one only queues a job.
`MetadataChanged` is fired by the publication edit endpoint
(`PKPSubmissionController`, whatever the publication's status, so an
article edited before publication is already indexed when its job has run),
by a galley file's upload and details window (`PKPManageFileApiHandler`),
by the daily publishing of scheduled items (`PublishSubmissions`) and by
OJS's "Publish Issue" (`IssueGridHandler`); by no contributor endpoint (A3).
`UpdateSubmissionSearchJob` empties the entry of a submission that is not
published and rebuilds that of a published one. `SubmissionFileDeleted` is
fired by OJS's and OPS's submission-file repositories and not by OMP's.
Rule 2's status test (fn-c) reads the submission, hence the immediate
effect of unpublishing. On the test installs `[queues] job_runner = Off`,
so jobs run only when the harness drains the queue
(`shared/playwright/support/jobs.js`, serial project only). Live-probed
2026-10-22 on OJS `stable-3_5_0`: a published item imported by Native XML
queued one `BatchMetadataChangedJob`, and with that job run search
reported "Found one item." Walked 2026-10-03 on the three apps (f-a3): a
published title and abstract edited. Live-probed 2026-12-27 (Rules 2, 12; Side
effects): notes td17 to td23. With `job_runner = On` a newly published item
was found 11 to 14 seconds after "Publish".

<a id="fn-l"></a>
**l — the must-publish gate.** OJS
`APP\security\authorization\OjsJournalMustPublishPolicy` (message key
`user.authorization.journalDoesNotPublish`): permits `ROLE_ID_MANAGER`,
`ROLE_ID_SITE_ADMIN`, `ROLE_ID_ASSISTANT`, `ROLE_ID_SUB_EDITOR`,
`ROLE_ID_SUBSCRIPTION_MANAGER` holders in the context; otherwise denies
when `publishingMode == PUBLISHING_MODE_NONE`. A denied policy sends an
anonymous user to Login and a signed-in one to `user/authorizationDenied`
with the message. Default roles per level (`registry/userGroups.xml`,
OJS): manager = Journal Manager, Journal Editor, Production Editor;
sub-editor = Section Editor, Guest Editor; assistant = Copyeditor, Designer,
Funding Coordinator, Indexer, Layout Editor, Marketing and Sales
Coordinator, Proofreader, Editorial Board Member; Translator is
author-level. `ArticleSearchDAO::getPhraseResults()` leaves out journals
whose `publishingMode` is "none", so the roles let through find nothing.
OPS `OpsServerMustPublishPolicy`: its message key
`user.authorization.serverDoesNotPublish` is in no locale file, and
`ops/schemas/context.json` has no `publishingMode`, so the form's value is
discarded on save. OMP has no publishing mode and no such policy: its
Settings › Distribution has the tabs "License", "DOIs", "Search Indexing",
"Payments" and "Statistics". On a new journal no "Publishing Mode" is
chosen, and Search works as on an open-access one.
Live-probed 2026-12-27 (Rule 13; Actors row 1): note td24.

<a id="fn-m"></a>
**m — address-only refinements.** `getSearchFilters()` of OJS and OPS
reads `title`, `abstract`, `galleyFullText`, `discipline`, `subject`,
`type`, `coverage` and `indexTerms` (disciplines, subjects and keywords,
type and coverage together), each parsed like the box and matched against
its own kinds of text; OMP's handler passes `query` alone.
`getResultSetOrderingOptions()`: `score`, `authors`, `publicationDate`,
`title`, `popularityAll`, `popularityMonth`, OJS `issuePublicationDate`,
site-wide `journalTitle` (`serverTitle`, `pressTitle`); `orderDir`
`asc` / `desc`; an unknown value falls back to `score` (walked 2026-10-03
on the three apps with `orderBy=publicationDate`: results listed). Without
a direction names and titles run A to Z, dates newest first. Contributors
sort by the line the result prints; capitals come before small letters and
accented letters last. The older pair `simpleQuery=…&searchField=title`
works too. The popularity sorts: note
td25. `{page_links}` forwards none of
these (fn-g). `similarDocuments`: OJS redirects to the Search page with
the article's keywords, in all their languages together, as the query, and
an article with none opens the bare page; OPS:
`PreprintSearch::getSimilarityTerms()` reads an undefined `$article`. No page of a default
install links to either (fn-q). Live-probed 2026-12-27 (Rule 14): note
td25.

<a id="fn-n"></a>
**n — configuration.** `config.TEMPLATE.inc.php` `[search]` (the same in
the three apps): `min_word_length = 3` ("Minimum indexed word length"),
`results_per_keyword = 500` ("The maximum number of search results fetched
per keyword…"), and commented `index[<mime>]` helper lines for PDF,
PostScript and Word. `min_word_length` is read by
`SubmissionSearchIndex::filterKeywords()`, on indexing and on searching;
`results_per_keyword` by `SubmissionSearch::_getMergedArray()`, the `LIMIT`
of each `getPhraseResults()`; `index[…]` by `SearchFileParser::fromFile()`
and `SearchHelperParser`. No other key exists in the section. Administration ›
"System Information" lists the section's values, without a field to edit
them. Live-probed 2026-12-27 (Settings; Actors row 7): note td29.

<a id="fn-o"></a>
**o — the rebuild tool.** `tools/rebuildSearchIndex.php` (per app; atlas
CLI-029): optional switches, optional context path (unknown path: OJS
`search.cli.rebuildIndex.unknownJournal`, OMP `unknownPress`; OPS's
`unknownServer` is in no locale file, so the tool prints
"##search.cli.rebuildIndex.unknownServer##", where OJS and OMP answer that
the path "could not be resolved to a journal." or "a press."; nothing is
cleared on any), then the
app's `rebuildIndex(true, $context)`: clears the index
(OJS: the named journal's entries only), then queues one
`UpdateSubmissionSearchJob` per submission. OMP exits with
`indexingByPressNotSupported` before clearing; OPS's test
`is_a($server, 'Server')` never matches the class, so it clears and queues
everything. Walked 2026-10-03 on `stable-3_5_0` (ojs `c1cee76b95`, omp
`9c5e24246c`), PKP's default test dataset plus a second, empty context
`u15i`: OJS printed "Indexing "u15i Second" ... 0 articles scheduled for
indexation" and `publicknowledge` stayed searchable; OMP refused with
"This search implementation does not allow per-press re-indexing."; OPS:
f-ops3. Live-probed 2026-12-27 (Side effects; Actors row 6): note td28.

<a id="fn-p"></a>
**p — the OPS archive header.**
`ops/templates/frontend/components/archiveHeader.tpl` (included by
`pages/indexServer.tpl` and `pages/preprints.tpl`; atlas AFFR-078,
owned by *Sections*, search portion cited here) includes
`components/searchForm_archive.tpl`:
`{if !$currentServer || $currentServer->getData('publishingMode') != PUBLISHING_MODE_NONE}` →
`form.pkp_search role="search"` with `aria-label` `submission.search`
("Preprint Search"), sent by GET to `search/search`,
`input name="query" type="text"` with `aria-label` `common.searchQuery` ("Search Query"), no
visible label and no placeholder; `$searchQuery` is never assigned there, so
the page always opens with the box empty; button `common.search`. The
theme's `archiveHeader.less` gives the panel its grey ground and centres
its contents. The page at `preprints` is headed "Archives", as its menu link
reads. Live-probed 2026-12-27 (Rule 17; Fields): note td26.

<a id="fn-q"></a>
**q — the settings tab and the plugin link.** Settings › Distribution:
`lib/pkp/templates/management/distribution.tpl`, tab `indexing` labelled
`manager.setup.searchEngineIndexing` "Search Indexing"; OJS adds "Access"
and "Archiving". Plugin link:
`ojs/plugins/generic/recommendBySimilarity/templates/articleFooter.tpl`,
to `search/search` with the article's keywords as `query`; the plugin is
bundled with OJS only and off by default. Live-probed 2026-12-27
(Cross-feature): note td27.

<a id="fn-r"></a>
**r — no rebuild by itself.** Read from the code: `Upgrade::rebuildSearchIndex()`
of OJS and OPS is named by no upgrade file, and no scheduled task calls the
rebuild. There is no screen to see it on.

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-27 (Fields; Rule 1): on OJS and OPS the box
showed "Search" inside; its label "Search articles for" ("Search preprints
for") was clipped off the screen and was its name in the accessibility tree;
under "Advanced filters" stood "Published After" and "Published Before", each
with selects named "Year", "Month" and "Day", then "By Author" with a visible
label, and nothing else; no help on search syntax. Enter in the box did what
"Search" does. OMP: no label, no hint, the name "Search Query"; the box stood
under the results, and right under the heading and "0 Titles" on the page as
first opened.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-27 (Rule 4), a visitor, the four whole-word
examples word for word, a title word in capitals, the asterisk at the end, the
start and in the middle, and every operator in Rule 4, in English and in
French, as a Reader and as a manager too. "p*" and "*" found nothing, "pu*"
found "publications". "harbour OR NOT survey", "NOT survey OR harbour" and
"harbour OR -survey" listed what "harbour OR survey" lists. "article(s)
harbour" and "article) harbour" listed every item holding "article"; "article
(s) harbour" needed both words; an opening bracket left unclosed changed
nothing. "etude" and "étude" did not find each other. A5's retirement
rests on the code read (fn-d).

<a id="fn-td3"></a>
**td3** — Live-probed 2026-12-27 (Rule 4): phrases in straight quotation
marks, and words joined by a hyphen, a dash, a full stop, "&", "/", ",", ":",
"_" or an apostrophe, were found only where they stand together; words of the
title and the abstract were not taken as standing together. Curly quotation
marks, and one left unclosed, listed what the separate words list. Each common
word named in the rule, "ox", "2024" and "3.5" alone found nothing; "covid19"
was searched. With the site in French "les étude" found nothing where "étude"
alone found the item.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-27 (Rule 3), a made-up word in each part of
one item: title, abstract, keyword, subject, discipline, type, coverage, given
name, family name, Preferred Public Name and biography each found it, in
English and in French whatever language the site was read in; prefix and
subtitle on OJS and OPS only; affiliation, supporting agency, section's or
series' name and copyright holder found nothing. Settles A22's and A23's
retirement. Formatting: `submissionMetadataChanged()` hands the abstract over
with its HTML, where a biography goes through `strip_tags()`; on OMP the title
too. Against two items with the same words, one of them formatted, on the
three apps: "strong", "href", "https", "amp" and the words of a link's address
found the formatted one; "salt marsh" and "marsh birds" in quotation marks did
not find "salt **marsh** birds", and the words without quotation marks did. A
word set bold with the "Bold" button on "Title & Abstract" did the same.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-12-27 (Rule 3), files uploaded with "Change
File" and the queue run: the word of a plain-text, an HTML and an XML file
found the item; that of a PDF, a PostScript, a Word and a CSV file did not.
Settles A11's retirement. Words run together: `SearchHTMLParser::doRead()`
reads the file line by line and takes the tags out with `strip_tags()`, which
leaves no space in their place; seen on the three apps in HTML (paragraphs,
table cells) and XML (a heading and the paragraph after it). For the
paragraphs and the XML the two words typed as one found the item.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-12-27 (Fields, "By Author"), OJS and OPS:
alone the box found the item by a given, family or Preferred Public Name or a
biography word, and not by any other detail; a keyword's word gave "No
Results" on OJS and the preprint on OPS. With a word in the search box both
had to match. The words stayed in the box after the search, on pages 2 and 3
and after a reload. A Reader and a manager got the same lists. "OR":
`SubmissionSearch::_getMergedArray()` puts the words of all boxes into one
list of required, optional and excluded words, and words joined by "or" are
optional, so they no longer count beside a required word of the other box.
"OR" in "By Author" beside a word listed a third author's article; "OR" in the
search box beside a name listed all of that author's; "OR" in both listed what
either box finds; "(harbour OR survey)" beside a name narrowed again.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-12-27 (Rule 5): the page as first opened, "Search"
with the box empty and with three spaces, "Published After" alone and both
dates alone: "No Results" and no list on OJS and OPS, the dates still chosen;
"0 Titles" and the box on OMP. "By Author" alone found its item. Settles A6's
retirement.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-12-27 (Rules 6, 16): OJS cover, title, subtitle,
contributors, pages, date; the issue page printed no date for the same
article. OPS "Downloads: 3 - Submitted … - Posted … - Versions: 2" with two
posted versions, no "Versions" with one. OMP two to a row, "Volume 7", "March
5, 2024", a default picture for a book without a cover. No galley link in any.
Outside a journal OJS alone printed the journal's name. A restricted and an
open article read alike for a visitor, a Reader, a subscriber and the Journal
Manager; the article page then showed "Requires Subscription PDF" to the first
two. The contributor with "Include this contributor when identifying authors
in lists of publications." unticked: reported in
[docs/issues/U41-A3-publication-lists-tick-ignored.md](../../../../docs/issues/U41-A3-publication-lists-tick-ignored.md);
the dead middle of a cover in
[docs/issues/U13-OPS9-preprint-summary-cover-middle-dead.md](../../../../docs/issues/U13-OPS9-preprint-summary-cover-middle-dead.md).

<a id="fn-td10"></a>
**td10** — Live-probed 2026-12-27 (Rule 7; OJS1, OPS1): "Found one item." for
one hit and "##search.searchResults.foundPlural##" for two and for thirty, in
the accessibility tree and clipped off the screen; "1 - 1 of 1 items", "1 - 2
of 2 items" on all three. OMP "0 Titles", "1 Titles", "2 Titles", the three
sentences word for word, and "Search again" scrolling the box into the window.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-12-27 (Rule 8; Settings; A13), 30 hits: "1 - 25 of
30 items 1 2 > >>", then "26 - 30 of 30 items << < 1 2"; word, "By Author",
dates and "By Journal" kept on page 2, a sort in the address lost.
`searchPage=9`: "No Results" on OJS and OPS; OMP "1 Titles", the found
sentence, no book, "201 - 1 of 1 items". With 15 pages, page 1 showed the
numbers 1 to 10 and page 10 showed 5 to 14; at "Page links" 3, page 3 showed
"2 3 4". "Items per page" 2 gave two results a page inside the journal and 25
on the site-wide page.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-12-27 (Rule 9), OJS and OPS, items dated 14, 15
and 16 May: "Published Before" and "Published After" the 15th each listed that
day's item, and both together that item alone. Ten date choices gave the same
lists with `time_zone` Europe/Prague, Pacific/Kiritimati and
America/Los_Angeles as at UTC. Settles A2's and A18's retirement.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-12-27 (Rule 9; A1, A24), OJS and OPS, 37 items on
37 days and 36 choices of the six selects, each searched and searched again
with the form untouched: every list and every date shown as Rule 9 and A1 say,
no message at any point. 2024 with Day 2 took 2 January ("Published After")
and 2 December ("Published Before") and came back as 2023 / Dec / 2.
"Published After" 2024 alone: 28 hits over pages 1 and 2, the selects reading
2023 / Nov / 30 on both.

<a id="fn-td14"></a>
**td14** — Live-probed 2026-12-27 (Rule 9; A14, A15), OJS and OPS: 31
September applied as 1 October, 31 February 2025 as 3 March, 31 February 2024
as 2 March. A never-published item's date set to 2022-03-04 and saved took the
Year lists from 2024-2025 to 2022-2025 at once; choosing that day found
nothing. With no date ever entered the lists held blank entries only and the
page read "No Results".

<a id="fn-td15"></a>
**td15** — Live-probed 2026-12-27 (Rule 10; Actors row 2; Fields, "By
Journal"; A10, OJS5): the page opened by its address for a visitor and for
signed-in users alike, with no link to it on the pages read. One word in two
contexts: 29 hits, each opening inside its own context, the name under the
title on OJS alone. A journal chosen: "1 - 25 of 27 items", page 2 "26 - 27 of
27 items", the choice kept (settles OJS2's retirement). A disabled journal was
absent from the select; one with the publishing mode "none" was in it and gave
"No Results". Home page address: `/index.php/index/en` with two languages,
`/index.php/index` with one; `/index/search` after either "404 Not Found",
`/search` the site-wide page. With one enabled journal left (set in the
database) the site's address opened that journal.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-12-27 (Rule 11): items holding the word 5, 3, 2
and 1 times came in that order, the oldest first because it held it most;
eight more in an HTML galley of the last one moved it to the top once the
queue had run. For two words the sum decided. Items with one occurrence each
came newest first, and in another order when joined by "OR". Settles A4's
retirement.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-12-27 (Rule 12): an item whose page was saved and
its job run before "Publish" ("Post") was listed at once; one never saved only
after the queue ran. Unpublished: gone at once. Published again before the
queue ran: listed at once; after it had run: only after the next run, unless a
page was saved and the queue run in between.

<a id="fn-td18"></a>
**td18** — Live-probed 2026-12-27 (Rule 12; A3): a changed title showed in the
result at once and was found by the old word until the queue ran, then by the
new one only; a keyword and a galley file the same. A contributor added,
renamed and removed queued no job; the result line changed at once, and the
old names still found the item after a queue run. A saved title page, a
keyword, a file, an unpublish and publish, a new version and the rebuild tool
each brought the new names in. The published date showed, and the date filters
followed it, with no job run. OMP: after "Change File" the words of both files
found the book.

<a id="fn-td19"></a>
**td19** — Live-probed 2026-12-27 (Rule 12; A7): version 2's own title word
found nothing before it was published; after that and a queue run the new
title and galley words found the item, the old title word did not and the old
galley word did, with no trace of it on the landing page. Version 2
unpublished: listed at once under version 1's title, by version 2's words
until the queue ran, then by version 1's.

<a id="fn-td20"></a>
**td20** — Live-probed 2026-12-27 (Rule 12; Side effects), OJS: "Unpublish
Issue" took the article out at once and its landing page answered 404;
"Publish Issue" again before a queue run listed it at once, after one only
once the next had run.

<a id="fn-td21"></a>
**td21** — Live-probed 2026-12-27 (Rule 12): an item exported and imported on
Tools › Import/Export › "Native XML Plugin" opened at once and was found by
its title and file text once the queue had run. Settles A19's retirement.

<a id="fn-td22"></a>
**td22** — Live-probed 2026-12-27 (Rule 2; Side effects; A20): no stage of a
published item offered "Decline Submission" or "Delete". Unpublished, declined
and deleted, it stayed out of the results for the visitor and the Site
Administrator. The delete left no index row, with every job still waiting; the
queue then failed the waiting jobs, listed on "Failed Jobs" by class name,
"Details" reading "invalid.job.payload".

<a id="fn-td23"></a>
**td23** — Live-probed 2026-12-27 (Rule 12): on OJS and OPS a published
galley's "Delete" queued a job, and its words found nothing once it had run.
On OMP the file's and the format's "Delete" ("Removed file.", "Publication
Format removed.") queued none: OMP's submission-file repository fires no
`SubmissionFileDeleted`, and a refresh of the published book does not take the
file's rows out. The words still found the book after the queue had run, after
"Title & Abstract" was saved and after "Unpublish" and "Publish" with no run
between; not after a run in between, nor after the rebuild tool.

<a id="fn-td24"></a>
**td24** — Live-probed 2026-12-27 (Rule 13; Actors row 1; OJS3, OPS2): OJS,
"Publishing Mode" at "OJS will not be used…" and saved: the roles Actors row 1
names and the Site Administrator got the page and "No Results" for a published
article's word; Reader, Author, Translator, Reviewer and an account with no
role in the journal got the sentence; a visitor got Login with no reason
given. The site-wide page listed another journal's article with the same word
and none of this one's. OPS: "Posting Mode" said "Saved", showed the choice
until a reload and then none; every role and the visitor still got the page
and the archive box.

<a id="fn-td25"></a>
**td25** — Live-probed 2026-12-27 (Rule 14; A8): one word in one
text of each of eight items: `title`, `abstract`, `galleyFullText`,
`discipline`, `subject`, `type` and `coverage` each listed their own item,
`subject` the keyword's too; OMP ignored them all. Every sort worked both
ways, `journalTitle`, `pressTitle` and `serverTitle` on the site-wide page
included. `orderBy=nonsense` gave the usual order, reversed with
`orderDir=asc`. Page 2 and "Search" dropped sort and refinement; a refinement
alone gave "No Results" on page 2. `similarDocuments`: OJS the Search page
with the article's keywords in the box, OMP "404 Not Found". On OPS
`{server}/search/similarDocuments?preprintId={id}` answered status 500 with an
empty body for every posted preprint, "Call to a member function
getCurrentPublication() on null", and for a number no preprint has, and the
bare Search page for one not posted; on OJS a number no article has answered
the same 500. Popularity:
`{context}/search?query=…&orderBy=popularityAll` and `popularityMonth`
answered status 500 with an empty body; OMP with several books, with none and
on the bare page, "Nested arrays may not be passed to whereIn method."
(`MonographSearch::getSparseArray()` nests the list of IDs); OJS and OPS with
no hit and on the bare page, "Statistics cannot be retrieved without a context
id.", while with hits the results came sorted. The same cases failed at
`index/search`. Settles A12's and A17's retirement.

<a id="fn-td26"></a>
**td26** — Live-probed 2026-12-27 (Rule 17; Fields), OPS: the grey panel with
the box and "Search" side by side, centred, the top-level categories on a line
below, on the home page above "Latest preprints" and on "Archives" under the
heading; no label, no hint. Empty on opening and on a reload; the browser's
Back button showed the typed words; a search opened the Search page with the
words and their results. Twelve top-level categories ran out of the panel at
1280 px, and at 390 px the first were beyond the left edge.

<a id="fn-td27"></a>
**td27** — Live-probed 2026-12-27 (Cross-feature), OJS, "Recommend Similar
Articles" switched on: "Similar Articles" and "You may also start an advanced
similarity search for this article." stood at the foot of an article that
shared a keyword with another published one, and neither on one that shared
none or had none; the link opened Search with the keywords in the box. "Search
Indexing" is a tab of Settings › Distribution on all three apps. The
Subscription Manager: signed in on the journal's Login page, the message
quoted; on the site's, the list of journals.

<a id="fn-td28"></a>
**td28** — Live-probed 2026-12-27 (Side effects; OPS3): the tool with no path
printed "Clearing index ... done" and, for each context, "Indexing "{name}"
... {N} articles scheduled for indexation"; both contexts found nothing until
the queue had run. With one context's path: OJS emptied that journal alone,
OMP refused and changed nothing, OPS emptied and queued every server. Settles
OJS4's and OMP1's retirement.

<a id="fn-td29"></a>
**td29** — Live-probed 2026-12-27 (Settings), the file changed on a server of
the harness's own: at `min_word_length = 5`, nothing indexed again, a
four-letter title word found nothing; at 2 a two-letter word was found only
after a new indexing. At `results_per_keyword = 2` a word held by three items
listed the two where it occurs most, "1 - 2 of 2 items", and that word beside
one held only by the third found nothing. An empty `index[text/html]` left the
HTML galley's word unfound after a new indexing. A converter for PDF brought
the PDF's words in; one naming a program that does not exist left one failed
job per item, "The indexation process exited with the code "127"…"
(`SearchHelperParser.php`). Settles A9's retirement. Live-probed 2026-12-30
(OJS, OPS, two runs each, on a server of the harness's own): with lines for
`application/pdf`, `application/postscript` and `application/msword`, the types
`config.TEMPLATE.inc.php` has examples for, a PDF, a PostScript file and a .doc
were found and a .docx was not; with a line for its own type it was. The programs
set were stand-ins, not the ones the file names.

<a id="fn-s"></a>
**s — seeding for the scenarios.** Scratch contexts and published
submissions come from the scenario API (`docs/process/scenarios.md`; what
this version's copy refuses is in `lines/stable-3_5_0/NOTES.md`):
`POST scenarios/context` with the throwaway `users[]` a scenario signs in
with (a manager, an author as submitter, a reader), then
`POST scenarios/submission` with `submitted: true`, `published: true`, a
chosen `title`, `abstract` and, where a scenario needs one, `datePublished`
(`YYYY-MM-DD`). A seed with no `decisions` is published from Copyediting
(OPS: Production), and an article with no `issue` goes into the journal's
current one. A seeded user has no family name unless `familyName` is given,
and the submitter becomes the one contributor. A preprint server's scratch
section needs `wordCount: 0`, or the workflow's "Title & Abstract" answers
500. Publishing through the API queues the index job as the screen does, so
every scenario that expects a hit runs in the serial project and calls
`runJobs()` after seeding and after any republish (fn-k). Scenarios that
read a state before the jobs have run (5 and 15) are tagged `@solo`: another
test's drain would run their jobs first. Use one made-up token per article,
letters only and all of one length (digits-only words are dropped, fn-d).
The behavior each scenario asserts was live-probed on 2026-12-27 in the
notes named below; the scenarios themselves are run by the suites.

<a id="fn-s1"></a>
**s1** — Two published articles in a scratch journal, each with its own
token in the title; the first with
`coverImage: {file: 'profile-image-400.png'}` on OJS and OPS (the key answers
400 on OMP);
header link `a.pkp_search` → `search`; expect one `li` in
`ul.search_results` (OMP: one `.obj_monograph_summary`). The form's own
button, `.page_search form.cmp_form button[type="submit"]`, shares its name
with the header's link. The count line is `{page_info}`
(`navigation.items`) and the page links `{page_links}`, absent with one
page; the status line is `div[role=status]` with
`search.searchResults.foundSingle` (OJS and OPS). The hint is the
`placeholder` of `input#query`, the label the clipped
`<label class="pkp_screen_reader" for="query">`: read the computed clip, not
the size (notes b, td1). The mail read: `pkpMail` scoped to the scratch
context's throwaway addresses (`<username>@mail.test`), zero messages after
the searches. Notes td1, td8, td9, td10.

<a id="fn-s2"></a>
**s2** — The context: `supportedLocales` and `supportedSubmissionLocales`
both `['en', 'fr_CA']`; the section's name through `sections[]` (OJS, OPS:
the first entry renames the default section, so every article sits in it) or
`series[]` with the book's `series` path (OMP). The first article: `title` as
a locale map, `en` "The publications of children about {token}" and `fr_CA`
"Une étude sur les {frToken}"; `subtitle`, `keywords`, `subjects` and
`disciplines` with one token each, the submitter's `familyName` a token, and
the abstract
`An abstract about {abstractToken} and its measurement by ox cart in 2024.`
The second's abstract is `A plain abstract about a regional periodical.`; the
third's holds no "and", "children" or "harbour". "About" is in
`stopwords.txt`, so "children-{token}" is a phrase the title holds (fn-d).
"By Author" keeps its words from search to search on the results page: empty
`input#authors` before the next bullet. The French steps open the Search page
under the `fr_CA` address; "OU" is `search.operator.or` there. The accent step
asks `onPostgres` (`shared/playwright/support/database.js`, PRINCIPLES D8):
MySQL and MariaDB were not driven (fn-d). Strings as fn-s3. Notes td2, td3,
td4, td7, td9.

<a id="fn-s3"></a>
**s3** — Strings: `search.noResults` "No Results" (OJS, OPS);
`catalog.noTitlesSearch`, `search.searchAgain` and `catalog.browseTitles`
(OMP). One published article with its own token is the positive control.
Notes td8, td10.

<a id="fn-s4"></a>
**s4** — The unpublished sibling: `createSubmission` with
`submitted: true`, `published: false`, the same token in its title; sign in
as the scratch journal's manager. Notes c, td22.

<a id="fn-s5"></a>
**s5** — Unpublish through the workflow's publication area ("Unpublish"; OPS
"Unpost"; *Publish, schedule & versions*); the removal needs no queue run
(fn-k). `runJobs()` runs after the unpublish, so the index is emptied, and
again after the republish; a contributor's save queues nothing (A3), so the
Preferred Public Name does not bring the words back early. The submitter is
seeded with a given and a family name that stand nowhere else in the journal;
the contributor window requires "Country", empty on a seeded entry. The
unpublish and publish without a run between them come with no `runJobs()` and
no save in between (`@solo`, fn-s). The issue (OJS): the context's `issues[]`
with one `published: true` entry and the submission's `issue`; "Unpublish
Issue" is the issue row's action on Issues › "Back Issues", which moves the
issue to "Future Issues", where its row offers "Publish Issue"; `runJobs()`
between the two and again before the last search; the landing page
`article/view/{id}` is read by address. Notes c, td17, td20.

<a id="fn-s6"></a>
**s6** — 27 published articles sharing one token, all by the one submitter,
seeded with a `familyName` token; the page size is the scratch context's
`itemsPerPage` default 25. The article whose abstract holds the token too is
the first one seeded: articles with equal counts came newest first when
driven (note td16), so the oldest at the top shows the count decided. The
date step: the articles are published on the seed day, so the Year list holds
that year alone; `dateFromYear` the current year, `dateFromMonth` 1,
`dateFromDay` 1. The status line's raw code with several hits (OJS1, OPS1) is
not read. Notes td10, td11, td16.

<a id="fn-s7"></a>
**s7** — The 1st and 15th of a past month through `datePublished` on the two
seeds; choose all three parts of each filter (A1). The date selects are
`select[name="dateFromYear"]` (`…Month`, `…Day`, `dateTo…`), the blank choice
their first option. The journal with nothing published: a second
`POST scenarios/context` with no submission. The moved date: the scratch
context's manager edits `[name="datePublished"]` on the workflow's "Issue"
page (OPS "Preprint entry") and presses "Save"; no `runJobs()` runs between
that save and the visitor's search, since the result line and the filters
read the publication's own `date_published` (fn-h, fn-k). Notes td8, td12,
td13, td14, td18.

<a id="fn-s8"></a>
**s8** — Two scratch journals: the first with `itemsPerPage: 2` and 26
articles sharing a token, the second with one article and
`datePublished: '2019-03-05'`. The home page is opened at `<host>/`, which
lands on `…/index.php/index/en`; then `…/index.php/index/en/index/search`
gives "404 Not Found" and `…/index.php/index/en/search` the site-wide page.
The Year lists also hold the years of the other journals on the install, so
assert the years named and not the whole list. The select is
`select#searchJournal`; a result's title link holds the journal's name in its
text, so match a title with a filter. Notes i, td11, td14, td15.

<a id="fn-s9"></a>
**s9** — Settings › Distribution › Access, `input[name="publishingMode"]`,
`manager.distribution.publishingMode.none`; message
`user.authorization.journalDoesNotPublish`; the Control's save chooses open
access. The subscription journal: the context scenario's
`publishingMode: subscription` with two `issues[]`, both `published: true`,
one `accessStatus: 'subscription'` and one `accessStatus: 'open'`, one
article in each through the submission's `issue`, then `runJobs()`; the
results compared as markup (title, contributors, date; no icon, label or
note). On the site-wide page the journal is not chosen in "By Journal"
(OJS5). Notes l, td9, td24.

<a id="fn-s10"></a>
**s10** — `form.pkp_search` in the archive header of the server's home page
and of `preprints` ("Archives"); the box is `input[name="query"]`, found by
its name "Search Query". The category: one entry in the context scenario's
`categories[]` (a scratch server created without the key has none, so no
category line). The Back step is the browser's back navigation
(`page.goBack()`) from the Search page; the Control opens the home page by its
address. Notes p, td9, td26.

<a id="fn-s11"></a>
**s11** — The book in a seeded `series[]` entry with
`seriesPosition: 'Volume 7'`. `catalog.browseTitles` renders "1 Titles" (no
singular form); `catalog.foundTitleSearch`; the form is `form.pkp_search`
after the results, "Search again" a link to the named anchor `search-form`.
Notes td1, td8, td9, td10.

<a id="fn-s12"></a>
**s12** — Two published articles seeded as fn-s, the manager from the
context's `users[]`. After "Unpublish" ("Unpost"), as the manager: on OJS and
OMP "Copyediting" › "Cancel Copyediting", then "Submission" › "Decline
Submission"; on OPS "Production" › "Decline Submission"; each decision page is
finished with "Record Decision". Then "Delete" on the stage that offers it,
and "Confirm" in the "Delete" window. `runJobs()` runs before the delete, so
no job of the submission is left to fail (A20), and none between the delete
and the search. Notes c, td22.

<a id="fn-s13"></a>
**s13** — Five published articles, the abstracts of all five the same
sentence without the five words of the titles
(`A plain abstract about a regional periodical.`), and no section or contributor holding one. None of
"harbour", "study", "survey", "valley" and "children" is in `stopwords.txt`;
"of" and "the" are. Compare the lists sorted: the order of equal counts is
not fixed (Rule 11). Curly quotation marks are U+201C and U+201D. Notes d,
td2, td3.

<a id="fn-s14"></a>
**s14** — The four files are made by the test, each with a token in its text,
and uploaded as the manager with "Change File" on a galley (OMP: a
publication format), or are the fixtures where one holds a word of its own:
the campaign's PDF fixtures hold no text, so the PDF has to be one that does,
or its "No Results" proves nothing. Keep each token inside one paragraph
between spaces: words with only tags between them are read as one (Rule 3).
On OPS and OJS a galley's "Delete" is in its row's menu on "Galleys". On OMP
"Change File" stands on the format's row of "Publication Formats".
`runJobs()` after the uploads and after each change. No index line for a file
type is set in the test installs' `config.test.inc.php`. Notes n, td6, td18,
td23.

<a id="fn-s15"></a>
**s15** — The context:
`metadata: {type: 'enable', coverage: 'enable', agencies: 'enable'}`
beside the default keywords; type and coverage have no
submission key, and `supportingAgencies` none on OMP, so all are typed on
screen. The contributor's family name is the same in both versions and no
step changes it, so the two reads "at once" do not depend on whether the jobs
have run (`@solo` all the same, fn-s). "Create New Version" asks "Yes" or "No".
The import file is a "Native XML Plugin" export of another published article
(Tools › Import/Export), its title's word replaced in the file before it is
imported on the same page; the exported article itself is seeded under a
contributor of its own. Notes c, td4, td9, td18, td19, td21.

<a id="fn-f-a1"></a>
**f-a1** — fn-h: the query keeps `getUserDateVar()`'s defaults, the display
path loses them. Walked 2026-10-15 on OJS and OPS `stable-3_5_0` (ojs
`ca763c91cd`, ops `44aec6e131`, lib/pkp `4045d9241e`): "Published Before"
2026 / Jan filtered the results and came back blank / "Dec" / "31", a Year
alone under "Published After" blank / "Nov" / "30". Live-probed 2026-12-27
on OJS and OPS (note td13): the second press, Year lists holding the year
before, a Year and a Day without a Month, and the page links.
Issue report: [docs/issues/U15-A1-partial-date-filter-ignored.md](../../../../docs/issues/U15-A1-partial-date-filter-ignored.md), filed as [pkp-e2e#707](https://github.com/pkp/e2e/issues/707).

<a id="fn-f-a3"></a>
**f-a3** — fn-k: `addContributor()`, `editContributor()` and
`deleteContributor()` of `PKPSubmissionController` fire no
`MetadataChanged`. Walked 2026-10-03 on OJS, OMP and OPS `stable-3_5_0`
(ojs `c1cee76b95`): a contributor added to a published item queued no job
and was not found by name, while an edited title and abstract were found
once the queue had run. Live-probed 2026-12-27 on the three apps, for an
added, a renamed and a removed contributor (note td18).
Issue report: [docs/issues/U15-A3-published-edits-never-reach-search.md](../../../../docs/issues/U15-A3-published-edits-never-reach-search.md), filed as [pkp-e2e#704](https://github.com/pkp/e2e/issues/704).

<a id="fn-f-a7"></a>
**f-a7** — fn-c: `submissionFilesChanged()` collects the submission's
`SUBMISSION_FILE_PROOF` files with no filter on the publication, while
`submissionMetadataChanged()` reads the current publication alone.
Live-probed 2026-12-27 on the three apps (note td19); on OMP also with
version 2's copy of the old file deleted before it was published.

<a id="fn-f-a8"></a>
**f-a8** — fn-m, fn-g. Live-probed 2026-12-27 (note td25).

<a id="fn-f-a10"></a>
**f-a10** — fn-b, fn-f, fn-i: OPS's `search.tpl` has no select, though its
handler reads and forwards `searchServer`; OMP's form has one box and its
handler reads `query` alone; `monograph_summary.tpl` and
`preprint_summary.tpl` print no context name, while `article_summary.tpl`
prints the journal's outside a journal. Live-probed 2026-12-27 (note td15):
OPS with `searchServer={id}` listed 27 hits, page 2 "26 - 27 of 27 items",
and "Search" pressed 29.

<a id="fn-f-a13"></a>
**f-a13** — fn-g: `PKPHandler::getRangeInfo()` passes the raw `searchPage`
value on, and `SubmissionSearch::retrieveResults()` does arithmetic with it
(`lib/pkp/classes/search/SubmissionSearch.php:303`). Walked 2026-10-03 and
again 2026-12-07 on OJS, OMP and OPS `stable-3_5_0` (ojs `2a8ff45160`, omp
`a8787f4f6`, ops `92278a87ad`, lib/pkp `c9944f479a`):
`…/search/search?query=…&searchPage=abc` answered status 500 with an empty
body for a word that finds something and for one that finds nothing, and so
did OJS's site-wide page. Live-probed 2026-12-27 on the three apps:
`searchPage=abc` and `2x`, with hits, with none and on the bare page, and
`abc` on the site-wide page of a journal, press and server site, with and
without words: 500 and an empty body each time.
Upstream: `pkp/pkp-lib#13982` (open), fix in PR `pkp/pkp-lib#13983`, not yet
merged (2026-12-07).
Issue report: [docs/issues/U15-A13-search-text-page-number-blank-page.md](../../../../docs/issues/U15-A13-search-text-page-number-blank-page.md), filed as [pkp-e2e#721](https://github.com/pkp/e2e/issues/721).

<a id="fn-f-a14"></a>
**f-a14** — fn-h: both the query and the display build the date with
`mktime()`, which rolls an out-of-range day forward; `getUserDateVar()`
accepts any day 1..31 and the Day list is
`smartyHtmlSelectDateA11y()`'s fixed 1..31. Live-probed 2026-12-27 (note
td14).

<a id="fn-f-a15"></a>
**f-a15** — fn-h: `getDateBoundaries()` takes MIN and MAX `date_published`
over the context's publications with no status filter. Live-probed
2026-12-27 (notes td14 and fn-h).

<a id="fn-f-a16"></a>
**f-a16** — fn-i. The question was raised on 2026-09-02.

<a id="fn-f-a20"></a>
**f-a20** — fn-k: `UpdateSubmissionSearchJob::handle()` and
`MetadataChangedJob::handle()` throw
`JobException(JobException::INVALID_PAYLOAD)` when the submission is gone,
and Laravel records the job in `failed_jobs`. The article's index rows go
with the submission by a cascading foreign key (`SubmissionsMigration.php`),
so `RemoveSubmissionFromSearchIndexJob` finds nothing left. The job classes
are shared by the three apps. Live-probed 2026-12-27 on the three apps (note
td22): `JobException: invalid.job.payload` from both jobs.

<a id="fn-f-a24"></a>
**f-a24** — `PKPTemplateManager::smartyHtmlSelectDateA11y()` builds the names
with PHP's `date('M')`, so no translation can reach them. Live-probed
2026-12-27 on OJS and OPS with the site read in French: the form's legends
"De" and "À", the months "Jan" to "Dec".

<a id="fn-f-ojs1"></a>
**f-ojs1** — fn-g: `templates/frontend/pages/search.tpl` passes `count`
to `search.searchResults.foundPlural`, whose `en` entry ("Found {$count}
items.") has no plural forms, so `translatePlural()` returns null and the
key prints as `##search.searchResults.foundPlural##`. Walked 2026-10-03 on
OJS `stable-3_5_0` (`c1cee76b95`): two hits read the raw code, with "1 - 2
of 2 items" under the list. Live-probed 2026-12-27 (note td10).
Upstream: `pkp/pkp-lib#10691` and `pkp/pkp-lib#12642` (open, 2026-10-03).
Issue report: [docs/issues/U15-OJS1-OPS1-search-result-count-screen-reader.md](../../../../docs/issues/U15-OJS1-OPS1-search-result-count-screen-reader.md), filed as [pkp-e2e#725](https://github.com/pkp/e2e/issues/725).

<a id="fn-f-ojs3"></a>
**f-ojs3** — fn-l: a denied authorization policy redirects an anonymous
request to `login?source=…`, so the "does not publish" message is reached
only by signed-in users. Live-probed 2026-12-27 (note td24).

<a id="fn-f-ojs5"></a>
**f-ojs5** — fn-i: `searchableContexts` holds every enabled journal, while
`ArticleSearchDAO::getPhraseResults()` leaves out one whose `publishingMode`
is "none" (fn-l). Live-probed 2026-12-27 (note td15), a journal with a
published article that holds the searched word.

<a id="fn-f-omp2"></a>
**f-omp2** — fn-b, fn-e, fn-f, fn-g: `omp/templates/frontend/pages/search.tpl`
and `components/searchForm_simple.tpl`; OMP's handler passes the typed words
alone to the same `SubmissionSearch::retrieveResults()`. Live-probed
2026-12-27 (notes td1, td8, td9 and td10).

<a id="fn-f-ops1"></a>
**f-ops1** — fn-g: OPS's `search.tpl` has the same block as OJS's (f-ojs1).
Walked 2026-10-03 on OPS `stable-3_5_0` (`38b61882d3`): the raw code with
more than one hit. Live-probed 2026-12-27 (note td10).
Issue report: [docs/issues/U15-OJS1-OPS1-search-result-count-screen-reader.md](../../../../docs/issues/U15-OJS1-OPS1-search-result-count-screen-reader.md), filed as [pkp-e2e#725](https://github.com/pkp/e2e/issues/725).

<a id="fn-f-ops2"></a>
**f-ops2** — fn-l, fn-p: the policy's message key exists in no `.po` file of
the OPS checkout, and `ops/schemas/context.json` has no `publishingMode`, so
`OpsServerMustPublishPolicy` and the archive form's `{if}` compare against
a value that is never stored. Live-probed 2026-12-27 (note td24); the
refusal page, opened by its address as a Reader, printed
"##user.authorization.serverDoesNotPublish##".

<a id="fn-f-ops3"></a>
**f-ops3** — fn-o: `is_a($server, 'Server')` names no loaded class, so the
refusal the tool was built with ("does not allow per-server re-indexing")
never fires, and `clearIndex()` empties every server's entries. Walked
2026-10-03 on OPS `stable-3_5_0` (`38b61882d3`, PKP's default test dataset
plus a second, empty server `u15i`): the rebuild by the path `u15i` printed
"Indexing "Public Knowledge Preprint Server" ... 19 articles scheduled for
indexation", and the index's 136 rows went to 0 and back to 136 once the
queue had run. Live-probed 2026-12-27 (note td28).
Issue report: [docs/issues/U15-OMP1-OPS3-search-rebuild-by-path-empties-other-contexts.md](../../../../docs/issues/U15-OMP1-OPS3-search-rebuild-by-path-empties-other-contexts.md), filed as [pkp-e2e#727](https://github.com/pkp/e2e/issues/727).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Search page (in a journal) | `{journal}/search` · `{journal}/search/index` · `{journal}/search/search` (the form is sent by GET, fn-b) | ROUTE-024 · ROUTE-048 (OJS) · ROUTE-067 (OMP) · ROUTE-083 (OPS) · AFFR-083, 084 (OJS/OPS form and results) · AFFR-085 (OMP page) |
| Site-wide Search page | `index/search` (`index.php/index/search` without URL rewriting) | ROUTE-024 |
| Header "Search" link | every context page, `header.tpl` (owned by *Navigation menus & site chrome*) | AFFR-007 (cited) |
| Preprint-server archive header search box | server home · `preprints`, the "Archives" page (archive header owned by *Sections*; search-form portion cited here) | AFFR-078 (rider) · AFFR-027 (home-page include, owned by *Appearance & theming*) |
| Address-only refinements | query parameters listed in fn-m | ROUTE-024 |
| Similar documents | `search/similarDocuments?articleId=` (OJS) · `?preprintId=` (OPS, a blank page for a posted preprint): no page links to it | ROUTE-048 · ROUTE-083 |
| Config | `config.inc.php` `[search]` | SET-054 |
| Index refresh jobs | `UpdateSubmissionSearchJob`, `MetadataChangedJob`, `BatchMetadataChangedJob`, `RemoveSubmissionFileFromSearchIndexJob`, `RemoveSubmissionFromSearchIndexJob` (fn-k) | JOB-027 |
| Index rebuild | `php tools/rebuildSearchIndex.php [path]` | CLI-029 (reference only, per the CLI ruling) |

## Reference — code anchors

- `<app>/pages/search/SearchHandler.php` · `<app>/pages/search/index.php` — the page, one handler per app
- `lib/pkp/classes/search/SubmissionSearch.php` · `SubmissionSearchDAO.php` · `SubmissionSearchIndex.php` — query parsing, merging, order, paging; word filtering and storage
- `<app>/classes/search/` — `ArticleSearch`, `ArticleSearchDAO`, `ArticleSearchIndex` (OJS); `MonographSearch…` (OMP); `PreprintSearch…` (OPS): filters, the lookup query, what is indexed
- `lib/pkp/classes/search/SearchFileParser.php` · `SearchHTMLParser.php` · `SearchHelperParser.php` — galley text extraction; `lib/pkp/registry/stopwords.txt`
- `lib/pkp/classes/core/PKPRequest.php::getUserDateVar()` · `PKPHandler::getRangeInfo()`
- `lib/pkp/jobs/submissions/` · `lib/pkp/jobs/metadata/` · `lib/pkp/classes/observers/listeners/` — the refresh (fn-k)
- `lib/pkp/classes/migration/install/SubmissionsMigration.php` — the three `submission_search_…` tables
- `<app>/tools/rebuildSearchIndex.php`
- Templates: `ojs/templates/frontend/pages/search.tpl`, `ops/templates/frontend/pages/search.tpl`, `omp/templates/frontend/pages/search.tpl` + `components/searchForm_simple.tpl`, `ops/templates/frontend/components/archiveHeader.tpl` + `searchForm_archive.tpl`, `lib/pkp/templates/frontend/components/header.tpl`; `PKPTemplateManager::smartyHtmlSelectDateA11y()`, `smartyPageInfo()`, `smartyPageLinks()`
- `<app>/classes/security/authorization/OjsJournalMustPublishPolicy.php` · `OpsServerMustPublishPolicy.php`
- `config.TEMPLATE.inc.php` `[search]` (the same in the three apps)
