# СХР Ногинское отделение — сайт

Статический сайт Ногинского отделения Союза художников России. Контент берётся из опубликованной Google Таблицы, а фотографии хранятся на VPS. Бэкенд и постоянно запущенный Node.js-процесс не нужны: собранный сайт обслуживает Nginx.

## Технологии

- **React + Vite** — интерфейс и production-сборка;
- **Tailwind CSS** — стили;
- **Wouter** — клиентская маршрутизация;
- **Google Sheets → JSON** — обновление текстового контента;
- **Nginx** — раздача сайта, изображений и HTTPS.

## Структура проекта

```text
artifacts/shr-noginsk/       исходный код сайта
  src/                       страницы и компоненты
  public/data/               JSON с контентом
  public/                    favicon, robots.txt и публичные файлы
lib/                          внутренние workspace-пакеты, нужные pnpm
scripts/src/sync-sheets.ts   Google Sheets → JSON
pnpm-workspace.yaml          описание pnpm workspace
pnpm-lock.yaml               зафиксированные версии зависимостей
```

> Важно: устанавливайте зависимости **из корня репозитория**. Пакет
> `@workspace/shr-noginsk` использует локальную workspace-зависимость, поэтому
> установка только внутри `artifacts/shr-noginsk` не поддерживается.

---

## Первый запуск на VPS (Ubuntu 22.04 / 24.04)

### 1. Подготовить домен и сервер

1. Укажите A-записи `shr-noginsk.ru` и `www.shr-noginsk.ru` на публичный IP VPS.
2. Подключитесь к серверу по SSH.
3. Выполните команды ниже от пользователя с правами `sudo`.

```bash
sudo apt update
sudo apt install -y ca-certificates curl git nginx certbot python3-certbot-nginx

# Node.js 22 LTS
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

# pnpm 10 через Corepack
sudo corepack enable
sudo corepack install --global pnpm@10.26.1

node --version
pnpm --version
```

Ожидаются Node.js **20.19+** и pnpm **10+**.

### 2. Клонировать проект и установить зависимости

```bash
sudo mkdir -p /opt
sudo chown "$USER":"$USER" /opt

cd /opt
git clone https://github.com/openhairpinleft/shr-noginsk.git
cd shr-noginsk

# Использует pnpm-lock.yaml и проверяет весь workspace
pnpm install --frozen-lockfile
```

Если репозиторий приватный, используйте SSH URL GitHub вместо HTTPS.

### 3. Добавить ID Google Таблицы

Откройте таблицу и скопируйте часть ссылки между `/d/` и `/edit`:

```text
https://docs.google.com/spreadsheets/d/ЭТОТ_ID/edit#gid=0
```

Создайте файл только для сервера — его не нужно добавлять в Git:

```bash
cd /opt/shr-noginsk
printf 'SPREADSHEET_ID=ЭТОТ_ID\n' > .env.production
chmod 600 .env.production
```

Таблица должна быть опубликована: **Файл → Поделиться → Опубликовать в интернете → CSV**, все листы.

### 4. Подготовить каталог сайта и фотографий

```bash
sudo mkdir -p /var/www/shr-noginsk/images/news
sudo chown -R "$USER":www-data /var/www/shr-noginsk
sudo chmod -R 775 /var/www/shr-noginsk
```

Файлы изображений находятся в `/var/www/shr-noginsk/images/`, отдельно от исходного кода:

```text
/var/www/shr-noginsk/images/
  mikhail-sorokin/
    photo.jpg                 ← photo_filename в листе artists
    zima.jpg                  ← filename в листе artworks
  elena-volkova/
    photo.jpg
  news/
    vystavka-2026.jpg         ← image_filename в листе news
```

Слаг папки берётся из колонки `slug`; если она пуста, скрипт создаёт его из имени: «Михаил Сорокин» → `mikhail-sorokin`.

### 5. Синхронизировать контент, собрать и опубликовать сайт

```bash
cd /opt/shr-noginsk

# Создаёт JSON-файлы в artifacts/shr-noginsk/public/data/
set -a
source .env.production
set +a
pnpm --filter @workspace/scripts run sync-sheets

# Production build. BASE_PATH=/ и PORT имеют безопасные значения по умолчанию.
pnpm --filter @workspace/shr-noginsk run build

# Копирует только собранную статику. Исключение сохраняет уже загруженные изображения.
sudo rsync -a --delete --exclude='/images/' \
  artifacts/shr-noginsk/dist/public/ /var/www/shr-noginsk/
```

Результат сборки — `/var/www/shr-noginsk`. Проверить его можно так:

```bash
find /var/www/shr-noginsk -maxdepth 2 -type f | sort | head -30
```

---

## Настройка Nginx и HTTPS

Создайте `/etc/nginx/sites-available/shr-noginsk`:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name shr-noginsk.ru www.shr-noginsk.ru;

    root /var/www/shr-noginsk;
    index index.html;

    # Контент обновляется из Google Sheets: браузер всегда проверяет свежий JSON.
    location ^~ /data/ {
        try_files $uri =404;
        add_header Cache-Control "no-cache";
    }

    # Фото загружаются вручную и живут между деплоями.
    location ^~ /images/ {
        try_files $uri =404;
        expires 30d;
        add_header Cache-Control "public";
    }

    # Файлы с хешем в имени безопасно кэшировать надолго.
    location ~* \.(?:css|js|woff2?|svg)$ {
        try_files $uri =404;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # React SPA: /artists/slug и /news/slug отдаются через index.html.
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

Активируйте сайт, проверьте конфигурацию и выпустите бесплатный сертификат Let's Encrypt:

```bash
sudo ln -s /etc/nginx/sites-available/shr-noginsk /etc/nginx/sites-enabled/shr-noginsk
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx

sudo certbot --nginx -d shr-noginsk.ru -d www.shr-noginsk.ru
sudo systemctl status certbot.timer
```

Откройте `https://shr-noginsk.ru`. После выпуска сертификата Certbot сам настроит перенаправление HTTP → HTTPS и продление сертификата.

---

## Регулярное обновление сайта

После изменения таблицы, кода или изображений:

```bash
cd /opt/shr-noginsk
git pull --ff-only
pnpm install --frozen-lockfile

set -a
source .env.production
set +a
pnpm --filter @workspace/scripts run sync-sheets
pnpm --filter @workspace/shr-noginsk run build

sudo rsync -a --delete --exclude='/images/' \
  artifacts/shr-noginsk/dist/public/ /var/www/shr-noginsk/
```

Для добавления или замены изображения скопируйте файл в `/var/www/shr-noginsk/images/...` с именем, указанным в таблице. Затем при необходимости запустите синхронизацию и сборку. Не используйте `rsync --delete` без `--exclude='/images/'`: иначе фотографии могут быть удалены.

---

## Формат Google Таблицы

| Лист | Колонки |
|------|---------|
| `artists` | `id`, `slug`, `name`, `specialty`, `bio_short`, `bio_full`, `photo_filename` |
| `artworks` | `id`, `artist_slug`, `title`, `filename`, `year`, `technique`, `dimensions` |
| `news` | `id`, `slug`, `title`, `date`, `excerpt`, `body`, `image_filename` |
| `about` | `key`, `value` |
| `contacts` | `key`, `value` |

Удалённые строки не попадают в JSON при следующей синхронизации.

## Локальная разработка

```bash
pnpm install
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/shr-noginsk run dev
```

Проверка production-сборки:

```bash
pnpm --filter @workspace/shr-noginsk run typecheck
pnpm --filter @workspace/shr-noginsk run build
```

Для локального просмотра уже собранной версии:

```bash
PORT=4173 BASE_PATH=/ pnpm --filter @workspace/shr-noginsk run serve
```

## Диагностика

```bash
# Ошибки Nginx
sudo nginx -t
sudo tail -n 100 /var/log/nginx/error.log

# Ответ сайта и JSON
curl -I https://shr-noginsk.ru
curl -I https://shr-noginsk.ru/data/artists.json

# Убедиться, что роут страницы художника возвращает SPA
curl -I https://shr-noginsk.ru/artists/любой-существующий-слаг
```
