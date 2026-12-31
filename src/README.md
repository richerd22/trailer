# The Trailer - source

`build.py` turns `content/` (markdown parts, source tables and JSON data) into the static site at the repo root.

    TRAILER_REPORT=src/content TRAILER_OUT=. STRICT=1 python3 src/build.py
    TRAILER_OUT=. python3 src/og.py <source count>

Footnotes are `[^key]` in the parts; keys map to URLs in `content/frag/*-sources.tsv`.
Datasets (`*-trailers.json`, `*-people.json`, `*-numbers.json`) become pages, each also published as JSON.\nThe hub's editing toy lives in `app.js` and `style.css` (`.trl`). The film in it is invented; sound starts only after a click.\n`og.py` needs Pillow.\n