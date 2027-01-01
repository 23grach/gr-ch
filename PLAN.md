# Pavel's personal site — plan

## Goal
- Domain: gr-ch.com (already owned).
- One site to replace Goodreads, Are.na, and Ohmywishes. Partly for Pavel himself, partly to tell others about himself.

## Principles
- Next.js on Vercel. Budget: stay within free limits; alert when any limit reaches 50%.
- Image quality is a priority: keep the original untouched; on upload, generate each size once at high quality (visually lossless, sharp on retina screens at 2x and 3x, never upscaled; lossless where compression would show, e.g. screenshots and UI). GIFs and videos are not recompressed beyond what's needed to play smoothly. Generate pages statically and regenerate them only when content is edited. A normal visit costs almost nothing.
- Speed: no lag, no layout shifts. Set budgets for JavaScript size and first paint.
- One design system: tokens for colors, spacing, fonts, and animations. Nothing hardcoded. Light and dark themes. Geist for text, Geist Mono for code. The rules are in `DESIGN.md`.
- All text, links, and photos come from data and are editable. No content in the code.
- Minimalism with cute little details.
- Default layout for content pages: the left column holds text or controls (for example, intro text, filters, sorting, and navigation); the right side holds the content grid.
  - This layout is optional; individual pages can use a different one. Exact visual parameters will be decided later.
  - Desktop: a narrow left column and a much wider right area, separated by generous empty space on a plain background. The left column has small text and plain text links, with no separate top navigation bar. Its upper part holds the name and navigation; its main content sits near the bottom of the screen. The left column stays visible while the right side scrolls with the page.
  - Content grid: items of different widths flow from left to right and then downward. Large items span several columns and sit beside smaller ones, aligned along the bottom of their row, followed by small, quiet captions. Keep items directly on the background without heavy card borders. Gaps between neighboring items are modest; the whole page still feels open.
  - Mobile: stack the two areas, with the introductory text and controls first and the content below. The content no longer sits beside a fixed column. Show most items across the full width and smaller items in pairs, keeping their order.
  - Home: avatar, name, navigation, intro text, and links on the left; one grid of works and articles on the right.
  - Books: navigation, search, filters, and the grid/list switch on the left; book grid or list on the right.
  - References: navigation and filters by tag and media type on the left; references grid on the right.
  - Wishes: navigation, tag filters, and sorting controls on the left; wishes on the right.
  - Articles page: navigation and tag filters on the left; list of articles on the right.
  - Desk: a separate standalone 3D scene; does not use this layout.
  - Article view: navigation, article title, and table of contents on the left; the article text in a comfortable reading column on the right.
- Languages: English first. Russian later, translated by Pavel; set up the structure for both languages from the start.
- Edit directly on the site: when Pavel is logged in, any text, photo, link, or grid can be edited in place. No separate admin panel.
- Analytics: Vercel Web Analytics, cookieless, within the free limit.
- UI built with [ui-sdk.dev](https://ui-sdk.dev/): ready-made behaviors for dragging, resizing, selection, and more. Build the grid editor from `createReorder` and `createResize`.
- AI-native code: clean, self-explanatory, with no comments. Build with `stack`: `/initialize`, then `/build`.
- Tracer bullets: start with a thin end-to-end path, then build on it. Pavel checks every step in the early stages.

## Architecture
- One API for all data. The site, the inline editing interface, MCP for agents, and the iOS Shortcut are different clients of this API.
- Storage: a database plus file storage. Choose both in the first step based on free limits.
- Only Pavel can log in to edit. Passkey is the primary login method. A fallback method is available if he cannot use a passkey: an email magic link to his email or GitHub OAuth restricted to his GitHub account.
- Shareable links: every page and every item (book, reference, wish, work, article) has its own permanent page and URL. The slug is generated automatically from the title, and Pavel can edit it inline; old slugs redirect to the new URL. Each page and item has an OG preview.
- Shared tags: one mechanism for Book categories and tags for References, Wishes, and Articles. Pavel creates, renames, and deletes tags and assigns them to items; visitors can filter by tag. Deleting a tag removes it from items without deleting the items.
- Hierarchical visibility: page, section, record. Hiding a level hides everything inside it. For example, Pavel can hide one book, the "Abandoned" section, or the entire Books page. Edit mode shows everything and marks hidden content.

## Sections

### Home
- Name, avatar, text, and social media links. Pavel edits everything on Home in place: avatar, name, links (both URL and link text), and all body text.
- Works gallery: image, text, and link, in a grid of different sizes that Pavel arranges himself.
- Left column: intro text, avatar, name, and links. Right side: one shared grid containing works and articles.

### Books
- List with filters by status (read, want to read, reading, abandoned), genre, author, and category. Search.
- Rating, year and month read, description, review, and link to the book.
- ISBN autofill through Open Library: cover, author, and year.
- Categories use the shared tag system: Pavel creates, renames, and deletes categories and assigns them to books.
- Views: a custom grid and a list.

### References
- Gallery using the same grid.
- Add by link (X, Pinterest, and others: image, video, GIF; save the author and link) or by uploading a file.
- iOS Shortcut: share a link, and the reference appears on the site.
- References by other people are shown publicly, with the author and a link to the source.
- Media types: images, video, and GIF.
- Pavel creates, renames, and deletes his own tags and assigns them to references, as with Book categories.
- Filter by tag and by media type.
- Everything is editable.

### Wishes
- Title, importance, link, and price.
- Tags use the same shared tag system; Pavel assigns tags to wishes, and visitors can filter wishes by tag.
- Sort by price and by importance.

### Articles
- Articles page at `/articles` lists all published articles, newest first, with tags and filtering by tag. Article cards also remain in the shared Home grid. Articles open from either place. Each article has its own permanent link, OG preview, and Markdown version.
- Notion-style block editor: insert blocks with a "+" button or the slash menu, with keyboard-friendly editing. Base blocks: paragraph with inline formatting, H1–H4, bulleted and numbered lists, image, quote, and code.
- Images of different sizes, highlighting, and a table of contents.
- Every heading has a copyable link. Opening the link scrolls to that heading and highlights it visually.
- Drafts and scheduled publishing.
- Content is stored so that every article is also available as raw Markdown (for example, `/articles/<slug>.md`) for agents and LLMs.
- Reading style: quiet, restrained sans-serif typography with compact text and comfortable line spacing. Headings are only slightly larger than the body text and stand out through weight and the generous space above them.
- Keep the article in a narrow reading column with plenty of empty space around it. Short paragraphs have clear spacing; section headings are separated further by space or a very faint horizontal line.
- Use dark text for the main content and muted text for dates, captions, and secondary details. Links stay grayscale (no accent color) and are marked by underline.
- Code blocks sit on a very pale, softly rounded background aligned with the text, with subtle syntax colors and a small copy control. Inline code is small and unobtrusive.
- Images and visual examples align with the reading column and often sit on a pale, softly rounded surface, with a small muted caption below. Lists are simple, with indented muted markers. Asides use a thin vertical line rather than a heavy box.
- Keep interactions subtle: small hover changes, copying code, and occasional interactive illustrations within the article. A quiet back control returns to the previous page.
- RSS and OG images.
- Interactive blocks built with agents.
- Drawing on top of content.

### My desk
- A separate standalone 3D scene showing a model of the real desk.
- The lamp and devices turn on. The clock on the iPhone switches. The MacBook opens and always says "incorrect password".
- Tags with a description and, possibly, a price.
- Lazy-loaded so it doesn't slow down the rest of the site.

## Agents
- MCP server on top of the API, with skills to add a book, a reference, or a wish, and to edit a record.
- Everything that can be done manually can also be done through an agent.

## Process
- Pavel builds the site himself in Grok Build. Run `/initialize` to set up the repository and linters, then use `/build` for each PR. `/build` splits the PR into features with one agent per feature, then runs a reviewer and `/verify`, and produces one PR. Pavel reviews each PR.
- **Previews:** every PR that changes the UI has a Vercel preview deploy for Pavel to check, and its "Done when" says which page to open and what to click; PRs without UI are marked "No UI — no preview" and are verified by automated checks.
- The URL paths below are proposed paths for this roadmap.
- When a PR adds a new type of content, it uses the same API core and extends the existing inline editing, shareable links and OG previews, visibility, and two-language structure to that content.

## Work order

### Phase 1. Skeleton and first tracer bullet

#### PR 1.1 — First deployed book from the API core
- **In:** Deploy Next.js on Vercel with one Books page. Choose the database and file storage based on free limits, and connect the database. Create the single API core, add one book through it, and display that book on a statically generated English page. Store content as data, with a structure that supports two languages. After creating Next.js, install the linter for this stack (keeping any linter the generated project already uses) and configure it to enforce Pavel's personal rules from `/initialize`, including banning code comments except linter directives and license headers. Add the linter to the existing project check command and CI. Add the first book locally through the API core; do not expose public writes before login exists.
- **Out:** File uploads, login, inline editing, design system, visibility controls, Russian interface.
- **Depends on:** `/initialize`, with `DESIGN.md` added to the repository root.
- **Done when:** On the Vercel preview, open `/books` and see the book that was added through the API, with its title taken from the database.

#### PR 1.2 — Login and inline editing
- **In:** Login for Pavel only, with passkey as the primary method and a fallback: an email magic link sent only to his email, or GitHub OAuth restricted to his GitHub account. Log out. Edit the existing book's text directly on the page. The API rejects write requests from anyone else. The static page regenerates after an edit.
- **Out:** Adding books from the page, photos, grids, other content types.
- **Depends on:** PR 1.1.
- **Done when:** On the Vercel preview, open `/books`, log in with a passkey, and click the book title to edit it. Log out, reload, and see the new title with no editing controls. Click the fallback login option and log in without a passkey; editing is available again. An automated check confirms that anyone else is denied access through either method.

#### PR 1.3 — Design system, themes, and layout
- **In:** Default site layout for content pages, with text or controls and navigation in the left column and content on the right; allow individual pages to use a different layout. Tokens for colors, spacing, fonts, and animations, used throughout the Books page. Geist for text and Geist Mono for code. Light and dark themes that follow the system, with no switcher. Everything follows `DESIGN.md`. Minimalist style with cute little details. Budgets for JavaScript size and first paint. Usage alerts at 50% of any free limit.
- **Out:** Content pages for the other sections, the grid editor.
- **Depends on:** PR 1.2.
- **Done when:** On the Vercel preview, open `/books` in light and dark system themes; both use the design tokens, text is in Geist, the navigation is visible in the left column, the book content is on the right, and the layout does not shift. Checks confirm the JavaScript and first-paint budgets and the configured usage alerts.

### Phase 2. Books

#### PR 2.1 — Add books and edit all book details
- **In:** Add a book directly on the Books page. All book fields: title, author, status (read, want to read, reading, abandoned), genre, category, rating, year and month read, description, review, and link. Edit every field in place. Implement book categories with a shared tag system: create, rename, delete, and assign categories.
- **Out:** Covers, ISBN lookup, filters, search, grid.
- **Depends on:** PR 1.3.
- **Done when:** On the Vercel preview, open `/books`, log in, and click to add a book. Create a category and assign it to the book. Fill in its details, edit one field and its link, then reload and see the saved book in the list.

#### PR 2.2 — Book covers and ISBN autofill
- **In:** Connect file storage. Upload and replace a book cover in place. Keep the original and generate high-quality sizes once on upload. Enter an ISBN to autofill the cover, author, and year from Open Library; the filled-in values remain editable.
- **Out:** References, other sources of book metadata.
- **Depends on:** PR 2.1.
- **Done when:** On the Vercel preview, open `/books`, log in, click to add a book, and enter an ISBN. The cover, author, and year fill in. Click the cover to replace it with an uploaded image; the saved image is the compressed version, and the layout does not shift while it loads.

#### PR 2.3 — Shareable links and OG previews
- **In:** General mechanism for a permanent page and URL for every page and item. Apply it to existing pages and to each book: open a book's details from the list and edit them in place. Generate a unique slug from the title; Pavel edits it inline, and old slugs redirect to the current URL. Generate an OG preview for every page and book.
- **Out:** Pages for other content types, which reuse this mechanism when those types are added; RSS.
- **Depends on:** PR 2.1.
- **Done when:** On the Vercel preview, open `/books` and click a book to open `/books/<slug>`. Log in and click its slug to edit it. Open the old URL and confirm it redirects to the new one. Check that both `/books` and the book page have OG preview metadata and images.

#### PR 2.4 — Book filters and search
- **In:** Filter books by status, genre, author, and category. Search books. Filters and search are in the left column; matching books appear on the right.
- **Out:** Grid view.
- **Depends on:** PR 2.1.
- **Done when:** On the Vercel preview, open `/books`, select filters for status, genre, author, and category in the left column, and type in the search field there. Only matching books remain on the right, and clearing the controls shows the full list again.

#### PR 2.5 — Hierarchical visibility
- **In:** Hide and show a page, a section, or a single record, applied to Books: one book, the "Abandoned" section, or the entire Books page. Hidden levels hide everything inside them, both on the site and in public API responses, including individual pages, redirects, and OG images. Edit mode shows all content and marks what is hidden.
- **Out:** Article drafts and scheduled publishing.
- **Depends on:** PR 2.4.
- **Done when:** On the Vercel preview, open `/books`, log in, and hide one book, then the "Abandoned" section, then the whole Books page. Each hidden item is marked in edit mode and does not appear to a logged-out visitor. Click to show each one again and it returns.

#### PR 2.6 — Custom book grid and list view
- **In:** A reusable grid editor built with `createReorder` and `createResize` from ui-sdk.dev. Pavel drags and resizes books in edit mode, and the layout is saved. Switch between the grid and the list, with the switching controls in the left column and the content on the right.
- **Out:** References and Works galleries.
- **Depends on:** PR 2.2, PR 2.3, PR 2.5.
- **Done when:** On the Vercel preview, open `/books`, log in, and switch to the grid using the left column. Drag one book to a new position and resize another. Reload, switch to the list, then back to the grid; the saved arrangement remains on the right.

### Phase 3. References and iOS Shortcut

#### PR 3.1 — References gallery with file uploads
- **In:** References page using the same grid as Books: text and controls in the left column, references grid on the right. Upload an image, video, or GIF file to add a reference. Edit all reference content in place. Each reference has its own page at `/refs/<slug>` with an editable slug and an OG preview; if a reference has no title, generate its slug from the filename or source and make it unique. Group references into sections for hierarchical visibility.
- **Out:** Adding by link, tags and filters, iOS Shortcut.
- **Depends on:** PR 2.6.
- **Done when:** On the Vercel preview, open `/refs`, log in, and click to upload a file from the left column. Edit the reference, drag and resize it in the grid on the right, then reload and see the saved result. Click the reference to open its own page, edit its slug, and check its OG preview; the old URL redirects to the new one.

#### PR 3.2 — Add references from links
- **In:** Add an image, video, or GIF from X, Pinterest, and other sites. Save the author and the source link. Show other people's references publicly with the author and source link. Edit everything in place.
- **Out:** iOS Shortcut.
- **Depends on:** PR 3.1.
- **Done when:** On the Vercel preview, open `/refs`, log in, and click to add references by pasting links to an image, a video, and a GIF. Log out and see all three; click a source link to open the original, with the author shown next to it.

#### PR 3.3 — Reference tags and filters
- **In:** Reuse the shared tag system for references. Pavel creates, renames, and deletes tags and assigns them to references added by upload, by link, or later through the iOS Shortcut. Filter references by tag and by media type (image, video, GIF). Filters are in the left column; matching references appear on the right.
- **Out:** Wishes and article tags, which reuse this mechanism in their own phases.
- **Depends on:** PR 2.4, PR 3.2.
- **Done when:** On the Vercel preview, open `/refs`, log in, and create a tag. Click a reference to assign the tag, then select the tag and a media type in the left column; only matching references remain on the right. Rename the tag and see the new name on the reference. Delete the tag and confirm the reference remains without it.

#### PR 3.4 — iOS Shortcut
- **No UI — no preview.**
- **In:** An iOS Shortcut that sends a shared link to the same API core and creates a reference. Only Pavel can use it to write data.
- **Out:** Changes to the References page.
- **Depends on:** PR 3.2.
- **Done when:** An automated test sends a shared link to the API endpoint used by the Shortcut and confirms that a reference is saved with its author and source link; an unauthorized request is rejected.

### Phase 4. Wishes

#### PR 4.1 — Wishes page with tags and sorting
- **In:** Wishes page. Add and edit wishes in place: title, importance, link, and price. Assign tags using the shared tag system and filter wishes by tag. Each wish has its own page at `/wishes/<slug>` with an editable slug and an OG preview. Sort by price and by importance using controls in the left column; wishes appear in the grid on the right.
- **Out:** None.
- **Depends on:** PR 2.6.
- **Done when:** On the Vercel preview, open `/wishes`, log in, and click to add several wishes. Edit one wish and assign a tag. Select that tag in the left column and see only matching wishes; then use the left column to sort by price and by importance; the order of wishes on the right changes accordingly. Click a wish to open its own page, edit its slug, and check its OG preview; the old URL redirects to the new one.

### Phase 5. Home page with works

#### PR 5.1 — Home page profile and analytics
- **In:** Home page with an OG preview, with Pavel's avatar, name, text, and links in the left column and space for the content grid on the right. Pavel edits everything on it in place: avatar, name, links (both URL and link text), and all body text. Connect the site to gr-ch.com. Add Vercel Web Analytics without cookies, within the free limit.
- **Out:** Works gallery.
- **Depends on:** PR 2.2, PR 2.3, PR 2.5.
- **Done when:** On the Vercel preview, open `/`, log in, and click the avatar and name in the left column to edit them, edit all body text, and click a social link to change both its URL and its link text. Reload and see the changes. After release, the same page opens on gr-ch.com, and visits appear in Vercel Web Analytics without setting cookies.

#### PR 5.2 — Works gallery
- **In:** Works gallery in the right-hand grid on the Home page: image, text, and link for each work. Add, edit, reorder, and resize works in place using the same grid editor. Each work has its own page at `/works/<slug>` with an editable slug and an OG preview; generate the initial slug from the work's text or image filename.
- **Out:** Articles.
- **Depends on:** PR 2.6, PR 5.1.
- **Done when:** On the Vercel preview, open `/`, log in, and click to add works to the gallery. Edit one, drag it to another position in the right-hand grid, and resize it. Open the work's own page, edit its slug, and check its OG preview; the old URL redirects to the new one. Log out, return to `/`, and click the work's link to open it; the saved grid remains.

### Phase 6. Articles

#### PR 6.1 — Notion-style block editor and drafts
- **In:** Article cards in the shared Home grid alongside works; Pavel creates articles from the Home page and can reorder and resize their cards. Each card opens the individual article page at `/articles/<slug>`, using the existing editable slugs, redirects, and OG previews. Notion-style block editor on the site: insert blocks with a "+" button or the slash menu, and edit with the keyboard. Blocks: paragraph with inline formatting and highlighting, H1–H4, bulleted and numbered lists, quote, and code. From the start, use an extensible block editor and data model that support interactive blocks and a stored drawing layer over article content, with stable block identifiers so drawings stay attached to the corresponding content. Store content in a form that can be exported to Markdown. Save drafts and publish them; visitors see only published articles. Use the reading style described in the Articles section.
- **Out:** Image blocks, table of contents, raw Markdown output, scheduled publishing, RSS, interactive blocks, drawing.
- **Depends on:** PR 5.2.
- **Done when:** On the Vercel preview, open `/`, log in, and click to create an article. Click "+" to insert blocks, then use the slash menu and keyboard to add formatted and highlighted text, H1–H4 headings, both types of lists, a quote, and code. Save it as a draft and confirm a logged-out visitor cannot see it. Publish it, return to `/`, and see the article card in the right-hand grid; drag or resize the card, then click it to read the article. Edit its slug and confirm the old URL redirects to the new one.

#### PR 6.2 — Articles index
- **In:** Articles page at `/articles` with an OG preview and navigation link. List all published articles, newest first; Pavel also sees drafts in edit mode. Assign tags using the shared tag system and filter articles by tag in the left column; articles appear on the right. Allow creating an article from this page. Keep article cards in the Home grid; both open the same individual article pages.
- **Out:** Search across article text.
- **Depends on:** PR 6.1.
- **Done when:** On the Vercel preview, open `/articles` and see published articles, newest first. Log in, click an article, and assign a tag. Return to `/articles` and select the tag in the left column; only matching articles remain. Open the same article from `/articles` and from `/`; both lead to its permanent page.

#### PR 6.3 — Article images, table of contents, and heading links
- **In:** Insert image blocks into articles and choose different sizes. Generate a table of contents from the article's headings. Give every heading a unique, stable anchor and a control to copy its link. Opening a heading link scrolls to that heading and highlights it visually; table-of-contents entries link to the same anchors.
- **Out:** Raw Markdown output, scheduled publishing, RSS.
- **Depends on:** PR 2.2, PR 6.1.
- **Done when:** On the Vercel preview, open `/`, log in, and click an article card in the right-hand grid to edit it. Click "+" to insert two image blocks of different sizes, publish, and click an entry in the table of contents to jump to that heading. The images load without shifting the layout. Click a heading's link control to copy its URL, open that URL in a new tab, and see the page scroll to the highlighted heading.

#### PR 6.4 — Articles as raw Markdown
- **No UI — no preview.**
- **In:** Serve every published article as raw Markdown at `/articles/<slug>.md` for agents and LLMs, preserving all base blocks, inline formatting, highlighting, and images. Old article slugs redirect to the current Markdown URL. Drafts, unpublished scheduled articles, and hidden articles are not publicly available.
- **Out:** RSS, interactive blocks, drawing.
- **Depends on:** PR 6.3.
- **Done when:** An automated test requests `/articles/<slug>.md` for a published article containing every base block and confirms the Markdown output; an old slug redirects, and requests for draft or hidden articles do not return their content.

#### PR 6.5 — Scheduled publishing
- **In:** Set and change a future publication time in the article editor. Publish the article automatically at that time and regenerate the static pages.
- **Out:** RSS, OG images.
- **Depends on:** PR 6.1.
- **Done when:** On the Vercel preview, open `/`, log in, click a draft in the right-hand grid, and set a publication time. The editor shows the scheduled time, and a logged-out visitor cannot see the article before it. An automated check confirms that the article becomes visible after that time.

#### PR 6.6 — Interactive article blocks
- **In:** Interactive block type in the editor: Pavel inserts it with "+" or the slash menu, and an agent creates or updates its content through the API core using access restricted to Pavel. Save interactive blocks with the article, preview them in the editor, and publish them with it. Include the first working interactive block. Isolate interactive content so it cannot access the site's editing session. Load interactive blocks only when needed. Represent them in the article's raw Markdown with a description and a link to the published block.
- **Out:** Drawing; MCP support, which is added in Phase 7.
- **Depends on:** PR 6.4.
- **Done when:** On the Vercel preview, open `/`, log in, and click an article card in the right-hand grid to edit it. Click "+" to insert an interactive block filled with content created by an agent through the API. Use the block to check that it responds, publish, log out, and reload the article; the interactive block still works. Open `/articles/<slug>.md` and confirm the block is represented there.

#### PR 6.7 — Drawing on top of articles
- **In:** Drawing tools in edit mode for Pavel only: draw on top of article content, undo a stroke, erase, and remove a drawing. Save drawings as data attached to the article's blocks so they remain aligned when content reflows on desktop and mobile. Publish drawings together with the article; visitors see them but cannot edit them. Drawings do not prevent readers from using links or interactive blocks. Mention drawings in raw Markdown with a link to the published article.
- **Out:** Drawing on other content types; drawings by visitors.
- **Depends on:** PR 6.6.
- **Done when:** On the Vercel preview, open `/`, log in, and click an article card in the right-hand grid to edit it. Click the drawing tool, draw over a paragraph and an image, undo one stroke, and publish. Log out and reload; the saved drawing remains aligned on desktop and mobile widths, and no drawing controls are visible.

#### PR 6.8 — RSS feed
- **In:** RSS feed for published articles, linking to their existing article pages. Article OG previews reuse the mechanism from PR 2.3. Exclude drafts, unpublished scheduled articles, and hidden articles.
- **Out:** Posting to social networks.
- **Depends on:** PR 6.3, PR 6.5.
- **Done when:** On the Vercel preview, open `/` and click the RSS feed link; it lists published articles. Click a published article in the right-hand grid to open it and confirm its OG preview uses the existing sharing mechanism.

#### PR 6.9 — Export all data
- **In:** An "Export all data" button visible only to logged-in Pavel in the left column. One click downloads a ZIP archive with all data as JSON, including hidden content and drafts, together with all files. Include content added in later phases as well.
- **Out:** Scheduled backups, saving to a repository, importing data back.
- **Depends on:** PR 6.7, PR 6.8, PR 4.1, PR 3.3.
- **Done when:** On the Vercel preview, open `/`, log in, and click "Export all data" in the left column. Open the downloaded ZIP and confirm it contains JSON for all content and the uploaded files. Log out and confirm the button is gone; an automated check confirms unauthorized export requests are rejected.

### Phase 7. MCP and skills

#### PR 7.1 — MCP server and skills for adding content
- **In:** MCP server on top of the same API core, with access restricted to Pavel. Skills for adding a book, a reference, and a wish, and for editing a record.
- **Out:** Other content types and remaining operations.
- **Depends on:** PR 3.2, PR 4.1.
- **Done when:** Automated tests call the MCP server and run each skill against test data, confirm the records are created and edited, and confirm that unauthorized requests are rejected.

#### PR 7.2 — Full agent access to the rest of the site
- **In:** Extend MCP and skills to everything else Pavel can do manually, including the Home page, tags, slugs, grids, articles and publishing, interactive blocks, drawings, and visibility.
- **Out:** Desk operations follow in Phase 8.
- **Depends on:** PR 3.3, PR 4.1, PR 5.2, PR 6.2, PR 6.7, PR 6.8, PR 7.1.
- **Done when:** Automated tests perform each remaining operation through MCP and confirm the same results, permissions, and page regeneration as editing on the site.

### Phase 8. My desk

#### PR 8.1 — Lazy-loaded 3D desk with tags
- **In:** Show Pavel's 3D model on the My desk page as a separate standalone scene, without the default two-column layout. Use the existing editable page slug and OG preview, and load the model lazily. Add editable tags with descriptions and optional prices. Make the desk content and tags available through MCP.
- **Out:** Object interactions, making the model itself.
- **Depends on:** PR 7.2; Pavel's 3D model made to agreed requirements: format, size, and movable parts.
- **Done when:** On the Vercel preview, open `/desk` and see a standalone 3D scene load after the rest of the page. Click a tag to read its description and price, if any. Log in and edit a tag in place.

#### PR 8.2 — Interactive desk objects
- **In:** Turn the lamp and devices on and off. Switch the iPhone clock. Open the MacBook; it always says "incorrect password".
- **Out:** Additional objects or interactions.
- **Depends on:** PR 8.1.
- **Done when:** On the Vercel preview, open `/desk`, click the lamp and each device to turn them on and off, click the iPhone to switch its clock, and click the MacBook to open it. The MacBook shows "incorrect password".

### Phase 9. Russian version

#### PR 9.1 — Russian interface and collections
- **In:** Russian version of the navigation, Home, Books, References, Wishes, and My desk pages, with a way to switch languages. English remains the default. Pavel enters the translations himself by editing in place. Agent access to the translated content.
- **Out:** Articles and their RSS and OG images. Automatic translation.
- **Depends on:** PR 8.2.
- **Done when:** On the Vercel preview, open `/`, switch to Russian, and open Home, Books, References, Wishes, and My desk. Log in and click a text to add its Russian translation. Switch back to English; the English text is unchanged.

#### PR 9.2 — Russian articles, RSS, and OG images
- **In:** Russian version of articles, including the table of contents, drafts, scheduled publishing, RSS, and OG images. Russian articles are also available as raw Markdown. Agent access to translated articles.
- **Out:** Automatic translation.
- **Depends on:** PR 6.8, PR 9.1.
- **Done when:** On the Vercel preview, open `/`, log in, click an article card in the right-hand grid, and add its Russian translation. Switch to Russian, open the translated article, and click an entry in its table of contents. The Russian RSS feed and OG image show the translated content.
