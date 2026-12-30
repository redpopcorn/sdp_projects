# KIET Mentor

Ask about backlogs, exam attendance, course listings, faculty roles and campus services. Each result links to the relevant PDF page, faculty directory or public Moodle listing. This is an independent student project.

## Quick start

Use Python 3.11+ and Node 22+. From the repository root, run the following in a Python virtual environment.

```sh
python -m pip install -r mentor/requirements.txt
python mentor/build.py
node --test mentor/test.js
node mentor/server.js
```

Open [the mentor](http://127.0.0.1:8765). The first build takes several minutes and requires access to both public Moodle hosts. Generated files stay local. For offline use, open `frontend/public/mentor.html` directly. To rebuild from a previous crawl, run `python mentor/build.py --offline`. The original Next frontend also serves this generated file after a build with `npm ci` and `npm run dev:frontend`.

For Gemini, copy `mentor/.env.example` to `mentor/.env` and put your own Google AI Studio key after `GEMINI_API_KEY=`. Set `GEMINI_MODEL` to a generateContent model available to your account. Restart the Node server and select **Summarize with Gemini**. The server uses the Gemini key first and supports OpenAI when only `OPENAI_API_KEY` is configured. Only the loopback server at http://127.0.0.1:8765 offers generation. The key remains server-side. AI mode sends the question, up to four recent AI-mode turns and retrieved public passages to that provider. The dedicated PDA answer stays local. Other personal questions are not automatically redacted. API billing may apply. Keep credentials and student identifiers out of questions. The offline page works without an account or a key.

## What to ask

- “Who is dean of academics?” See the official Director and Associate Dean designations.
- “Who is the registrar?” or “Who is dean of student welfare?”
- “What is the back criterion?” Compare the two ordinances or select your regulation.
- “Who heads CSE?” Check the year and programme for each role.
- “Who teaches DBMS?” Match course titles and inspect the term, section and folder.
- “Library hours” or “How is SGPA calculated?”

## Sources and coverage

The sitemap crawler in `mentor/website.py` visits public KIET pages in academic, admission, placement, programme, campus, student support and related sections. It skips off-site redirects and respects robots rules. The [academic team](https://www.kiet.edu/academics/team/) and [leadership directory](https://www.kiet.edu/about/executive-leadership/leadership/) provide structured role records. Only visible HTML text and the selected PDFs are parsed. Dynamic widgets and documents behind links may be absent. Run `python mentor/build.py --site-only` to refresh public HTML using an existing Moodle and document cache.

The initial build contained 588 course listings, 788 categories, 603 faculty listings and 12 PDFs. Directory entries may repeat across programmes. Counts change on refresh.

- [KIET LMS](http://lms.kiet.edu/moodle/) and [IT Moodle](http://moodle.kiet.edu/moodle/) publish anonymous catalogues over HTTP. Treat them as unverified discovery sources. Never enter credentials over HTTP. The crawler follows public category links only, respects robots rules and pauses between requests. It stops at 250 pages per host by default. Some categories, pagination, login-only material and private records are outside this snapshot.
- [Faculty](https://www.kiet.edu/academics/faculty/), [regulations](https://www.kiet.edu/academics/ordinance/), [calendars](https://www.kiet.edu/academics/academic-calendar/), [student manual](https://www.kiet.edu/student-welfare/student-handbook/) and [course booklets](https://www.kiet.edu/academics/curriculum-structure/) are pinned in `mentor/sources.json`. The first build skipped broken links for MSc and pharmaceutical quality assurance directories, MCA years I and II, and ME year II. Only KIET-hosted directories are included.
- The 2025 manual can be outdated. PDF tables, scanned pages and unusual fonts can lose layout or characters. Check the original and [new notices](https://www.kiet.edu/academics/circulars-notices/) for dates and decisions. The two quick-rule sets do not establish eligibility for affiliated or pharmacy cohorts.

## How it works

The generated `mentor/index.json` contains source records and their embeddings. The offline HTML embeds the same index. Both are local build products excluded from Git. To inspect the vectors, decode `vectors.documents` from base64 as signed int8, reshape to one row per source with `vectors.dim` columns and divide by 127. Source row i corresponds to vector i.

`vectors.py` learns 192-dimensional latent semantic analysis (LSA) embeddings from binary TF-IDF using truncated SVD. The vocabulary, quantized projection and float32 scales travel with the index. `vector.js` projects each query locally and computes cosine similarity. Search combines this with keyword overlap, source relevance and regulation filters. Reviewed policy answers and exact leadership lookups take priority. This corpus-trained approach needs no external embedding API. Rare terms may be absent from the vector vocabulary, so literal name and code matches still matter. Rebuild the entire index when the corpus changes.

`mentor/moodle.py` collects public metadata. `mentor/build.py` extracts faculty rows and overlapping page-level passages, then builds a local index and a standalone HTML page. The site renders source text as plain text. The browser and server share `mentor/search.js`, which normalizes common abbreviations, scores rare terms and filters by intent and regulation. The local mode returns reviewed rule explanations or extractive answers. The optional generation step retrieves up to eight passages server-side and asks for numbered citations. Invalid citation numbers and provider errors fall back to local results. Citation checks cannot guarantee factual accuracy.

To update, check the linked KIET pages for replacement documents, edit the source manifest, run the build and inspect warnings. Failed fetches may retain a previous cached copy. A changed ordinance or manual disables affected quick answers until someone checks the page references and updates `mentor/reviewed.json` with the reviewed PDF's SHA-256. Restart the server after rebuilding. Do not expose the local demo server publicly without authentication, abuse controls and a review of content redistribution rights.

The original [SDP advisor](docs/ORIGINAL_ADVISOR.md) remains available for development. Its sample course policies, fake model and student database are isolated from KIET search.

## Private Moodle import

The public crawler follows [the IT category](http://moodle.kiet.edu/moodle/course/index.php?categoryid=2) and its pagination anonymously. Never enter credentials over HTTP. Get a verified HTTPS endpoint from KIET before using the authenticated workflow.

1. Install FFmpeg and `python -m pip install moodle-dl`. In an empty directory outside this repository run `moodle-dl --init` (add `--sso` if required) and select only your courses. Keep tokens and configuration private.
2. Run `moodle-dl` there. From this repository run `python mentor/private.py "PATH_TO_DOWNLOADS"`. You can use your existing files organized into subject folders instead.
3. Open `private-mentor.html` inside that directory. It contains the text and embeddings, so keep it private. PDFs with text, PPTX, DOCX, Markdown and TXT files in subdirectories are supported. Scans require OCR. The importer excludes root-level files and does not send any data to a model.
4. For repeat imports, use `python mentor/sync.py "PATH_TO_DOWNLOADS" "PATH_TO_MOODLE_DL_EXECUTABLE"`. The script is suitable for Task Scheduler or cron after setup. It runs the incremental download then rebuilds the private index. There is no default schedule.

The public student conduct answer uses a manually reviewed summary of Appendix A, item 29 in the [2026–27 policy](https://www.kiet.edu/assets/docs/governance/Student%20Discipline%20Policy.pdf#page=5). Review this entry in build.py and search.js when KIET changes that policy.

## PostgreSQL chat storage

Run `npm ci --prefix mentor` first. On Windows with PostgreSQL 18 installed, run `node mentor/local-postgres.js` once, then `node mentor/server.js`. Set `KIET_PG_BIN` to the PostgreSQL bin directory if installed elsewhere. The helper creates a separate loopback cluster on port 55438 in ignored `pgdata/`, an app role and the `mentor_chats` database. The server starts the cluster if needed. Protect the database directory, administrator password file and `mentor/.env`. To use your own PostgreSQL database instead, set `KIET_DATABASE_URL` in that file and leave `KIET_LOCAL_PG` unset. The app needs schema creation permissions. Without a database configuration, browser storage remains available.

Run `node --test mentor/history.test.js` against the running PostgreSQL-enabled server to check persistence, isolation and deletion with disposable sessions.

The history API imports previously saved localhost conversations once on first access. It uses an HTTP-only browser cookie to separate histories. Clearing that cookie loses access to the data without deleting it. Delete chats using the sidebar before clearing cookies. The app uses no student accounts. Keep it on localhost. Anyone with access to this profile or database may read its saved conversations. The history endpoint never receives temporary turns. The AI endpoint handles temporary requests without saving them.

## Exam dates

For an eligible recent FF, the mentor combines [KIET's vacation-exam timing rule](https://www.kiet.edu/academics/examinations/) and the [autonomous calendar](https://www.kiet.edu/academics/academic-calendar/). It shows a conditional window for the 2026–27 odd semester, not an individual paper appointment. Refresh the indexed documents and review the semester mapping when a new calendar is published.

## Conversations

Gemini is selected automatically when configured. Switch to Local search to keep questions on this device. The local Node server saves normal chat questions, answers and sources in PostgreSQL when configured. The offline file uses browser storage. Anyone using the same browser profile can see saved chats. Use Temporary chat to avoid saving a thread. Temporary chat alone does not turn off Gemini. Private course libraries are always temporary and offline. Use the sidebar to reopen, search or delete conversations. Enter sends and Shift+Enter inserts a line break.

After editing the interface or retrieval code, run `node mentor/render.js` with an existing index to regenerate the page. Restart the Node server if server or retrieval code changed.

## Personal guidance

Use **Talk it through** to open a temporary thread, or ask directly in a normal chat. Temporary chats are excluded from browser history. Gemini still receives the question and recent AI context unless you choose Local search. Ordinary chats are saved and accessible from this browser profile. Avoid including identifying details.

Guidance can use general advice without academic citations. The mentor displays selected [counselling](https://www.kiet.edu/student-welfare/counselling-support/), [anti-ragging](https://www.kiet.edu/student-welfare/anti-ragging/) and [student grievance](https://www.kiet.edu/academics/student-grievance-redressal/) links separately. Recognized immediate danger and self-harm signals use an immediate local response. Keyword matching can miss or misinterpret risk. This is not a monitored service, and it cannot contact anyone on a student's behalf. For immediate danger in India call 112.

Review guidance against [WHO suicide prevention guidance](https://www.who.int/news-room/questions-and-answers/item/suicide) and [StopBullying.gov on preserving evidence](https://www.stopbullying.gov/cyberbullying/how-to-report) when updating these responses.
