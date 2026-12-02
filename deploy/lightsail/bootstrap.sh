#!/usr/bin/env bash
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y --no-install-recommends \
    openjdk-21-jre-headless postgresql nginx python3-venv ca-certificates
if ! swapon --show=NAME --noheadings | grep -q '^/swapfile$'; then
    if [[ ! -e /swapfile ]]; then
        fallocate -l 1G /swapfile
        chmod 0600 /swapfile
        mkswap /swapfile
    fi
    swapon /swapfile
fi
if ! grep -q '^/swapfile ' /etc/fstab; then
    echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

if ! id inventory >/dev/null 2>&1; then
    useradd --system --home-dir /opt/store-inventory --shell /usr/sbin/nologin inventory
fi
install -d -m 0755 /opt/store-inventory /var/www/store-inventory /var/www/acme
if [[ ! -f /etc/store-inventory.env ]]; then
    umask 077
    db_password=$(openssl rand -hex 32)
    if ! runuser -u postgres -- psql -tAc "SELECT 1 FROM pg_roles WHERE rolname = 'inventory'" | grep -qx 1; then
        runuser -u postgres -- createuser inventory
    fi
    runuser -u postgres -- psql -v ON_ERROR_STOP=1 <<SQL
ALTER ROLE inventory PASSWORD '$db_password';
SQL
    if ! runuser -u postgres -- psql -tAc "SELECT 1 FROM pg_database WHERE datname = 'inventory'" | grep -qx 1; then
        runuser -u postgres -- createdb -O inventory inventory
    fi
    printf 'DB_URL=jdbc:postgresql://127.0.0.1:5432/inventory\nDB_USERNAME=inventory\nDB_PASSWORD=%s\n' "$db_password" > /etc/store-inventory.env
fi

python3 -m venv /opt/store-inventory/certbot
/opt/store-inventory/certbot/bin/pip install 'certbot>=5.4,<6'
