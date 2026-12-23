# ARKIVE 04.2 — Local development edition

## Run
Open index.html in a modern browser, or serve this folder with `python -m http.server 8000` and open http://localhost:8000. No Supabase account, API keys, SQL setup or internet connection required.

## Access
Development password: **arkive**. Edit `config.js` → `window.ARKIVE_CONFIG.password` to change it. Unlock grants access to the archive and admin studio; Lock ends the current tab session. No email required.

## Storage
Archive entries and favorites are stored in this browser's localStorage; the unlock flag is in sessionStorage. Use Admin studio → Export backup / Import backup to transfer entries between browsers. Favorites are separate and are not included in the archive backup. Browser data clearing can erase local changes. Previous Supabase data is not automatically migrated; export it from 04.1 and import the JSON backup if available. No cloud sync in this edition.

## Design retained from 04.1
Warm paper/charcoal editorial layout, animated favorites, hamburger navigation, expandable archive overview, loader, input focus and dark action buttons, search, project details and admin editing. Reduced-motion support retained. Uiverse-inspired interaction concepts: Priyanshu02020 (popular-puma-87), Nawsome (ugly-skunk-66), Ali-Tahmazi99 (unlucky-termite-68), Praashoo7 (old-dingo-68), liyaxu123 (warm-eel-62), mahiatlinux (pretty-fox-61).

## Security
This client-side password is a convenience gate for local development, not real authentication. Anyone with access to the source or browser storage can bypass it. Do not store sensitive information or deploy this as a secure private archive. Restore server-side authentication and authorization before production.
