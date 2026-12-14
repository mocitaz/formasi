#!/usr/bin/env bash
# Jalankan di VPS saat siap deploy:
#   sudo bash ~/formasi/scripts/nginx-seo-hardening.sh
# Fungsi:
#   1. Redirect 301 www.portalcpns.com -> https://portalcpns.com
#   2. Redirect 301 formasi.web.id & www.formasi.web.id -> https://portalcpns.com
#   3. Pasang Security Headers + Gzip + HSTS pada vhost portalcpns.com
set -euo pipefail

echo "=== 1. Konfigurasi vhost portalcpns.com (301 www -> apex + Security Headers) ==="
sudo tee /etc/nginx/sites-available/portalcpns.com >/dev/null << 'NGINX'
# Redirect www.portalcpns.com -> https://portalcpns.com (301 permanen untuk SEO)
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name www.portalcpns.com;

    ssl_certificate /etc/letsencrypt/live/portalcpns.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/portalcpns.com/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    return 301 https://portalcpns.com$request_uri;
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name portalcpns.com;

    ssl_certificate /etc/letsencrypt/live/portalcpns.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/portalcpns.com/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    # Security Headers (HSTS di Nginx; X-Frame-Options/nosniff/Referrer-Policy/Permissions-Policy sudah dikirim oleh Next.js)
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Tingkatkan batas stream & buffer untuk mencegah ERR_HTTP2_PROTOCOL_ERROR saat burst prefetch ?_rsc Next.js
    http2_max_concurrent_streams 256;
    proxy_buffer_size 128k;
    proxy_buffers 8 128k;
    proxy_busy_buffers_size 256k;
    proxy_read_timeout 120s;

    gzip on;
    gzip_comp_level 5;
    gzip_min_length 256;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml image/svg+xml text/x-component;

    # Browser caching 1 tahun KHUSUS chunk Next.js ber-hash (tanpa 'always' agar 404/502 tidak di-cache)
    location ^~ /_next/static/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # Caching 24 jam untuk media/logo non-hashed (tanpa immutable & tanpa 'always')
    location ~* ^/(images|brand|hero|logo)/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header Cache-Control "public, max-age=86400, stale-while-revalidate=604800";
    }

    # SSE streaming untuk Zoey AI (/api/chat) tanpa buffering
    location = /api/chat {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_buffering off;
        proxy_cache off;
        add_header X-Accel-Buffering no;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

server {
    listen 80;
    listen [::]:80;
    server_name portalcpns.com www.portalcpns.com;
    return 301 https://portalcpns.com$request_uri;
}
NGINX

if [ -f /etc/nginx/sites-available/formasi.web.id ]; then
  echo "=== 2. Redirect 301 formasi.web.id -> https://portalcpns.com ==="
  sudo tee /etc/nginx/sites-available/formasi.web.id >/dev/null << 'NGINX_OLD'
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name formasi.web.id www.formasi.web.id;

    ssl_certificate /etc/letsencrypt/live/formasi.web.id/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/formasi.web.id/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    return 301 https://portalcpns.com$request_uri;
}

server {
    listen 80;
    listen [::]:80;
    server_name formasi.web.id www.formasi.web.id;
    return 301 https://portalcpns.com$request_uri;
}
NGINX_OLD
fi

sudo nginx -t
sudo systemctl reload nginx
echo "SELESAI! Redirect 301 (www & formasi.web.id -> portalcpns.com) + Security Headers aktif."
