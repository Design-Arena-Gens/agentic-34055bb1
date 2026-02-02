# Dream Forge (webapp)

Интерфейс для генерации изображений на Next.js 14 (App Router, TypeScript, Tailwind CSS).

## Возможности

- Выбор провайдера: Hugging Face (с API‑ключом) или Pollinations (fallback без ключа).
- Популярные модели Hugging Face: FLUX Schnell, SDXL Base, Playground v2.5.
- Расширенные параметры: шаги, guidance, размер, сэмплер, seed.
- История последних результатов и быстрое переиспользование промптов.
- Прямая загрузка изображения (data URL).

## Быстрый старт

```bash
npm install
cp .env.example .env.local  # при необходимости
npm run dev
```

Откройте [http://localhost:3000](http://localhost:3000).

## Переменные окружения

| Имя                  | Описание                                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------- |
| `HUGGINGFACE_TOKEN`   | Hugging Face API Token. Если не указан, используется fallback Pollinations.               |
| `NEXT_PUBLIC_SITE_URL` | Публичный URL проекта для корректных OpenGraph/OG ссылок (опционально, для продакшна). |

## Примечания

- Hugging Face бесплатен при умеренной нагрузке (rate limit на публичных моделях).
- Pollinations — публичный сервис без ключа, подходит для rapid-прототипирования.
- Для продакшн-деплоя на Vercel добавьте `HUGGINGFACE_TOKEN` (и при необходимости `NEXT_PUBLIC_SITE_URL`) в настройки проекта.
