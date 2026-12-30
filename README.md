# ibm-research — a Zola theme

A Zola theme that reproduces the look and feel of the IBM Research website
([research.ibm.com/blog](https://research.ibm.com/blog) for the listing page and
the `/projects/*` pages for content pages), including its responsive grid
geometry, while removing IBM branding: logos are images you supply, and there
are no IBM company assets in the theme (fonts shipped are IBM Plex, which are
SIL OFL licensed; icons are from the Carbon icon set, Apache-2.0).

## Layout overview

- Carbon 2× grid: 4 columns up to `42rem`, 8 columns to `66rem`, 16 columns
  from `66rem`, page capped at `99rem` centered beyond that.
- Fixed masthead (48px) with: your logo, optional name, **Blog** (always the
  current section) and **About** links, a search icon that lets the search
  field take over the nav area and shows results in a flat panel under it
  (search runs in the browser over Zola's index — see *Search* below), and a
  dark-mode toggle.
- Homepage sidebar: configurable site name, "Categories" and "Tags" as link
  lists (a tag here is a link to a tag page, so it is a Carbon link, not a
  Carbon tag). On the right: the featured post (first entry of the
  current page) with cover image on top, then the full-width listing.
- Listing: the first entry of every page is the hero card; the rest are laid
  out in rows of four 1x cards, two 2x cards or one 4x card — never three
  cards, so every row is full. An entry with `size = 4` gets a row of its own
  (a full-bleed split card — text left, cover right — when it has a cover).
  Every card that has a cover shows it; all cells in a row have the same
  height.
- Pagination bar below the listing (12 posts per page default).
- Black footer: your logo, then configurable link groups flowed into 3 columns.
- `simple.html` works for both pages and sections; use it for an "About"
  section (`content/about/_index.md`) so that it is not listed in the blog
  paginator.
- Content pages: cover (3:2) + title + language-switch button header;
  left sidebar with site name, Tags, Categories; sticky table of contents
  built from the `h1` headings of the markdown (with scroll-spy highlight);
  markdown body with IBM styles (paragraphs, headings, lists, tables, quotes,
  code); `---` rules run as black lines from the sidebar divider to the right
  page border;
  margin notes in the right column area via the `margin` shortcode;
  optional "Resources" card grid and "Contributors" people grid.

## Installation

Requires **Zola 0.23+** (Tera v2). Copy this directory to
`themes/ibm-research` in your Zola site and set `theme = "ibm-research"` in
`config.toml`.

Note: Zola 0.23 runs Tera over your markdown content. If your prose contains
`{{ ... }}`-like text, wrap it in `{% raw %}...{% endraw %}`.

## Site configuration (`config.toml`)

```toml
base_url = "https://example.com"
title = "Research Blog"
theme = "ibm-research"
compile_sass = false                    # the theme ships plain CSS
build_search_index = true              # the masthead search reads this index
taxonomies = [{ name = "tags" }, { name = "categories" }]   # optional but recommended

[search]
index_format = "fuse_json"             # fuse.js, matched character by character
include_title = true
include_content = true

[slugify]
taxonomies = "safe"                    # optional: keep non-ASCII tag names in the URLs


[extra]
site_name = "Research Blog"       # text in the left sidebar top slot
masthead_name = "Research"        # name next to the logo in the top bar
logo = "/img/logo.svg"            # masthead logo (dark-on-light)
logo_square = true                # the logo is an icon, not a 58x23 wordmark
logo_dark = "/img/logo-dark.svg"  # footer logo (light-on-dark, falls back to logo)
logo_alt = "Site logo"
logo_href = "/"

blog_label = "Blog"
about_label = "About"
about_url = "/about/"

search_placeholder = "Search topics, titles and authors"
search_result_label = "%d result"      # %d is the number of hits
search_results_label = "%d results"
search_no_results_label = "No results"
search_error_label = "Search is unavailable"
search_index = "/search_index.en.json" # only if you rename Zola's index file

# Tag URLs come from Zola (`get_taxonomy_url`), so they follow `[slugify]`:
# with `taxonomies = "safe"` a tag such as 动漫 is served at /tags/动漫/.

# Homepage sidebar lists (optional)
# If omitted (or empty), the lists are derived from the `categories` and
# `tags` taxonomies of the site, linking to /categories/<slug>/ and /tags/<slug>/.
categories = [
  { name = "News", url = "#" },
  { name = "Research", url = "#" },
]
tags = [
  { name = "AI", url = "/tags/ai/" },
  { name = "Quantum", url = "#" },
]

# Footer link groups (each is a column-section; they flow into 3 columns)
footer_columns = [
  { title = "Focus areas", links = [
    { label = "Semiconductors", url = "#" },
  ]},
]

# Card category icon mapping (see icons.html for available names)
[extra.category_icons]
news = "news"
research = "research"
release = "release"
releases = "release"
explainer = "explainer"
"q & as" = "qa"
puzzle = "puzzle"
"technical notes" = "news"

# Available icon names: release, research, news, qa, puzzle, explainer,
# blog, presentation
```

## Homepage listing

Create `content/_index.md`:

```markdown
+++
sort_by = "date"
paginate_by = 12
paginate_path = "page"
template = "index.html"
page_template = "page.html"
+++
```

Each blog post is a leaf bundle `content/my-post/index.md`:

```toml
+++
title = "Granite 4.2 brings native reasoning to enterprise agents"
date = 2026-08-25

[taxonomies]
tags = ["AI", "Foundation Models"]
categories = ["Release"]     # optional; first one is used as the card label

[extra]
size = 4                     # 4 = a full-width row of its own; rows are
                             # otherwise composed automatically
cover = "cover.png"          # image co-located in the bundle
category = "Release"         # overrides the taxonomy; mapped to an icon via category_icons
authors = ["Mike Murphy", "Kim Martineau"]   # joined with ", " and " and "
+++
```

Rows:
- the first entry of a page is always shown as the featured hero card
- `size = 4` → a row of its own: a full-width split card when the entry has a
  cover, a full-width text card otherwise
- every other entry is packed into rows of four 1x cards, two 2x cards (cover
  cropped to 21:9) or one 4x card, so a row is never left partly empty and
  never holds three cards; a card shows its cover whenever it has one, and
  every card in the grid uses the same type scale

Cards are linked to the post page; tags link to `/tags/<slug>/`.

## Blog content pages (`page.html`)

Page-specific extra fields:

```toml
[extra]
language_label = "中文"            # renders the black language-switch button
language_url = "/zh/my-post/"

tags_label = "Tags"                # sidebar section titles (per page)
categories_label = "Categories"
categories = [ { name = "Zurich", url = "#" } ]   # per-page sidebar links

resources_label = "Resources"
resources = [
  { type = "Blog Post", title = "…", url = "…", source = "Research Blog", date = "2025-12-05" },
  # type decides the icon: "Blog" | "News" | "Presentation" (falls back to "news")
]

contributors_label = "Contributors"
contributors = [
  { name = "Abu Sebastian", description = "Manager, …", url = "#", avatar = "photo.jpg", initials = "AS" },
  # avatar/initials optional: initials are computed from the name otherwise
]
```

### Markdown conventions

- `# Heading 1` — section headings; these appear in the sidebar TOC with
  scroll-spy highlight. Deep headings (`##`, `###`, …) stay in the body.
- `---` horizontal rules extend to the right page border.
- Margin notes: `{% <margin> %}note text{% </margin> %}` renders a numbered
  superscript marker inline and floats the note in the right-hand free column
  (on small screens it becomes a regular bordered box in the flow).
- Do not enable syntax highlighting to match the reference code blocks
  (plain, gray background) — the demo config omits `[markdown.highlighting]`.
- Figures: use raw HTML
  `<figure><img src="…"><figcaption>Caption</figcaption></figure>`.

## Stylesheets

- `static/css/site.css` — generated: the reference site's styles, purged to
  what the templates use, plus the theme glue. Rebuild it with
  `analysis/make-site-css.sh`.
- `static/css/overrides.css` — the hand-maintained theme layer, loaded after
  `site.css`: masthead hairline and square logo, search field and results
  panel, tag links, listing rows and hairlines, separator extent, footer
  accordion, flatness.
- `static/css/dark.css` — generated by `tools/gen_dark_css.py` from the two
  files above (Carbon g100 tokens plus a remap of every hard-coded light
  colour). Re-run the script after changing either of them.

## Typography, colors, spacing

The theme ships the IBM Plex Sans/Mono families and the extracted stylesheet
of the reference site (Carbon Design System + the site's own component styles),
reduced to only the rules the templates use. The light "white" Carbon theme is
used for pages; the footer uses the dark tokens locally.

## JavaScript

`js/site.js` (vanilla) provides the presentation behaviors: masthead search
(open/close, and the search itself), mobile menu drawer, footer accordion, the
TOC scroll-spy and the mobile TOC select jumps.

`js/dark.js` toggles the dark theme: the choice is stored in `localStorage`
and defaults to the system preference; the class is applied before first
paint by an inline script in `base.html`.

## Search

The search is entirely client-side: there is no server and no external
service.

- Zola builds `search_index.<default_language>.json` (Fuse format) when
  `build_search_index = true` and `[search] index_format = "fuse_json"`.
- The first time the search field is opened, `js/site.js` fetches that index
  and `js/fuse.min.mjs` (Fuse.js 7.5.0, Apache-2.0, vendored; licence in
  `js/fuse.LICENSE.txt`) and searches in the browser.
- Fuse matches character by character, so Chinese works without a tokenizer.
  Zola's default elasticlunr index does not: it tokenizes on whitespace and
  ends up with no Chinese tokens at all.
- Results appear in a flat panel under the masthead: title plus an excerpt
  around the match, with the matched text marked. Arrow keys move, Enter
  opens, Escape or a click outside closes. The index is fetched lazily, so
  pages that are never searched from pay nothing.
- Ranking: the title counts double, matches are looked for anywhere in a post,
  and loose matches are dropped. A query of several words shows the posts that
  contain every word first, and falls back to the posts that contain any of
  them. Up to eight results are shown.
- Zola's Fuse index carries no dates; if you want them in the results, add
  them to the excerpt or switch to your own index template.
