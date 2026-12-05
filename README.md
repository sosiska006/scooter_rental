# Scooter Rental

Учебный DevOps-проект: REST API и веб-интерфейс для управления парком электросамокатов.

Приложение написано на Java 17 с использованием Spring Boot 3.3.5. Данные хранятся в PostgreSQL 16. API, база данных и веб-интерфейс запускаются через Docker Compose.

## Возможности

- Просмотр списка самокатов и информации о каждом из них.
- Добавление, редактирование и удаление самокатов.
- Отображение модели, уровня заряда батареи, статуса и цены за минуту.
- Статистика парка: общее количество самокатов, доступные и находящиеся в аренде.
- Проверка доступности API через health endpoint.
- Сохранение данных PostgreSQL в Docker volume между перезапусками контейнеров.

> Веб-интерфейс — панель управления парком. Отдельного пользовательского сценария аренды, авторизации и оплаты в проекте пока нет. Статус самоката можно менять при редактировании записи.

## Технологии

- Java 17
- Spring Boot 3.3.5
- Spring Web
- Spring Data JPA / Hibernate
- PostgreSQL 16
- Maven
- Docker и Docker Compose
- HTML, CSS, JavaScript

## Структура проекта

```text
scooter_rental/
├── src/
│   └── main/
│       ├── java/api/
│       │   ├── ApiApplication.java
│       │   ├── Scooter.java
│       │   ├── ScooterController.java
│       │   └── ScooterRepository.java
│       └── resources/
│           ├── static/
│           │   ├── index.html
│           │   ├── css/style.css
│           │   └── js/app.js
│           └── application.properties
├── .dockerignore
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── pom.xml
└── README.md
```

Папка `static` содержит веб-интерфейс. Spring Boot раздаёт его вместе с API — отдельный frontend-сервер не требуется.

## Архитектура и Docker

Docker Compose запускает два сервиса:

- **api** — Spring Boot-приложение, доступное на порту `8080`. Образ собирается из `Dockerfile` в два этапа: Maven собирает приложение, затем оно запускается в лёгком Java runtime-образе.
- **db** — PostgreSQL 16. Данные хранятся в именованном volume `db_data`, смонтированном в `/var/lib/postgresql/data`.

Сервисы подключены к сети `scooter-net`. API подключается к базе по имени сервиса `db`. Благодаря healthcheck и `depends_on: condition: service_healthy` API ожидает готовности PostgreSQL.

Параметры подключения задаются переменными окружения в `docker-compose.yml`:

| Переменная | Значение в Compose |
|---|---|
| `POSTGRES_HOST` | `db` |
| `POSTGRES_DB` | `scooters` |
| `POSTGRES_USER` | `postgres` |
| `POSTGRES_PASSWORD` | `postgres` |

Указанные учётные данные предназначены только для локального учебного запуска. Для публичного или production-развёртывания необходимо задать надёжный пароль и не хранить секреты в репозитории.

## Запуск проекта в Linux

### Требования

- Linux (например, Ubuntu).
- Git.
- Установленные и запущенные Docker Engine и Docker Compose plugin.
- Пользователь должен иметь право запускать Docker-команды. Если команда `docker` требует повышенных прав, используй `sudo` перед ней или настрой доступ к Docker для своего пользователя.

Проверить установку:

```bash
docker --version
docker compose version
git --version
```

### 1. Получить проект

Если репозиторий ещё не скачан на компьютер:

```bash
git clone https://github.com/sosiska006/scooter_rental.git
cd scooter_rental
```

`git clone` скачивает репозиторий с GitHub, а `cd` переходит в папку проекта.

Если проект уже есть на компьютере, перейди в его папку:

```bash
cd /путь/к/scooter_rental
```

Чтобы получить последние изменения из GitHub в уже скачанный проект, выполни:

```bash
git pull origin main
```

Команда `git pull` загружает новые коммиты из ветки `main` и обновляет локальные файлы. Если у тебя есть собственные незакоммиченные изменения, сначала проверь их командой `git status` и сохрани или временно убери их, чтобы избежать конфликта.

### 2. Собрать приложение и запустить контейнеры

Находясь в корневой папке проекта (там, где лежит `docker-compose.yml`), выполни:

```bash
docker compose up --build -d
```

- `up` создаёт и запускает сервисы приложения и базы данных.
- `--build` собирает Docker-образ приложения из текущего локального исходного кода.
- `-d` запускает контейнеры в фоновом режиме, не занимая терминал.

При первом запуске Docker скачает необходимые базовые образы и соберёт Java-приложение. Это может занять некоторое время.

### 3. Проверить состояние контейнеров

```bash
docker compose ps
```

Команда показывает состояние сервисов. Убедись, что контейнеры `api` и `db` запущены.

### 4. Проверить приложение

Проверить health endpoint из терминала:

```bash
curl http://localhost:8080/health
```

Ожидаемый ответ: `hello world)`.

Получить список самокатов:

```bash
curl http://localhost:8080/scooters
```

### 5. Открыть сайт

Открой браузер и перейди по адресу:

**http://localhost:8080**

При необходимости на Linux можно открыть адрес командой:

```bash
xdg-open http://localhost:8080
```

### 6. Посмотреть логи, если что-то не работает

Логи обоих сервисов:

```bash
docker compose logs -f
```

Только логи Java-приложения:

```bash
docker compose logs -f api
```

Команда `-f` показывает новые записи в реальном времени. Для выхода нажми `Ctrl+C`; контейнеры при этом продолжат работать.

### 7. Остановить проект

```bash
docker compose down
```

Команда останавливает и удаляет контейнеры и сеть проекта. Именованный volume `db_data` с данными PostgreSQL остаётся, поэтому данные сохраняются.

Чтобы снова запустить проект после остановки:

```bash
docker compose up -d
```

**Важно:** не используй `docker compose down -v`, если не хочешь удалить volume `db_data` вместе со всеми данными базы.


## REST API

Базовый адрес API: `http://localhost:8080`.

| Метод | Путь | Назначение |
|---|---|---|
| GET | `/health` | Проверка работы приложения |
| GET | `/scooters` | Получить все самокаты |
| GET | `/scooters/{id}` | Получить самокат по ID |
| POST | `/scooters` | Создать самокат |
| PUT | `/scooters/{id}` | Обновить самокат |
| DELETE | `/scooters/{id}` | Удалить самокат |

### Модель Scooter

| Поле | Тип | Описание |
|---|---|---|
| `id` | Long | Идентификатор, создаётся автоматически |
| `model` | String | Модель самоката |
| `batteryLevel` | int | Уровень заряда батареи в процентах |
| `status` | String | Статус: `AVAILABLE` или `RENTED` |
| `pricePerMinute` | double | Стоимость одной минуты аренды |

### Примеры запросов

Создать самокат:

```bash
curl -i -X POST http://localhost:8080/scooters \
  -H "Content-Type: application/json" \
  -d '{"model":"Xiaomi M365","batteryLevel":90,"status":"AVAILABLE","pricePerMinute":8.5}'
```

Получить список:

```bash
curl http://localhost:8080/scooters
```

Получить самокат с ID 1:

```bash
curl http://localhost:8080/scooters/1
```

Обновить самокат с ID 1:

```bash
curl -i -X PUT http://localhost:8080/scooters/1 \
  -H "Content-Type: application/json" \
  -d '{"model":"Xiaomi M365","batteryLevel":60,"status":"RENTED","pricePerMinute":8.5}'
```

Удалить самокат с ID 1:

```bash
curl -i -X DELETE http://localhost:8080/scooters/1
```

Для POST и PUT передавай JSON со всеми полями самоката, кроме `id`.

## Остановка и удаление контейнеров

Остановить контейнеры, не удаляя их:

```bash
docker compose stop
```

Запустить остановленные контейнеры снова:

```bash
docker compose start
```

Остановить и удалить контейнеры и сеть:

```bash
docker compose down
```

Команда `docker compose down` **не удаляет** volume `db_data`, поэтому данные PostgreSQL сохраняются. После этого проект можно снова запустить командой `docker compose up -d`.

> **Внимание:** `docker compose down -v` дополнительно удаляет volume `db_data` вместе со всеми данными базы. Используй эту команду только если действительно хочешь очистить базу данных.

## Проверка сохранения данных

1. Добавь самокат через сайт или POST-запрос.
2. Выполни `docker compose down`.
3. Снова запусти проект: `docker compose up -d`.
4. Проверь список: `curl http://localhost:8080/scooters`.

Запись должна сохраниться, поскольку PostgreSQL использует volume `db_data`.

## Примечания

- При изменении Java-кода или frontend-файлов пересобери и перезапусти приложение командой `docker compose up --build -d`.
- Если порт `8080` уже занят, измени левую часть проброса портов в `docker-compose.yml` (например, `8081:8080`) и открывай сайт на соответствующем локальном порту.
- В текущем проекте Hibernate использует настройку `ddl-auto=update` для обновления структуры таблиц при запуске приложения.
