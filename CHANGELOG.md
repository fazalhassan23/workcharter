# Changelog

## Unreleased

- Fixed: a sprint with a very long name no longer makes a phone scroll sideways.

- Fixed: east of London, a new sprint could offer yesterday as its start date in the
  early morning.
- Keyboard and screen reader: a "Skip to content" link, browser tabs named after the page,
  and the focus stays with an item that is renamed or moved.
- Busy projects no longer make every open browser reload over and over, and the server
  reads a board once for everyone who reloads it together.
- The interface text is in one English file, ready to be translated.
- Fixed: people behind one network address no longer share one request limit.
- Fixed: server errors from a null character or a year 0000 date, and a page that stayed
  open after its session had run out.
- The home page lists the open items assigned to you, the soonest due first.
- The API is described in `docs/openapi.json`.
- Tick several items in a list to set their status, priority or assignee together.
- Admins can add item types of their own, which work like tasks.
- Descriptions and comments show Markdown formatting.
- Ctrl+K runs commands as well as finding items.
- Search is faster on large installations.
- The panel asks before search, a link or Back would lose unsaved text.
- Adding an item shows a link to it, as it may be further down than the list shows.
- Admins can download all data as JSON, from the People page.
- Commands to export or erase one person's data.
- Admins are warned when the site is reached over plain HTTP at a public address.
- A sidebar with every space and project, and tabs across the pages of a project.
- Dark mode, following the device or chosen under "Theme" in the sidebar.
- Items open in a panel beside the list or board they were chosen from.
- Rename, assign, date and prioritise items from their rows, drag rows and cards, and add
  items at the foot of a board column or status group.
- Long lists, boards and item histories load a part at a time.

## 0.1.0-beta.1

The first version to try. It is a beta: keep backups, and do not expect every upgrade to
be smooth yet.

- Install with Docker Compose, with admin-created accounts and roles.
- Spaces, projects from templates, items with sub-items and custom fields.
- Custom statuses and rules for moving between them.
- List and board views with saved filters and live updates.
- Backlog, sprints, burndown and velocity.
- Comments, mentions, attachments, notifications and search.
- CSV import and export, and commands to back up, restore and upgrade.
