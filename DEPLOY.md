# Deploying jamipartners.com with Portainer

The setup:

- **Portainer** reads the stack file from GitHub (`docker-compose.yml` in the repo root).
- **Docker Hub** holds the images (`farazshaikh879/jp-api`, `farazshaikh879/jp-web`), pushed from a PC.
  Nothing is built on the server.
- **Caddy** is the only container reachable from the internet (ports 80/443). It serves plain HTTP on
  the server's IP until a domain is set, then gets and renews HTTPS by itself.
- **MongoDB** stays on Atlas.

```
browser → Caddy (80/443) → jp-web (Next.js) → jp-api (Express) → MongoDB Atlas
```

The images contain no address, passwords or secrets. Everything is set as environment variables on
the stack, so the same images run on the IP now and on jamipartners.com later.

---

## 1. Before the first deploy

**MongoDB Atlas**

- Network Access: add the droplet's public IP address.
- Database Access: give the database user a new, strong password (the old one was shared during
  development). Special characters in the password must be URL-encoded in `DATABASE_URL`
  (`@` becomes `%40`).

**Secrets:** generate two random values, one for `JWT_ACCESS_SECRET` and one for
`REVALIDATE_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

**Ports 80 and 443** must be free on the droplet (your other stacks use 3000, 3001, 4000 and 5000).
If something else already uses them, set `HTTP_PORT` / `HTTPS_PORT` to other ports. HTTPS for a
domain then needs that other proxy instead (see section 5).

## 2. Create the stack (Repository)

1. GitHub > Settings > Developer settings > Personal access tokens. Create a token that can read the
   repository:
   - fine-grained: only `JP_website`, Contents read-only;
   - or classic: scope `repo`.
2. Portainer > your environment > **Stacks** > **Add stack**:
   - Name: `jamipartners`
   - Build method: **Repository**
   - Repository URL: `https://github.com/farazahmed879/JP_website`
   - Repository reference: `refs/heads/main`
   - Compose path: `docker-compose.yml` (the default)
   - Authentication: on. Username `farazahmed879`, password = the token.
3. **Environment variables** > **Advanced mode**, paste and fill in:

   ```
   NEXT_PUBLIC_SITE_URL=http://167.172.77.96
   SITE_ADDRESS=:80
   SEARCH_INDEXING=off
   DATABASE_URL=mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/JP_SITE?retryWrites=true&w=majority
   JWT_ACCESS_SECRET=<random value 1>
   REVALIDATE_SECRET=<random value 2>
   ```

4. **Deploy the stack**. `jp-api` turns healthy first, then `jp-web`, then `caddy` starts.
5. Open **http://167.172.77.96**. The admin panel is at http://167.172.77.96/admin.

`NEXT_PUBLIC_SITE_URL` must be exactly the address in the browser, with no trailing slash. The API
refuses saves and form posts from any other address.

**On the IP, sign-in runs over plain http:** passwords travel unencrypted. Use it only for
testing, and change the admin password again once HTTPS is on.

## 3. Switch to the domain (HTTPS)

1. At the DNS provider, point the `A` record for `jamipartners.com` to the droplet's IP. This
   replaces the WordPress site. Lower the TTL a day before so the switch is quick.
2. Stack > **Editor** > environment variables:

   ```
   NEXT_PUBLIC_SITE_URL=https://jamipartners.com
   SITE_ADDRESS=jamipartners.com
   ```

   Remove `SEARCH_INDEXING=off` so Google may index the site.

3. **Update the stack**. Within a minute Caddy has a Let's Encrypt certificate, and http:// redirects
   to https://.
4. Sign in at https://jamipartners.com/admin and change the admin password under **My account**.

`www.jamipartners.com`: the Caddy command serves one address. Redirect www to the bare domain at
the DNS provider if it offers that, or ask for a Caddy rule.

For a test subdomain first (for example `new.jamipartners.com`), use it in both variables and keep
`SEARCH_INDEXING=off`.

## 4. Updates

**New code:**

1. On your PC (Docker Desktop running, `docker login` as `farazshaikh879` once), in the project
   folder:

   ```powershell
   .\deploy\build-images.ps1 -Tag v1.0.2
   ```

   This builds both images and pushes them as `v1.0.2` and `latest`. If Windows refuses to run the
   script, use `powershell -ExecutionPolicy Bypass -File .\deploy\build-images.ps1 -Tag v1.0.2`.

2. Portainer > Stacks > `jamipartners` > **Pull and redeploy**. The stack runs `latest` and pulls
   it on every redeploy.

**Rollback / pin a version:** set `IMAGE_TAG=v1.0.1` (any pushed tag) on the stack and update it.
Remove `IMAGE_TAG` to go back to `latest`.

**Stack file changes** (this file in GitHub): push to `main`, then Pull and redeploy in Portainer.
Portainer can also do this automatically: GitOps updates (polling or webhook) on the stack.

**Content edits** in `/admin` never need a deploy: publishing refreshes the affected pages within
seconds.

## 5. If ports 80/443 are already taken

If another proxy (host Nginx, Nginx Proxy Manager) already owns 80/443:

1. Set `HTTP_PORT=3002` and `HTTPS_PORT=3443` and keep `SITE_ADDRESS=:80`.
2. Let that proxy send the domain to `http://127.0.0.1:3002`, with a Let's Encrypt certificate there.
3. Allow request bodies of at least 12 MB (admin image uploads go up to 10 MB). For Nginx:
   `client_max_body_size 12m;`.
4. The proxy must send `X-Forwarded-For`. For Nginx:
   `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`.

## 6. First sign-in

The database already has the admin account (username `admin`, with the starter password set at
seeding), so there is nothing to seed. A red bar asks for a new password until it is changed under
**My account** (12+ characters). Add the other people under **Users**; each one chooses their own
password at first sign-in.

On an empty database, create the first admin from Portainer > container `jamipartners-jp-api-1` >
**Console** (`/bin/sh`):

```sh
SEED_ADMIN_EMAIL=admin SEED_ADMIN_PASSWORD='temporary-password' node dist/seed.js
```

## 7. Backups

- **Uploads** (admin images and CVs): Docker volume `jamipartners_storage`. Copy it, for example
  every night with cron on the droplet:

  ```bash
  docker run --rm -v jamipartners_storage:/data -v /root/backups:/backup alpine \
    tar czf /backup/storage-$(date +%F).tgz -C /data .
  ```

- **Database:** on a paid Atlas cluster, turn on Cloud Backup. On the free tier, run `mongodump`
  regularly. The admin also keeps every published page version: Pages > History > Restore.
- **Certificates** are in `jamipartners_caddy_data`. Caddy simply gets new ones if it is lost.

## 8. Troubleshooting

| Symptom                                                       | Cause / fix                                                                                                               |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Stack deploy: "required variable … is missing"                | An environment variable from step 2 is empty.                                                                             |
| Stack deploy: authentication failed / repository not found    | Wrong GitHub token, or it can't read this repository.                                                                     |
| Stack deploy: "port is already allocated" (80 or 443)         | Another container uses the port: see section 5.                                                                           |
| `jp-api` stays **unhealthy**, nothing else starts             | Atlas refuses the connection: droplet IP not allowed, or wrong `DATABASE_URL` / password encoding. See the `jp-api` logs. |
| `jp-api` exits with "Invalid environment variables"           | A variable is missing or too short (the secrets need 32+ characters). The log names it.                                   |
| Page doesn't load at all                                      | `caddy` not running, or a DigitalOcean Cloud Firewall blocks port 80/443.                                                 |
| Saving in `/admin` or sending a form gives **403**            | `NEXT_PUBLIC_SITE_URL` doesn't match the address in the browser (http/https, www, port, trailing slash).                  |
| Sign-in seems to work but you are sent back to the login page | Same cause as above.                                                                                                      |
| No HTTPS certificate                                          | DNS doesn't point to the droplet yet, or port 80/443 isn't reachable from the internet. See the `caddy` logs.             |
| A published change doesn't show                               | Check the `jp-api` logs for "site revalidation failed".                                                                   |

Logs: Portainer > Containers > container > **Logs**.
