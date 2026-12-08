# Resume Builder

A resume editor that runs entirely in the browser: plain HTML, CSS and JavaScript, with no build step and no backend.

- **Structured editor**: personal details, summary, experience, education, projects, achievements & certifications, and skills. Add, edit, reorder and delete any entry, and reorder whole sections (for example, Education first if you're a student).
- **Bold emphasis**: wrap words in `**double asterisks**` in a bullet or the summary to bold them.
- **Undo** for deleted entries, for clearing the résumé, and for loading the example or importing a file.
- **Live A4 preview** at true print size, with three templates (Classic, Modern, Compact) and six accent colours. A warning and page-break guides appear if the content runs past one page; later printed pages get a proper top margin.
- **Download PDF** uses the browser's print engine with an `@page` A4 stylesheet, so the text stays selectable and ATS-readable.
- **Autosave** to `localStorage`, plus JSON export and import to move a résumé between browsers. Data saved by the first version of this app is migrated automatically.
- Everything you type is HTML-escaped before rendering. Works on phones, with Edit/Preview tabs.

## Run

Open `index.html` directly, or serve the folder:

```bash
python -m http.server 8000   # then visit http://localhost:8000
```
