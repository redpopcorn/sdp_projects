# KIET Mentor

Ask about backlogs, exam attendance, course listings, faculty roles and campus services. Each result links to the relevant PDF page, faculty directory or public Moodle listing. This is an independent student project.

## Quick start

Use Python 3.11+ and Node 20+. From the repository root, run the following in a Python virtual environment.

```sh
python -m pip install -r mentor/requirements.txt
python mentor/build.py
node --test mentor/test.js
node mentor/server.js
```

Open [the mentor](http://127.0.0.1:8765). The first build takes several minutes and requires access to both public Moodle hosts. Generated files stay local. For offline use, open `frontend/public/mentor.html` directly. To rebuild from a previous crawl, run `python mentor/build.py --offline`. The original Next frontend also serves this generated file after a build with `npm ci` and `npm run dev:frontend`.

The local Node server enables optional AI summaries if you set `OPENAI_API_KEY` in its environment before starting. The default model is `gpt-4o-mini` and can be overridden with `OPENAI_MODEL`. Tick the OpenAI checkbox to send a question and the selected passages to the provider. API billing may apply. Keep credentials and student identifiers out of questions. The offline page works without an account or a key.

## What to ask

- “What is the back criterion?” Compare the two ordinances or select your regulation.
- “Who heads CSE?” Check the year and programme for each role.
- “Who teaches DBMS?” Match course titles and inspect the term, section and folder.
- “Library hours” or “How is SGPA calculated?”

## Sources and coverage

The initial build contained 588 course listings, 788 categories, 603 faculty listings and 12 PDFs. Directory entries may repeat across programmes. Counts change on refresh.

- [KIET LMS](http://lms.kiet.edu/moodle/) and [IT Moodle](http://moodle.kiet.edu/moodle/) publish anonymous catalogues over HTTP. Treat them as unverified discovery sources. Never enter credentials over HTTP. The crawler follows public category links only, respects robots rules and pauses between requests. It stops at 150 pages per host by default. Some categories, pagination, login-only material and private records are outside this snapshot.
- [Faculty](https://www.kiet.edu/academics/faculty/), [regulations](https://www.kiet.edu/academics/ordinance/), [calendars](https://www.kiet.edu/academics/academic-calendar/), [student manual](https://www.kiet.edu/student-welfare/student-handbook/) and [course booklets](https://www.kiet.edu/academics/curriculum-structure/) are pinned in `mentor/sources.json`. The first build skipped broken links for MSc and pharmaceutical quality assurance directories, MCA years I and II, and ME year II. Only KIET-hosted directories are included.
- The 2025 manual can be outdated. PDF tables, scanned pages and unusual fonts can lose layout or characters. Check the original and [new notices](https://www.kiet.edu/academics/circulars-notices/) for dates and decisions. The two quick-rule sets do not establish eligibility for affiliated or pharmacy cohorts.

## How it works

`mentor/moodle.py` collects public metadata. `mentor/build.py` extracts faculty rows and overlapping page-level passages, then builds a local index and a standalone HTML page. The site renders source text as plain text. The browser and server share `mentor/search.js`, which normalizes common abbreviations, scores rare terms and filters by intent and regulation. The local mode returns reviewed rule explanations or extractive answers. The optional generation step retrieves up to eight passages server-side and asks for numbered citations. Invalid citation numbers and provider errors fall back to local results. Citation checks cannot guarantee factual accuracy.

To update, check the linked KIET pages for replacement documents, edit the source manifest, run the build and inspect warnings. Failed fetches may retain a previous cached copy. A changed ordinance or manual disables affected quick answers until someone checks the page references and updates `mentor/reviewed.json` with the reviewed PDF's SHA-256. Restart the server after rebuilding. Do not expose the local demo server publicly without authentication, abuse controls and a review of content redistribution rights.

The original [SDP advisor](docs/ORIGINAL_ADVISOR.md) remains available for development. Its sample course policies, fake model and student database are isolated from KIET search.
