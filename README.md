# СХР Ногинское отделение — сайт

Статический сайт Ногинского отделения Союза художников России.

## Технологии

- **React + Vite** — фронтенд
- **Tailwind CSS** — стили
- **Wouter** — маршрутизация
- **Google Sheets** — источник данных (без бэкенда)

## Структура проекта

```
artifacts/shr-noginsk/   ← исходный код сайта
  src/
    pages/               ← страницы (home, about, artists, artist, news, contacts)
    components/          ← shared-компоненты (layout, ui)
    lib/                 ← утилиты (tile-layout, utils)
  public/
    data/                ← JSON-файлы с контентом (artists.json, news.json, …)
    images/              ← фотографии художников и работ (добавляются вручную)

scripts/
  src/sync-sheets.ts     ← скрипт синхронизации Google Sheets → JSON
```

## Как обновить контент

### 1. Заполнить Google Таблицу

Таблица должна быть опубликована: **Файл → Поделиться → Опубликовать в интернете → CSV**.

Листы таблицы:

| Лист | Колонки |
|------|---------|
| `artists` | id, slug, name, specialty, bio_short, bio_full, **photo_filename** |
| `artworks` | id, artist_slug, title, **filename**, year, technique, dimensions |
| `news` | id, slug, title, date, excerpt, body, **image_filename** |
| `about` | key, value |
| `contacts` | key, value |

### 2. Скопировать изображения на сервер

```
/images/
  mikhail-sorokin/
    photo.jpg          ← photo_filename в таблице artists
    zima.jpg           ← filename в таблице artworks
    vesna.jpg
  elena-volkova/
    photo.jpg
    portret.jpg
  news/
    vystavka-2024.jpg  ← image_filename в таблице news
```

Слаг (папка) генерируется из имени художника автоматически: «Михаил Сорокин» → `mikhail-sorokin`.  
Если нужен другой слаг — укажите его явно в колонке `slug` листа `artists`.

### 3. Запустить синхронизацию

```bash
SPREADSHEET_ID=<ваш-id-таблицы> pnpm --filter @workspace/scripts run sync-sheets
```

После этого в `artifacts/shr-noginsk/public/data/` появятся обновлённые JSON-файлы.

### 4. Собрать и задеплоить

```bash
pnpm --filter @workspace/shr-noginsk run build
rsync -avz artifacts/shr-noginsk/dist/ user@server:/var/www/shr-noginsk/
```

## Разработка

```bash
pnpm install
pnpm --filter @workspace/shr-noginsk run dev
```

## Nginx (пример конфига для VPS)

```nginx
server {
    listen 80;
    server_name shr-noginsk.ru;
    root /var/www/shr-noginsk;
    index index.html;

    # Отдача статики с кешированием
    location ~* \.(js|css|svg|woff2|jpg|png|webp)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # SPA-роутинг: все пути → index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Изображения художников
    location /images/ {
        alias /var/www/shr-noginsk/images/;
        expires 30d;
    }
}
```
