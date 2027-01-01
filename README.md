# WorkCharter

Self-hosted project management that aims to combine the structure of Jira with the
ease of ClickUp. Free and open source.

**Status:** early development. The repository holds the project skeleton only, there
are no project management features yet.

## Run it

You need Docker with the Compose plugin.

```sh
git clone https://github.com/fazalhassan23/workcharter.git
cd workcharter
cp .env.example deploy/.env    # then set POSTGRES_PASSWORD
docker compose -f deploy/compose.yaml up -d
```

Open `http://<server-ip>:8080`. The health check is at `/api/v1/health`.

This serves plain HTTP. Put a reverse proxy with HTTPS in front of it before exposing
it to the internet.

## Develop

See [docs/development.md](docs/development.md) and [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

Copyright (C) 2027 Fazal Mahmud Hassan.

Licensed under the [GNU Affero General Public License v3.0](LICENSE).
