# WorkCharter

Self-hosted project management that aims to combine the structure of Jira with the
ease of ClickUp. Free and open source.

**Status:** beta ([changelog](CHANGELOG.md)). You can install it, manage accounts, and organise work
into spaces, projects and items, with list and board views, sprints and reports, comments,
attachments, notifications, search (Ctrl+K) and CSV import and export.

## Run it

You need Docker with the Compose plugin.

```sh
git clone https://github.com/fazalhassan23/workcharter.git
cd workcharter
cp .env.example deploy/.env    # then set POSTGRES_PASSWORD, see the note in the file
docker compose -f deploy/compose.yaml up -d
```

Open `http://<server-ip>:8080`. The first visit asks for a setup code, which proves
that you run the server. It is printed in the log, and changes on every restart until
setup is done:

```sh
docker compose -f deploy/compose.yaml logs app | grep "Setup code"
```

The account you create there is an admin. Add everyone else under **People**. There is
no public sign-up.

## Organise work

A **space** holds the projects of a department, team or product. A **project** has a short
key, starts from a Simple, Kanban or Scrum template, and holds **items**: epics, stories,
tasks and bugs. Epics group the others, and those can have one level of sub-items. Admins
can add more types under **Item types**.
Deleted items can be restored for 30 days.

A project shows as a list or a board, with filters, sorting and grouping that can be saved
as views. Changes by other people appear without reloading.

- The home page shows your open work across projects, the soonest due first.
- The sidebar lists every space and project.
- Descriptions and comments take Markdown for bold, lists, links and code.
- Choosing an item opens it in a panel over the page; its address can be shared.
- In the list, rename, assign, date, prioritise and move an item from its row, or tick
  several to change them together.
- Drag rows to reorder them and cards between columns, or use the controls that appear on
  each for the same with a keyboard.
- **+ Add item** at the foot of a column or status group adds a task right there.
- The app follows the device's light or dark setting, or choose one under **Theme**.
- **Ctrl+K** (⌘K) finds items and runs commands, such as opening a project's board or
  switching theme.

Plan work under **Backlog and sprints**: order the backlog, fill a sprint, start it, and
close it when the time is up. **Reports** shows the burndown of a sprint and the velocity
of the last six.

In project settings, a lead can rename, add and reorder statuses, restrict which moves are
allowed, require details before a move, and add custom fields. Settings also export the
project as CSV, and import items from a CSV file after showing which rows would fail.

| Account | Can                                                                     |
| ------- | ----------------------------------------------------------------------- |
| Admin   | See and change everything                                               |
| Member  | Create spaces and projects, and work in any project that is not private |
| Guest   | Only look at the projects they were added to                            |

Whoever creates a project leads it. Leads and admins change its settings and members.
A private project is visible to its members and admins only.

The health check is at `/api/v1/health`.

### Back up, restore and upgrade

```sh
deploy/backup.sh                        # database and files, in one archive
deploy/restore.sh workcharter-….tar.gz  # replaces everything with the archive
deploy/upgrade.sh                       # backs up, then moves to the newest version
```

See [docs/operating.md](docs/operating.md) for what each does and for all settings.

### Your data

Admins can download everything as one JSON file under **People**. Whoever runs the server can
also [export or erase one person's data](docs/operating.md#a-persons-data).

### HTTPS

Live updates use a WebSocket, so a reverse proxy has to pass upgrade requests through.

WorkCharter serves plain HTTP, which is only suitable for a network you trust. Put a
reverse proxy with HTTPS in front of it before exposing it to the internet, and add
`WORKCHARTER_TRUST_PROXY=true` to `deploy/.env` so that it sees each visitor's address.
Only do that behind a proxy, because visitors could otherwise fake their address. Admins see
a warning in the app while it is reached over plain HTTP at a public address.

### Locked out

If no admin can sign in, reset an admin's password on the server:

```sh
docker compose -f deploy/compose.yaml exec app \
  node dist/cli/reset-admin-password.js you@example.com
```

## Develop

See [docs/development.md](docs/development.md) and [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

Copyright (C) 2027 Fazal Mahmud Hassan.

Licensed under the [GNU Affero General Public License v3.0](LICENSE).
