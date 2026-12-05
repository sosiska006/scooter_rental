# Scooter Rental — микросервисный учебный проект

Учебный проект системы аренды электросамокатов. Архитектура состоит из трёх независимых backend-микросервисов, отдельного frontend и трёх баз данных PostgreSQL.

Проект использует Java 17, Spring Boot 3.3.5, Spring Data JPA, REST API, Docker и Docker Compose.

> Микросервисная версия разрабатывается в ветке `microservices-migration`. Основная ветка `main` пока сохраняет предыдущую монолитную версию.

## Архитектура

- **Frontend** — статический сайт HTML/CSS/JavaScript. Nginx раздаёт сайт и перенаправляет API-запросы к нужному микросервису.
- **Scooter Service** — каталог самокатов: создание, просмотр, изменение, удаление, резервирование и освобождение самоката.
- **Rental Service** — создание и завершение аренды. При старте аренды обращается к Scooter Service, а при завершении рассчитывает стоимость и отправляет её в Payment Service.
- **Payment Service** — сохраняет запись об оплате. В учебной версии статус `PAID` имитируется: реальные деньги не списываются.
- **PostgreSQL** — у каждого backend-микросервиса собственная база данных. Сервисы не используют общие таблицы.

### Схема взаимодействия

```text
Browser
   |
   v
Frontend (Nginx :8080)
   |
   +---- /api/scooters ---> Scooter Service (:8081) ---> scooter-db
   |
   +---- /api/rentals ----> Rental Service  (:8082) ---> rental-db
                                |      |
                                |      +---- REST ----> Payment Service (:8083) ---> payment-db
                                |
                                +---- REST ----> Scooter Service
```

## Структура проекта

```text
scooter_rental/
├── frontend/
│   ├── index.html
│   ├── css/style.css
│   ├── js/app.js
│   ├── nginx.conf
│   └── Dockerfile
├── scooter-service/
│   ├── src/main/java/api/
│   ├── src/main/resources/application.properties
│   ├── pom.xml
│   └── Dockerfile
├── rental-service/
│   ├── src/main/java/api/
│   ├── src/main/resources/application.properties
│   ├── pom.xml
│   └── Dockerfile
├── payment-service/
│   ├── src/main/java/api/
│   ├── src/main/resources/application.properties
│   ├── pom.xml
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

В корне пока также сохранены исходные файлы прежней версии (`src/`, корневые `pom.xml` и `Dockerfile`). Новый Docker Compose использует Dockerfile внутри каждой папки микросервиса и `frontend/Dockerfile`.

## Технологии

- Java 17
- Spring Boot 3.3.5
- Spring Web / REST
- Spring Data JPA / Hibernate
- PostgreSQL 16
- Maven
- Docker Engine и Docker Compose
- Nginx
- HTML, CSS, JavaScript

## Запуск в Linux

### Требования

Установленные Git, Docker Engine и Docker Compose plugin. У пользователя должны быть права на запуск Docker-команд.

Проверить инструменты:

```bash
git --version
docker --version
docker compose version
```

### 1. Получить ветку с микросервисами

Если репозиторий ещё не скачан:

```bash
git clone https://github.com/sosiska006/scooter_rental.git
cd scooter_rental
git switch --track origin/microservices-migration
```

Если проект уже клонирован:

```bash
cd /путь/к/scooter_rental
git fetch origin
git switch microservices-migration
git pull origin microservices-migration
```

`git fetch` получает сведения об удалённых ветках, `git switch` переключает рабочую копию на ветку миграции, а `git pull` загружает последние изменения этой ветки.

Если Git сообщает о локальных изменениях, сначала проверь `git status` и сохрани свою работу. Не удаляй её командой сброса.

### 2. Собрать и запустить систему

В корневой папке проекта, рядом с `docker-compose.yml`, выполни:

```bash
docker compose up --build -d
```

- `up` создаёт и запускает контейнеры.
- `--build` собирает образы из текущих Dockerfile.
- `-d` запускает контейнеры в фоновом режиме.

Compose запускает frontend, три backend-микросервиса и три PostgreSQL-контейнера.

### 3. Проверить контейнеры

```bash
docker compose ps
```

Должны быть запущены контейнеры frontend, scooter-service, rental-service, payment-service и три базы данных.

### 4. Открыть сайт

Открой в браузере:

**http://localhost:8080**

На Linux можно открыть браузер из терминала:

```bash
xdg-open http://localhost:8080
```

### 5. Проверить микросервисы

Проверка health endpoints:

```bash
curl http://localhost:8081/health
curl http://localhost:8082/health
curl http://localhost:8083/health
```

Получить самокаты через frontend reverse proxy:

```bash
curl http://localhost:8080/api/scooters
```

Получить список аренд:

```bash
curl http://localhost:8082/rentals
```

Получить список платежей:

```bash
curl http://localhost:8083/payments
```

### 6. Посмотреть логи

Все сервисы:

```bash
docker compose logs -f
```

Логи одного микросервиса:

```bash
docker compose logs -f scooter-service
docker compose logs -f rental-service
docker compose logs -f payment-service
```

Для выхода из просмотра логов нажми `Ctrl+C`. Контейнеры продолжат работать.

### 7. Остановить проект

```bash
docker compose down
```

Команда останавливает и удаляет контейнеры и сеть, но сохраняет данные в Docker volumes.

**Не используй `docker compose down -v`, если хочешь сохранить базы данных.** Эта команда удалит volumes с данными самокатов, аренд и платежей.

## REST API

### Scooter Service — порт 8081

| Метод | Путь | Назначение |
|---|---|---|
| GET | `/health` | Проверка сервиса |
| GET | `/scooters` | Список самокатов |
| GET | `/scooters/{id}` | Самокат по ID |
| POST | `/scooters` | Создать самокат |
| PUT | `/scooters/{id}` | Изменить самокат |
| DELETE | `/scooters/{id}` | Удалить самокат |
| POST | `/internal/scooters/{id}/reserve` | Внутреннее резервирование |
| POST | `/internal/scooters/{id}/release` | Внутреннее освобождение |

### Rental Service — порт 8082

| Метод | Путь | Назначение |
|---|---|---|
| GET | `/health` | Проверка сервиса |
| GET | `/rentals` | Список аренд |
| GET | `/rentals/{id}` | Аренда по ID |
| POST | `/rentals` | Начать аренду |
| POST | `/rentals/{id}/finish` | Завершить аренду |

Пример начала аренды:

```bash
curl -X POST http://localhost:8082/rentals \
  -H "Content-Type: application/json" \
  -d '{"scooterId":1,"customerName":"Ivan"}'
```

Для завершения аренды:

```bash
curl -X POST http://localhost:8082/rentals/1/finish
```

При старте Rental Service запрашивает информацию о самокате и резервирует его через Scooter Service. При завершении рассчитывает длительность и стоимость, создаёт запись в Payment Service и освобождает самокат.

### Payment Service — порт 8083

| Метод | Путь | Назначение |
|---|---|---|
| GET | `/health` | Проверка сервиса |
| GET | `/payments` | Список платежей |
| POST | `/payments` | Создать запись об оплате |

Пример создания тестовой записи оплаты:

```bash
curl -X POST http://localhost:8083/payments \
  -H "Content-Type: application/json" \
  -d '{"rentalId":1,"amount":25.50}'
```

В учебной реализации Payment Service записывает платёж со статусом `PAID`. Это демонстрация взаимодействия микросервисов, а не подключение к банку или реальное списание денег.

## Базы данных и хранение данных

Каждый микросервис использует отдельный PostgreSQL-контейнер и отдельный Docker volume:

| Сервис | База данных | Docker volume |
|---|---|---|
| Scooter Service | `scooters` | `scooter_data` |
| Rental Service | `rentals` | `rental_data` |
| Payment Service | `payments` | `payment_data` |

Так каждый сервис отвечает за собственные данные. Для локального учебного запуска используются тестовые учётные данные из `docker-compose.yml`; не используй их в публичном production-развёртывании.

## Важные ограничения учебной версии

- Платёж является имитацией: реальные деньги не списываются.
- Авторизация пользователей не реализована.
- Межсервисное взаимодействие выполняется синхронно через REST.
- Распределённые транзакции и механизм повторной обработки запросов пока не реализованы.
- Для полноценного production-развёртывания потребуются дополнительные механизмы безопасности, отказоустойчивости и идемпотентности.
