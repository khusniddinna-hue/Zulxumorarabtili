@AGENTS.md

# Zulxumorning Arab tilisi: Telegram mini app

Arab tili o'quvchilari uchun Telegram mini app. Egasi dasturchi emas: javoblarni o'zbekcha, oddiy tilda, qadamma-qadam yozing. Interfeys tili: o'zbekcha (lotin).

- **Repozitoriy:** `khusniddinna-hue/zulxumorarabtili`. U OCHIQ (public) bo'lishi mumkin: kalit, token yoki parolni hech qachon commit qilmang va chatda so'ramang.
- Namuna olingan `khusniddinna-hue/Solihachinese` ilovasining kodi, bazasi, boti va Vercel loyihasiga **tegmang**. Bu ilovaning hammasi alohida.

## Deploy

Vercel loyihasi shu GitHub repozitoriysiga ulanadi. `main` ga tushgan har bir commit darhol o'quvchilar ko'radigan ilovaga chiqadi, shuning uchun boshqa tarmoqda ishlang va `main` ga faqat egasi rozi bo'lgach qo'shing.

1. `npm run build`, keyin `npx tsc --noEmit` xatosiz o'tsin.
2. `main` ga qo'shing. Vercel `vercel-build` ni ishga tushiradi: jadvallar va bo'sh bazaga boshlang'ich darslar o'zi yoziladi, bot ham o'zi ulanadi (`scripts/connect-bot.mjs`).
3. Manzil ochilishini va `/api/home` kirishsiz 401 qaytarishini tekshiring.

Manzil: https://zulxumorarabtili.vercel.app (Vercel loyihasi `zulxumorarabtili`, jamoa `khusniddinna-hue`). Vercel loyihasi yangidan ochilsa, birinchi deployda Telegram yangi manzilni hali topa olmaydi va bot ulanmaydi: bir necha daqiqadan keyin qayta deploy qiling.

Vercel'dagi muhit o'zgaruvchilari (faqat Production):

| Nomi | Qayerdan |
| --- | --- |
| `DATABASE_URL` | `postgresql://app.zujzqgrizfmnqvyrgteg:PAROL@aws-1-eu-west-1.pooler.supabase.com:6543/postgres` |
| `TELEGRAM_BOT_TOKEN` | @BotFather |

Supabase loyihasi: `zujzqgrizfmnqvyrgteg` (`eu-west-1`). `db/supabase.sql` unga qo'llangan. Ilova `app` degan alohida baza foydalanuvchisi bilan ulanadi (jadvallar egasi ham u), `postgres` paroli hech qayerda ishlatilmaydi. `app` parolini almashtirish: `alter role app password '...'`, so'ng Vercel'da `DATABASE_URL` ni yangilab, qayta deploy qilish. Fayl ombori kaliti bot tokenidan hosil qilinadi (`filesKey`), xeshini build bazaga yozadi. O'qituvchilar `teachers` jadvalida (username, kichik harflarda); sinov uchun `ADMIN_USERNAMES` ham ishlaydi.

Preview nusxalarda baza yo'q, u yerda ilova ishlamaydi. Funksiyalar `dub1` hududida, chunki baza Irlandiyada.

## Tuzilishi

- `app/api/**`: server so'rovlari. `lib/route.ts` dagi `userRoute` / `adminRoute` Telegram imzosini tekshiradi; har bir yangi yo'l shulardan foydalansin.
- `components/`: ekranlar. `App.tsx` navigatsiya, `tabs.tsx` pastki menyu, `Admin.tsx` va `Editor.tsx` o'qituvchi qismi.
- Kompyuter ko'rinishi: 960px dan keng oynada (`app/globals.css` oxiridagi `@media`). `.desk` faqat kompyuterda, `.phone` faqat telefonda. Har bir yangi ekranni ikkala ko'rinishda tekshiring.
- `lib/brand.ts`: ilova nomi. `db/schema.sql`: jadvallar (takror ishga tushirish xavfsiz). `db/content.mjs`: boshlang'ich darslar, faqat bo'sh bazaga yoziladi.
- Ball: `xp_log` da `(user_id, ref)` yagona, bir ish uchun ball ikki marta berilmaydi.

## Arabcha matn

- Ekranda `Ar` (sof arabcha) yoki `Mixed` (o'zbekcha gap ichida arabcha) orqali chiqaring: yo'nalish, shrift (Amiri) va qator balandligi shularda.
- O'qilishi: ā ī ū cho'ziq; ḥ ṣ ḍ ṭ ẓ = ح ص ض ط ظ; th = ث; dh = ذ; x = خ; g‘ = غ; ‘ = ع; ’ = hamza.
- Dars matni: `## sarlavha`, `- band`, `**qalin**`, `arabcha | o'qilishi | tarjima`, `@ ب ت ث` (harf kartochkalari).

## Ovoz

Tartib (`lib/speech.ts`): o'qituvchi yozgan ovoz (`audios` jadvali, kalit matnning o'zi), keyin `public/voice` dagi sun'iy ovoz. Ikkalasi bo'lmasa, ilova ovoz yo'qligini aytadi. **Qur'on oyatlariga sun'iy ovoz qo'ymang**: ularni faqat o'qituvchi yozadi. Sun'iy ovoz faqat alifbo bo'limi uchun `scripts/voice.py` bilan yaratilgan (Supertonic 3 modeli).

## Bot xabarlari

`lib/bot.ts`. Vazifa kelsa barcha o'qituvchilarga, dars birinchi marta e'lon qilinsa o'quvchilarga (`lessons.announced`, bir marta), vazifa tekshirilsa o'sha o'quvchiga.

## Kompyuterda ishga tushirish

Postgres kerak: `DATABASE_URL=... npm run db`, keyin `DATABASE_URL=... TELEGRAM_BOT_TOKEN=... ADMIN_USERNAMES=... npm run dev`. Ilova faqat Telegram `initData` bilan ochiladi; sinovda imzolangan `window.Telegram.WebApp` soxtalashtiriladi, `TELEGRAM_API` bilan soxta Telegram serveri ko'rsatiladi.
