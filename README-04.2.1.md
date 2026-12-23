# ARKIVE 04.2.1 — Uiverse interaction edition

Open index.html. Development password: arkive (config.js).
Local storage is unchanged. The password gate is not production security.

## Component locations
- Project cards: original animated heart checkbox (local favorite count 0/1).
- Saving: three-layer Uiverse loader.
- Header: animated hamburger checkbox.
- Home: expandable archive overview, using the supplied card artwork and archive counts.
- Password, search, editor: staggered floating input labels.
- Admin editor: dark animated save button, with success state after saving.

Original source markup and CSS are in uiverse-templates.js and uiverse.css.
Credits and MIT notices are at the top of each component's CSS. uiverse-ui.js
connects the components to the archive. Original transitions.js and page symbols remain.
The overview reuses the original card artwork; its labels show archive counts rather
than weather. Colors are monochrome. No Supabase authentication is used.
