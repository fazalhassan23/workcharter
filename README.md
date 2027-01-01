# WorkCharter

Self-hosted project management that aims to combine the structure of Jira with the
ease of ClickUp. Free and open source.

**Status:** early development. You can install it, set it up and manage accounts. There
are no projects or tasks yet.

## Run it

You need Docker with the Compose plugin.

```sh
git clone https://github.com/fazalhassan23/workcharter.git
cd workcharter
cp .env.example deploy/.env    # then set POSTGRES_PASSWORD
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

The health check is at `/api/v1/health`.

### HTTPS

WorkCharter serves plain HTTP, which is only suitable for a network you trust. Put a
reverse proxy with HTTPS in front of it before exposing it to the internet, and add
`WORKCHARTER_TRUST_PROXY=true` to `deploy/.env` so that it sees each visitor's address.
Only do that behind a proxy, because visitors could otherwise fake their address.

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
