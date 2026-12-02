# Lightsail deployment

The demo uses one Debian 13 Lightsail instance in Ohio with an attached static
IPv4 address. Nginx serves the customer catalog at `/` and the employee portal at
`/employee/`. The public API accepts reads, and the employee API requires
the same HTTP Basic credentials as the portal. Spring Boot and PostgreSQL
listen on localhost.

Build the production assets on your computer to keep build load off the server.

```bash
VITE_API_BASE_URL=/api npm --prefix customer-frontend run build
VITE_API_BASE_URL=/employee/api npm --prefix frontend run build -- --base=/employee/
(cd productapi && ./mvnw -DskipTests package)
bash deploy/lightsail/deploy.sh 3.141.57.5
```

The deploy script expects the operator key and SSH host entry in this directory.
It keeps the employee credentials in the local, Git-ignored `.env` file.
To rotate the employee password, update it there and rerun the deploy script.

The `certbot.timer` systemd unit checks the Let's Encrypt IP certificate twice
daily. Check `systemctl status certbot.timer` and
`journalctl -u certbot.service` when investigating renewal.

PostgreSQL runs on the same disk as the app. To keep a copy outside the server,
run the following command from the workspace to make a logical backup on
your computer. Use a new destination filename for each backup.

```bash
umask 077
ssh -i deploy/lightsail/operator.key \
  -o UserKnownHostsFile=deploy/lightsail/known-hosts.key \
  admin@3.141.57.5 'sudo -u postgres pg_dump -Fc inventory' > inventory-backup.dump
```
