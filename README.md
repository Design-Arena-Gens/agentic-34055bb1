# Dream Forge

Web-интерфейс для генерации изображений на базе бесплатных и открытых источников. Интерфейс построен на Next.js (App Router, TypeScript, Tailwind CSS) с поддержкой нескольких провайдеров инференса:

- **Hugging Face Inference API** — требует `HUGGINGFACE_TOKEN`, позволяет выбирать популярные модели (FLUX, SDXL, Playground v2.5).
- **Pollinations** — публичный fallback без ключей, работает по открытому API.

Если в окружении задан `HUGGINGFACE_TOKEN`, приложение автоматически отдаёт приоритет Hugging Face, иначе переключается на Pollinations.

## Запуск локально

```bash
cd webapp
cp .env.example .env.local  # пропустите, если не используете Hugging Face
npm install
npm run dev
```

Интерфейс доступен на `http://localhost:3000`.

## Переменные окружения

| Имя                  | Назначение                                                                           |
| -------------------- | ------------------------------------------------------------------------------------ |
| `HUGGINGFACE_TOKEN`   | Токен Hugging Face с доступом к бесплатному inference API (опционально).             |
| `NEXT_PUBLIC_SITE_URL` | Базовый URL приложения (используется в мета-тегах, по умолчанию Vercel production). |

## Скрипты npm

`webapp/package.json` содержит основные команды:

- `npm run dev` — запуск dev-сервера с hot-reload.
- `npm run build` — production-сборка (используется Vercel).
- `npm run start` — запуск production-сервера.
- `npm run lint` — проверка кода ESLint.

## Структура

```
webapp/
├── src/app/page.tsx          # Основной интерфейс генерации
├── src/app/api/generate/     # API-роут с провайдерами Hugging Face + Pollinations
├── public/                   # Статика
├── .env.example              # Пример переменных окружения
└── ...
```

## Деплой

Готово к деплою на Vercel. Рекомендуется указать `HUGGINGFACE_TOKEN` в настройках проекта для доступа к расширенным моделям.
