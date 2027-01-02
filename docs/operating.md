# Running WorkCharter

Installing is covered in the [README](../README.md). All commands here are run from the
folder you cloned.

## Settings

Set these in `deploy/.env`, then run `docker compose -f deploy/compose.yaml up -d`.

| Setting                           | Default                 | What it does                                   |
| --------------------------------- | ----------------------- | ---------------------------------------------- |
| `POSTGRES_PASSWORD`               | required                | Database password, letters and numbers only    |
| `WORKCHARTER_PORT`                | `8080`                  | Port the site is served on                     |
| `WORKCHARTER_TRUST_PROXY`         | `false`                 | Set to `true` only behind a reverse proxy      |
| `WORKCHARTER_ATTACHMENT_LIMIT_MB` | `25`                    | Largest file that can be attached              |
| `WORKCHARTER_SMTP_URL`            | unset                   | Mail server, to also email notifications       |
| `WORKCHARTER_MAIL_FROM`           | `workcharter@localhost` | Sender of those emails                         |
| `WORKCHARTER_PUBLIC_URL`          | unset                   | Address of the site, for links in those emails |

## Request limits

Each account may make 600 requests a minute to any one kind of address in the API, and one
network address 8000, so that an office behind one address is not held back. Sign-in and
setup allow 10 tries a minute from an address.

## A person's data

To hand someone a copy of what is held about them, as JSON:

```sh
docker compose -f deploy/compose.yaml exec app node dist/cli/export-user.js someone@example.com
```

To erase them when they ask, or after they leave:

```sh
docker compose -f deploy/compose.yaml exec app node dist/cli/erase-user.js someone@example.com --yes
```

This removes their name, email address, password, sessions, memberships, private views and
notifications, and cannot be undone. Their items, comments and files stay under a
placeholder name. It does not search free text, so a name written in a title, description
or comment stays, and older backups still hold everything.

## All the data

Admins can download everything as one JSON file, under People, then "Download all data". It
holds accounts, spaces, projects with their settings, and items with their comments and
history, including deleted items and private saved views, so treat the file with care.
Passwords, sessions, notifications and the contents of attached files are not in it. Use a
backup, not this file, to move or restore an installation.

## Back up

```sh
deploy/backup.sh
```

Writes `workcharter-<date>-<time>.tar.gz` with the whole database and every attached file.
Give a path to write it elsewhere. The site is unavailable for the few moments it takes.
The archive holds everything, password hashes included, so keep it somewhere private, and
keep a copy off this server.

`deploy/.env` is not in the archive. Keep its password with your other secrets.

## Restore

```sh
deploy/restore.sh workcharter-20270101-120000.tar.gz
```

Replaces all current data with the archive, after asking you to confirm. It also works on
a new server: clone, create `deploy/.env`, then restore. A backup from an older version is
brought up to date when the app starts.

## Upgrade

```sh
deploy/upgrade.sh
```

Takes a backup, pulls the newest code, rebuilds and restarts. The database is migrated as
the app starts. If a migration fails the app does not start: check
`docker compose -f deploy/compose.yaml logs app`, then go back to the previous commit with
`git checkout`, restore the backup and start again.
