# Развёртывание FalconProject

## Деплой через GitHub Actions (обход блокировок)

Если с вашего ПК (Россия) не получается подключиться к серверу (Нидерланды), используйте GitHub Actions — деплой идёт с серверов GitHub (США/Европа).

### Настройка (один раз)

1. **Добавьте секрет в репозиторий:**
   - GitHub → ваш репозиторий → Settings → Secrets and variables → Actions
   - New repository secret
   - Name: `SSH_PRIVATE_KEY`
   - Value: **полное содержимое** файла `C:\Users\админ\.ssh\falcon_server_key` (приватный ключ, включая строки `-----BEGIN...` и `-----END...`)

2. **Запушьте в main/master** — деплой запустится автоматически.

3. **Или запуск вручную:** Actions → Deploy to Server → Run workflow

### Проверка

После деплоя: Actions → последний workflow run → смотрите логи.

---

## Архитектура

- **Сервер приложения:** 83.217.222.217 (Node.js + Express)
- **База данных:** внешний сервис (Neon, Supabase, Railway и т.п.)

---

## 1. Подготовка базы данных (внешний сервис)

Создайте PostgreSQL на одном из сервисов:

| Сервис | Ссылка | Примечание |
|--------|--------|------------|
| **Neon** | neon.tech | Бесплатный tier, serverless |
| **Supabase** | supabase.com | Бесплатный tier |
| **Railway** | railway.app | |
| **Render** | render.com | |

Скопируйте **connection string** в формате:
```
postgresql://user:password@host:port/database?sslmode=require
```

Для Neon/Supabase обычно требуется `?sslmode=require` в конце.

---

## 2. Переменные окружения на сервере

Создайте файл `/root/falcon/.env` на сервере:

```env
# Обязательные
DATABASE_URL="postgresql://user:password@your-db-host:5432/dbname?sslmode=require"
SESSION_SECRET="случайная-строка-32-символа-минимум"
NODE_ENV="production"
PORT="5000"

# Google (если используете)
VITE_GOOGLE_MAPS_API_KEY="your-key"
GOOGLE_MAPS_API_KEY="your-key"
GOOGLE_AI_API_KEY="your-gemini-key"

# Gmail OAuth (если используете)
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."
GOOGLE_REDIRECT_URI="https://ваш-домен.com/api/gmail/callback"

# Object Storage (если используете)
DEFAULT_OBJECT_STORAGE_BUCKET_ID="your-bucket"
```

---

## 3. CORS — добавление домена

Если приложение будет доступно по своему домену, добавьте его в `server/index.ts` в массив `allowedOrigins`:

```ts
const allowedOrigins = [
  'https://ваш-домен.com',
  'https://www.ваш-домен.com',
  // ... остальные
];
```

---

## 4. Деплой на сервер

**Проверка SSH:** `ssh -i ~/.ssh/falcon_server_key root@83.217.222.217 "echo ok"` — должно вывести `ok`.  
Если `Permission denied` — проверьте, что публичный ключ добавлен в `~/.ssh/authorized_keys` на сервере.

### Вариант A: Автоматический (PowerShell)

```powershell
.\scripts\deploy.ps1
```

Перед первым запуском выполните на сервере начальную настройку:
```powershell
Get-Content scripts\remote-setup.sh | ssh -i $env:USERPROFILE\.ssh\falcon_server_key root@83.217.222.217 "bash -s"
```

### Вариант B: Ручной деплой

```bash
# На вашем компьютере — сборка
cd d:\work\FalconProject
npm run build

# Копирование на сервер
scp -i ~/.ssh/falcon_server_key -r dist client/index.html package.json package-lock.json node_modules root@83.217.222.217:/root/falcon/

# Подключение и запуск
ssh -i ~/.ssh/falcon_server_key root@83.217.222.217
cd /root/falcon
npm run start
```

### Вариант C: Bash (Git Bash / WSL)

```bash
npm run deploy
```

---

## 5. Миграции БД

При первом развёртывании примените схему к базе:

```bash
# Локально (с DATABASE_URL в .env)
npm run db:push

# Или на сервере (если .env уже настроен)
cd /root/falcon && npm run db:push
```

---

## 6. Запуск как сервис (PM2)

```bash
npm install -g pm2
pm2 start dist/index.js --name falcon
pm2 save
pm2 startup
```

---

## 7. Nginx (опционально, для HTTPS)

```nginx
server {
    listen 80;
    server_name ваш-домен.com;
    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## Чеклист

- [ ] База данных создана, `DATABASE_URL` скопирован
- [ ] `.env` на сервере заполнен
- [ ] `npm run db:push` выполнен
- [ ] CORS обновлён (если нужен свой домен)
- [ ] Приложение запущено (pm2 или systemd)
- [ ] Порты 80/443 открыты (если используется nginx)
