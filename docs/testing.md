# Testing

`pnpm check` runs the unit tests, `pnpm test:integration` the API against PostgreSQL and
`pnpm test:e2e` the browser tests. This page records the corner cases that have been tried,
what was wrong and what guards them now. Add to it when you find another.

## Interface

| Case                                                                | What happened                                   | Now                                                  | Guarded by                       |
| ------------------------------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------- | -------------------------------- |
| Several items added quickly to one column                           | Only the last was moved to that status          | Each is moved                                        | `e2e/tests/work.spec.ts`         |
| A very long title with no spaces, on a phone                        | The page scrolled sideways                      | The title wraps                                      | `e2e/tests/small-screen.spec.ts` |
| The board on a phone                                                | The page scrolled sideways as well as the board | Only the board scrolls                               | `e2e/tests/small-screen.spec.ts` |
| Escape or Close with an unsaved title, description or comment       | Lost without a word                             | Asks first                                           | `ProjectPage.spec.tsx`           |
| Leaving the panel by search, a link in it or Back with unsaved text | Lost without a word                             | Asks first                                           | `e2e/tests/work.spec.ts`         |
| Adding an item to a long list                                       | Nothing seemed to happen, as it goes to the end | A link to it appears under the box                   | `ProjectPage.spec.tsx`           |
| An added item type called "constructor"                             | Would have broken the page                      | Shown as typed                                       | `labels.spec.ts`                 |
| A comment of thousands of `>` or `-` on one line                    | Crashed or froze the page for everyone          | Shown as typed                                       | `Markdown.spec.tsx`              |
| A long line of code in a description                                | The item page scrolled sideways                 | Only the code block scrolls                          | `e2e/tests/small-screen.spec.ts` |
| Selecting text in a field inside a row that can be dragged          | Would drag the row                              | The row is not draggable while a field has focus     | by hand                          |
| Dismissing the file chooser inside the item panel                   | Would close the panel                           | Ignored                                              | by hand                          |
| Deleting an item opened from the backlog                            | Went to the item list                           | Goes back to the backlog                             | by hand                          |
| The session runs out while the app is open                          | The page stayed, showing errors                 | The sign-in page appears and the old data is dropped | `query-client.spec.ts`           |

## Server

| Case                                                                                                 | What happened                                            | Now                                                   | Guarded by                    |
| ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------- | ----------------------------- |
| The null character (code zero) in any text, address or search                                        | Server error                                             | Refused with "Text cannot contain the null character" | `apps/api/test/input.spec.ts` |
| A date in the year 0000                                                                              | Server error                                             | "Enter a date"                                        | `apps/api/test/input.spec.ts` |
| Very large or malformed item numbers, page cursors and ids                                           | Already refused cleanly                                  |                                                       |                               |
| Titles over 255 characters, blank titles, broken or wrong-shaped JSON                                | Already refused cleanly                                  |                                                       |                               |
| SQL in a search                                                                                      | Already treated as plain text                            |                                                       |                               |
| Many requests at once: creating items, moving them, deleting and restoring one, taking the same name | Numbers stay unique and the losers are told why          |                                                       | `apps/api/test`               |
| Attachment names with paths, quotes, line breaks, emoji or 400 characters                            | Saved or refused safely; a download never carries a path |                                                       | `apps/api/test`               |

## Speed

Measured by hand in January 2027 on a four-core machine, with PostgreSQL on the same one:
100,000 items in 20 projects, a comment on every third, and 50 people at once for a minute,
each doing something about once a second (mostly reading, some edits, comments and moves).

| Request         | 95th percentile before | After        |
| --------------- | ---------------------- | ------------ |
| Search          | 3004 ms                | 58 ms        |
| Everything else | under 350 ms           | under 100 ms |

Search asked for the words in titles, descriptions and comments in one query, which kept
PostgreSQL from using its text indexes. It now asks once for each. A few requests also
failed in the first run, while the database was still cold, after waiting three seconds for
a free connection; none did in later runs. This has not been measured on a small server.

Repeated with the server and PostgreSQL held to two cores, the load of the smallest target
size (50 people), every kind of request stayed under 120 ms at the 95th percentile. The list
and the board of a project with 500 items showed in about half a second on the same machine.
Both are within the targets (reads under 300 ms, writes under 500 ms, a board within 2 s).
With 200 people at the same pace (about 190 requests a second) on four cores, every kind
of request stayed under 100 ms at the 95th percentile. An earlier run had missed the targets
there; it did not happen again in repeated runs.

That load leaves out live updates, which matter more: when a project changes, every browser
showing it asks for it again. Measured with 200 people each keeping a board of 500 items
open, ten to a project, loading the server in the same way:

| Each person acts | Typical request | Slowest 5% begin at   |
| ---------------- | --------------- | --------------------- |
| every 10 seconds | 10 ms           | 0.2 to 1.0 s          |
| every 5 seconds  | 10 to 20 ms     | 0.1 to 0.7 s          |
| every 2 seconds  | 100 ms          | 0.3 to 1.0 s          |
| every second     | 0.7 s           | 0.6 to 1.1 s, no room |

Nothing failed. The targets for the slowest 5% (reads 300 ms, writes 500 ms) are met in
some runs and missed in others, because everyone on a project reloads at the same moment.
Before pages were shared between those who ask together, and before updates were limited,
the same load kept the server busy at every 5 seconds with most requests taking over a
quarter of a second, and projects of 5,000 items took several seconds. Sending only what
changed, instead of reloading the board, is what would remove the rest.
