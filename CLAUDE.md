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
| `CLICK_*`, `PAYME_*` | Ixtiyoriy, shartnomadan keyin egasi kiritadi (`.env.example`) |
| `CRON_SECRET` | Ixtiyoriy: bo'lmasa, kunlik eslatma faqat 18:00–21:00 orasida ishlaydi |

Supabase loyihasi: `zujzqgrizfmnqvyrgteg` (`eu-west-1`). `db/supabase.sql` va `db/supabase-materials.sql` unga qo'llangan. Ilova `app` degan alohida baza foydalanuvchisi bilan ulanadi (jadvallar egasi ham u), `postgres` paroli hech qayerda ishlatilmaydi. `app` parolini almashtirish: `alter role app password '...'`, so'ng Vercel'da `DATABASE_URL` ni yangilab, qayta deploy qilish. Fayl ombori kaliti bot tokenidan hosil qilinadi (`filesKey`), xeshini build bazaga yozadi. O'qituvchilar `teachers` jadvalida (username, kichik harflarda); sinov uchun `ADMIN_USERNAMES` ham ishlaydi.

Preview nusxalarda baza yo'q, u yerda ilova ishlamaydi. Funksiyalar `dub1` hududida, chunki baza Irlandiyada.

## Tuzilishi

- `app/api/**`: server so'rovlari. `lib/route.ts` dagi `userRoute` / `adminRoute` Telegram imzosini tekshiradi; har bir yangi yo'l shulardan foydalansin.
- `components/`: ekranlar. `App.tsx` navigatsiya, `tabs.tsx` pastki menyu, `Admin.tsx` va `Editor.tsx` o'qituvchi qismi.
- Dizayn: tekis (flat), soya va gradientsiz. Sahifa boshida `Banner`, uning va kompyuterdagi menyuning orqa fonida girih naqshi (`Lattice`), raqamlar uchun `Stat` (`ui.tsx`), chizilgan rasmlar `Art.tsx` dagi `Scene` (odam va oyat chizilmaydi). Ranglar `app/globals.css` boshida; `--bg` o'zgarsa, `lib/theme.ts` dagi Telegram sarlavhasi rangini ham almashtiring.
- Ball ustunlari (haftalik `.week` va reytingdagi `.bar`): tepasi tekis rang, `--cap` dan pasti qiya chiziqli, balandligi ballga mos (`--h`). Chiziq rangi `--stripe`.
- Uzun raqam va nomlar: `Stat` va haftalik ustunlar raqamni sig'adigan qilib kichraytiradi (`--n`: belgilar soni). Yangi ekranni katta ball (12345), "10/105" va uzun guruh nomi bilan, 320px va 960px oynada ham tekshiring.
- Yorug' / tungi ko'rinish: `lib/theme.ts`. Profildagi tanlov shu qurilmaning `localStorage` xotirasida saqlanadi, standart holat ("Telegram'dagidek") Telegram mavzusiga ergashadi. Rejimni faqat `applyTheme` / `saveTheme` orqali o'zgartiring.
- Mikro-animatsiya: hammasi `app/motion.css` da. Faqat `transform`, `scale`, `rotate`, `opacity` harakatlansin; bosish telefonda (`:active`), hover faqat haqiqiy kursorda (`[data-mouse]`; `@media (hover: hover)` Telegram'ning Mac oynasida ishlamadi). Yangi tugma turini shu yerdagi ro'yxatga qo'shing. Animatsiya hammada yoqiq, sozlamasi yo'q: egasi shunday so'ragan, shuning uchun `prefers-reduced-motion` ga ham qaralmaydi. Faqat Telegram `LOW` deb belgilagan Android'da (`html[data-motion=slow]`, `lib/motion.ts`) bosish effekti qoladi, xolos. Yozish doskasi (`.pad`) qimirlamasin.
- Ilova ochilishi: `/api/home` ning oxirgi javobi qurilmada saqlanadi (`recall` / `remember`, `lib/client.ts`), keyingi safar darhol chiqadi va orqada yangilanadi. `Home` turi o‘zgarsa, `homeKey` dagi versiyani oshiring. Ochilgandagi birinchi sahifa animatsiyasiz (`data-first`). Undan oldin `Splash.tsx` dagi belgi o‘ynaydi: davomiyligi 0,8 soniya (0,43 egasiga juda tez tuyulgan), undan uzaytirmang. U HTML ichida keladi, shuning uchun shrift yoki kod yuklanishiga bog‘lamang.
- Yulduz yoki rasm ichidagi harf: `Star` yoki `Ink` (`Ink.tsx`) orqali. Ular harfning ko'rinadigan shaklini o'lchab markazlaydi; CSS bilan surib markazlamang, har harf har xil balandlikda turadi.
- Kompyuter ko'rinishi: 960px dan keng oynada (`app/globals.css` oxiridagi `@media`). `.desk` faqat kompyuterda, `.phone` faqat telefonda. Har bir yangi ekranni ikkala ko'rinishda tekshiring.
- To'liq ekran: kompyuter va planshetda ilova o'zi to'liq ekranda ochiladi (`openFullscreen`, `lib/telegram.ts`), telefonda yo'q. Planshet: ekranining qisqa tomoni kamida 600px (`bigScreen`). Chiqish tugmasi `FullscreenButton`.
- Mashqlar: `Practice.tsx` (to'rt turi, tinglash savollari), `Speaking.tsx` (talaffuz: yozuv telefondan chiqmaydi), `Writing.tsx` (barmoq bilan yozish). Savollarni `lib/drills.ts` tuzadi, yozilgan shaklni `lib/trace.ts` tekshiradi: chegaralarini o'zgartirsangiz, 28 harfning hammasi o'ziga mos kelishini va nuqtasi boshqa harf rad etilishini qayta sinang.
- So'z kartochkasi (`Deck.tsx`): 15 soniya ochilmasa (`REVEAL`), tarjimasi ovozi bilan o'zi ochiladi; ilova yig'ilganda vaqt sanalmaydi. Ball va "Bildim" faqat o'quvchining o'z bosishi bilan.
- Ilovaga kirish ruxsati: `users.entry` (`new`, `pending`, `approved`, `denied`), uni faqat `lib/entry.ts` va rol almashtirish o'zgartiradi. Yangi odam `Gate.tsx` ekranida ruxsat so'raydi, o'qituvchi botdagi tugma (`callback_query`) yoki Boshqaruv, O'quvchi bo'limida javob beradi. `userRoute` ruxsatsizga 403 va `entry` qaytaradi; `guestRoute` faqat `/api/entry` uchun, boshqa yo'lda ishlatmang. O'quvchilarni sanaydigan yoki ularga xabar yuboradigan so'rovlarga `entry = 'approved'` shartini qo'shing.
- Darsga ruxsat faqat `lib/access.ts` da hal qilinadi va `assertLesson` (`lib/lessons.ts`) orqali tekshiriladi: guruh bo'limi (`units.group_id`) va pullik rejim. Dars yoki so'z beradigan har bir yangi yo'l shundan foydalansin.
- Pullik rejim: `settings.paid`, standart holatda o'chiq. Uni egasi Boshqaruv, To'lov, Sozlash bo'limida yoqadi, **kod yoki SQL bilan yoqmang**. Obuna muddati `users.paid_until`, uni faqat `lib/payments.ts` dagi `settle` / `refund` va o'qituvchining "To'xtatish" tugmasi o'zgartiradi. Vercel'ning bepul tarifi notijorat uchun: pul yig'ishdan oldin Pro kerak.
- `/api/click` va `/api/payme` ga to'lov tizimlarining o'zi murojaat qiladi (`userRoute` emas, o'z imzosi bor). Ular haqiqiy tizimda hali sinalmagan: shartnomadan keyin avval sinov muhitida tekshiring.
- Sertifikat: `lib/certificate.ts` SVG chizadi, `@resvg/resvg-js` PNG qiladi (`next/og` arabcha harflarni ulamaydi). Shriftlari `assets/fonts` da.
- Taklif havolasi: `t.me/BOT?start=KOD`, bot uni ilovaga `?invite=KOD` qilib uzatadi (`r` do'st, `g` guruh).
- `lib/brand.ts`: ilova nomi. `db/schema.sql`: jadvallar (takror ishga tushirish xavfsiz). `db/content.mjs`: boshlang'ich darslar, faqat bo'sh bazaga yoziladi.
- O'quvchi faolligi (`Student.tsx`, `GET /api/admin/students/ID`): ovoz oxirigacha yangrasa, `lib/speech.ts` uni `lib/listens.ts` navbatiga qo'shadi, u `/api/listen` ga to'plab yuboradi va `listens` jadvalida kun bo'yicha sanaladi. Eshitishga ball berilmaydi, o'qituvchining eshitgani sanalmaydi. Yangi mashq ekrani `usePractising()` ni chaqirsin ("mashqda eshitgan" hisobi). Dars qilgan kunlar `study_days` da: `award` va `/api/listen` yozadi.
- Video va listening hisobi: ijroni `Media.tsx` kuzatadi (YouTube'ni rasmiy IFrame API orqali), `lib/watch.ts` sanaydi va `/api/watch` ga to'plab yuboradi, `media_views` jadvalida kun bo'yicha turadi. 10 soniya o'ynasa 1 marta, 90 foizi o'ynasa "oxirigacha"; surib o'tkazilgan joy kirmaydi. Google Drive va boshqa saytlarda faqat ochilgani bilinadi (`onlyOpens`). Kaliti `lib/media.ts` dagi `videoKey` / `listeningKey`: shaklini o'zgartirsangiz, eski hisob yo'qoladi. Yangi joyda video yoki listening chiqarsangiz, `Media` dan foydalaning. O'qituvchi sahifasi `Watch.tsx`.
- Listening (`listenings` jadvali, `Listening.tsx`): yuklangan audio (`materials` bucket, 20 MB, `db/supabase-listening.sql` qo'llangan bo'lishi shart) yoki havola.
- Dars fayllari (PDF, Word...): `lib/materials.ts` (turlari, 20 MB), `Materials.tsx`, `lesson_files` jadvali, yopiq `materials` bucket (`db/supabase-materials.sql`). Fayl Vercel cheklovidan (4,5 MB) katta bo'lishi mumkin, shuning uchun brauzer uni bir martalik imzoli manzilga o'zi yuboradi, keyin server biriktiradi. Havolasini faqat `loadLesson` beradi (`assertLesson` dan keyin). HTML va SVG qabul qilmang.
- Ustozning ovozli izohi va javobi: `VoiceNote.tsx` yozadi (2 daqiqagacha, `cleanVoice` MP3 qiladi), `fields` (`lib/route.ts`) qabul qiladi, `Playback` (`ui.tsx`) o'ynatadi. Botdan kelgan ovoz OGG bo'ladi: telefon ochmasa, `oggToWav` o'zi aylantiradi.
- Test xatolari: `lib/mistakes.ts`, `question_answers` jadvali. `first_*` birinchi javob ("Qiyin savollar" shundan), `open` tuzatilmagan xato ("Xatolarim", `Mistakes.tsx`). Savolning varianti yoki javobi o'zgarsa, eski javoblar o'chadi.
- Savol-javob: `lib/asks.ts`, `asks` jadvali. Ilova va bot javobi bitta `answerAsk` orqali o'tadi. Bot xabari qaysi savolniki ekani `ask_messages` da, matndan qidirmang. Botda faqat birinchi javob qabul qilinadi, o'zgartirish ilovada. Hammaga ochilgan savolda o'quvchi ismini bermang.
- Ovozni siqish (`lib/speech.ts`): telefonning o'zida MP3 qilinadi (`wasm-media-encoders`, 24 kHz). O'qituvchining 30 soniyagacha yozuvi 64 kbit/s, uzuni 40; o'quvchi vazifasi 40 (`packVoice`). 40 dan pasaytirmang: 32 da s, sh, x kabi tovushlarning yuqori qismi yo'qoladi. Kutubxona ishlamasa, o'qituvchiniki WAV, o'quvchiniki asl holicha ketadi. Botdan kelgan OGG allaqachon siqilgan, unga tegilmaydi.
- Ball: `xp_log` da `(user_id, ref)` yagona, bir ish uchun ball ikki marta berilmaydi.

## Arabcha matn

- Ekranda `Ar` (sof arabcha) yoki `Mixed` (o'zbekcha gap ichida arabcha) orqali chiqaring: yo'nalish, shrift (Amiri) va qator balandligi shularda.
- O'qilishi: ā ī ū cho'ziq; ḥ ṣ ḍ ṭ ẓ = ح ص ض ط ظ; th = ث; dh = ذ; x = خ; g‘ = غ; ‘ = ع; ’ = hamza.
- Dars matni: `## sarlavha`, `- band`, `**qalin**`, `arabcha | o'qilishi | tarjima`, `@ ب ت ث` (harf kartochkalari).

## Ovoz

Tartib (`lib/speech.ts`): o'qituvchi yozgan ovoz (`audios` jadvali, kalit matnning o'zi), keyin `public/voice` dagi sun'iy ovoz. O'qituvchi hammasini ketma-ket `Voice.tsx` sahifasida yozadi (Boshqaruv, Darslar, Ovoz yozish), yozuv yuklashdan oldin MP3 qilinadi (`cleanVoice`), shunda Android'da yozilgani iPhone'da ham eshitiladi. Ikkalasi bo'lmasa, ilova ovoz yo'qligini aytadi. **Qur'on oyatlariga sun'iy ovoz qo'ymang**: ularni faqat o'qituvchi yozadi. Sun'iy ovoz faqat alifbo bo'limi uchun `scripts/voice.py` bilan yaratilgan (Supertonic 3 modeli).

## Bot xabarlari

`lib/bot.ts`: `notify` bitta odamga, `broadcast` ko'pchilikka (`bot_log` bir xabarni bir odamga ikki marta yubormaydi). Tugma manzili `/?open=...`, uni `App.tsx` dagi `startRoute` ochadi: `lesson-ID`, `homework-ID`, `homework` (tekshirish), `review`, `pay`, `payments`, `questions-ID` (ustozga savol), `ask-DARS_ID` (dars ostidagi javob).

- O'qituvchilarga: savol kelsa (javobni shu xabarga yozadi yoki aytadi), vazifa yoki to'lov cheki kelsa, yangi odam ruxsat so'rasa (ikki tugma bilan).
- O'quvchilarga: dars birinchi marta e'lon qilinsa (`lessons.announced`) va chiqqan darsning vazifasi o'zgarsa. Kimga borishini `audience` (`lib/access.ts`) hal qiladi.
- O'quvchiga: savoliga javob kelsa, vazifasi yoki cheki tekshirilsa, taklif qilgan do'sti birinchi darsini tugatsa.
- Kunlik eslatma: `app/api/cron/daily`, vaqti `vercel.json` da (UTC). Hobby tarifida Vercel uni belgilangan soatning istalgan daqiqasida chaqiradi. Vercel "Cron Jobs" o'rniga "Schedules" ni tavsiya qiladi, u 2026-yil dekabrda hali beta edi.

Har kim xabarlarni Profilda o'chira oladi (`users.notify`), botni bloklagan bo'lsa `users.bot_blocked` belgilanadi.

## Kompyuterda ishga tushirish

Postgres kerak: `DATABASE_URL=... npm run db`, keyin `DATABASE_URL=... TELEGRAM_BOT_TOKEN=... ADMIN_USERNAMES=... npm run dev`. Ilova faqat Telegram `initData` bilan ochiladi; sinovda imzolangan `window.Telegram.WebApp` soxtalashtiriladi, `TELEGRAM_API` bilan soxta Telegram serveri ko'rsatiladi.
