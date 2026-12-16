# Deploying jamipartners.com with Portainer

The setup:

- **Portainer** reads the stack file from GitHub (`docker-compose.yml` in the repo root).
- **Docker Hub** holds the images (`farazshaikh879/jp-api`, `farazshaikh879/jp-web`), pushed from a PC.
  Nothing is built on the server.
- **Caddy** is the only container reachable from outside, on port **3002** (plain HTTP). The
  droplet's own Nginx owns ports 80/443; HTTPS for a domain is added there later (section 3).
- **MongoDB** stays on Atlas.

```
browser → (Nginx, later) → Caddy :3002 → jp-web (Next.js) → jp-api (Express) → MongoDB Atlas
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

**Port 3002** must be allowed in the DigitalOcean firewall (it is). Use `HTTP_PORT` for another port.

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
   NEXT_PUBLIC_SITE_URL=http://167.172.77.96:3002
   SEARCH_INDEXING=off
   DATABASE_URL=mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/JP_SITE?retryWrites=true&w=majority
   JWT_ACCESS_SECRET=<random value 1>
   REVALIDATE_SECRET=<random value 2>
   ```

4. **Deploy the stack**. `jp-api` turns healthy first, then `jp-web`, then `caddy` starts.
5. Open **http://167.172.77.96:3002**. The admin panel is at http://167.172.77.96:3002/admin.

`NEXT_PUBLIC_SITE_URL` must be exactly the address in the browser, with no trailing slash. The API
refuses saves and form posts from any other address.

**On the IP, sign-in runs over plain http:** passwords travel unencrypted. Use it only for
testing, and change the admin password again once HTTPS is on.

## 3. Switch to the domain (HTTPS, later)

Nginx on the droplet already serves ports 80/443, so it also handles HTTPS for jamipartners.com.

1. At the DNS provider, point the `A` record for `jamipartners.com` (and `www`) to the droplet's
   IP. This replaces the WordPress site. Lower the TTL a day before so the switch is quick.
2. On the droplet, add an Nginx site for the domain, for example
   `/etc/nginx/sites-available/jamipartners.com`:

   ```nginx
   server {
       listen 80;
       server_name jamipartners.com www.jamipartners.com;
       client_max_body_size 12m; # admin image uploads go up to 10 MB

       location / {
           proxy_pass http://127.0.0.1:3002;
           proxy_set_header Host $host;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```

   Run `sudo ln -s /etc/nginx/sites-available/jamipartners.com /etc/nginx/sites-enabled/`,
   `sudo nginx -t && sudo systemctl reload nginx`, then
   `sudo certbot --nginx -d jamipartners.com -d www.jamipartners.com` for HTTPS and the redirect.

3. Stack > **Editor** > set `NEXT_PUBLIC_SITE_URL=https://jamipartners.com`, remove
   `SEARCH_INDEXING=off` and **Update the stack**.
4. Remove the 3002 rule from the DigitalOcean firewall. Nginx reaches the site locally, and the
   site must not be reachable around Nginx: the API trusts the visitor IP Nginx sends.
5. Sign in at https://jamipartners.com/admin and change the admin password under **My account**.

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

## 5. First sign-in

The database already has the admin account (username `admin`, with the starter password set at
seeding), so there is nothing to seed. A red bar asks for a new password until it is changed under
**My account** (12+ characters). Add the other people under **Users**; each one chooses their own
password at first sign-in.

On an empty database, create the first admin from Portainer > container `jamipartners-jp-api-1` >
**Console** (`/bin/sh`):

```sh
SEED_ADMIN_EMAIL=admin SEED_ADMIN_PASSWORD='temporary-password' node dist/seed.js
```

## 6. Backups

- **Uploads** (admin images and CVs): Docker volume `jamipartners_storage`. Copy it, for example
  every night with cron on the droplet:

  ```bash
  docker run --rm -v jamipartners_storage:/data -v /root/backups:/backup alpine \
    tar czf /backup/storage-$(date +%F).tgz -C /data .
  ```

- **Database:** on a paid Atlas cluster, turn on Cloud Backup. On the free tier, run `mongodump`
  regularly. The admin also keeps every published page version: Pages > History > Restore.

## 7. Troubleshooting

| Symptom                                                       | Cause / fix                                                                                                               |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Stack deploy: "required variable … is missing"                | An environment variable from step 2 is empty.                                                                             |
| Stack deploy: authentication failed / repository not found    | Wrong GitHub token, or it can't read this repository.                                                                     |
| Stack deploy: "port is already allocated"                     | Another program uses port 3002: set `HTTP_PORT` to a free port and allow it in the firewall.                              |
| `jp-api` stays **unhealthy**, nothing else starts             | Atlas refuses the connection: droplet IP not allowed, or wrong `DATABASE_URL` / password encoding. See the `jp-api` logs. |
| `jp-api` exits with "Invalid environment variables"           | A variable is missing or too short (the secrets need 32+ characters). The log names it.                                   |
| Page doesn’t load at all                                      | `caddy` not running, or the DigitalOcean firewall blocks the port.                                                        |
| Saving in `/admin` or sending a form gives **403**            | `NEXT_PUBLIC_SITE_URL` doesn't match the address in the browser (http/https, www, port, trailing slash).                  |
| Sign-in seems to work but you are sent back to the login page | Same cause as above.                                                                                                      |
| No HTTPS certificate                                          | Set up in the droplet’s Nginx with certbot (section 3); DNS must point to the droplet first.                              |
| A published change doesn't show                               | Check the `jp-api` logs for "site revalidation failed".                                                                   |

Logs: Portainer > Containers > container > **Logs**.
