// Boshlang'ich darslar. So'z: [arabcha, o'qilishi, tarjima, misol, misol o'qilishi, misol tarjimasi]
// Savol: [matn, variantlar, to'g'ri variant raqami (0 dan), izoh]
// O'qilishi: ā ī ū cho'ziq; ḥ ṣ ḍ ṭ ẓ = ح ص ض ط ظ; th = ث; dh = ذ; x = خ; g‘ = غ; ‘ = ع; ’ = hamza.
export const units = [
  {
    title: "Arab alifbosi", arabic: "اَلْحُرُوف",
    lessons: [
      {
        title: "Birinchi harflar", arabic: "ب", summary: "O'ngdan chapga yozish, harakatlar va alif, bā, tā, thā",
        body: `Arab yozuvi **o'ngdan chapga** o'qiladi. Alifboda 28 ta harf bor, katta va kichik harf farqi yo'q. Harflar bir-biriga ulanib yoziladi, shuning uchun har bir harfning so'z boshida, o'rtasida va oxirida shakli biroz o'zgaradi.

## Bugungi harflar
@ ا ب ت ث

- **Alif** o'zidan keyingi harfga ulanmaydi. U ko'pincha cho'ziq **ā** tovushini bildiradi.
- **Bā, tā, thā** bir xil shaklda, faqat nuqtasi farq qiladi: ب pastda bitta, ت ustida ikkita, ث ustida uchta.
- **Thā** tovushini aytish uchun til uchini tishlar orasiga qo'ying (inglizcha "think" so'zidagi kabi).

## Harakatlar
Qisqa unlilar harf emas, harfning ustiga yoki ostiga qo'yiladigan belgi bilan yoziladi.
بَ | ba | fatha: ustida, "a"
بِ | bi | kasra: ostida, "i"
بُ | bu | damma: ustida, "u"

## Cho'ziq a
Fathadan keyin alif kelsa, "a" ikki barobar cho'ziladi.
بَا | bā | cho'ziq "ā"
تَا | tā | cho'ziq "ā"`,
        homework: "ا ب ت ث harflarini daftaringizga 5 martadan yozing va rasmga olib yuboring.",
        words: [
          ["أَب", "ab", "ota", "هٰذَا أَبِي.", "Hādhā abī.", "Bu mening otam."],
          ["أُمّ", "umm", "ona", "هٰذِهِ أُمِّي.", "Hādhihi ummī.", "Bu mening onam."],
          ["بَاب", "bāb", "eshik", "اَلْبَابُ كَبِير.", "Al-bābu kabīr.", "Eshik katta."],
          ["بَيْت", "bayt", "uy", "هٰذَا بَيْتِي.", "Hādhā baytī.", "Bu mening uyim."],
          ["تُفَّاح", "tuffāḥ", "olma", "أُحِبُّ التُّفَّاح.", "Uḥibbu t-tuffāḥ.", "Men olmani yaxshi ko'raman."],
          ["تَمْر", "tamr", "xurmo", "اَلتَّمْرُ حُلْو.", "At-tamru ḥulw.", "Xurmo shirin."],
          ["ثَلْج", "thalj", "qor, muz", "اَلثَّلْجُ بَارِد.", "Ath-thalju bārid.", "Qor sovuq."],
          ["ثَوْب", "thawb", "kiyim", "ثَوْبٌ جَدِيد", "thawbun jadīd", "yangi kiyim"],
        ],
        questions: [
          ["Arab yozuvi qaysi tomonga o'qiladi?", ["Chapdan o'ngga", "O'ngdan chapga", "Yuqoridan pastga", "Farqi yo'q"], 1, "Arabcha har doim o'ngdan chapga o'qiladi."],
          ["Qaysi harfning ustida uchta nuqta bor?", ["ب", "ت", "ث", "ا"], 2, "ث (thā’): ustida uchta nuqta."],
          ["بِ qanday o'qiladi?", ["ba", "bu", "bā", "bi"], 3, "Kasra harf ostiga qo'yiladi va \"i\" deb o'qiladi."],
        ],
      },
      {
        title: "Jīmdan dhālgacha", arabic: "ج", summary: "Uch xil bo'g'iz va til tovushi: ج ح خ, hamda د ذ",
        body: `Bu darsda bir-biriga o'xshash ikki guruh harf bor. Ularni nuqtasidan ajratamiz.

## Bugungi harflar
@ ج ح خ د ذ

- **Jīm** ج: ichida bitta nuqta, "j" kabi.
- **Ḥā’** ح: nuqtasiz. Bo'g'iz o'rtasidan chiqadigan yumshoq, shivirlagan "h". Oynaga bug' puflagandek ayting.
- **Xā’** خ: ustida nuqta, o'zbekcha "x" kabi.
- **Dāl va dhāl** keyingi harfga ulanmaydi. Dhāl uchun til uchini tishlar orasiga qo'yib, jarangli ayting.

## Solishtiring
حَ | ḥa | yumshoq bo'g'iz tovushi
خَ | xa | qattiqroq "x"
دَ | da | oddiy "d"
ذَ | dha | til tishlar orasida

## Sukun
Harf ustidagi kichik doiracha **sukun** deyiladi. U harfdan keyin unli yo'qligini bildiradi.
خُبْز | xubz | non: ب ustida sukun bor`,
        homework: "حَ va خَ bo'g'inlarini, keyin حَلِيب va خُبْز so'zlarini 3 martadan aytib, ovozingizni yozib yuboring.",
        words: [
          ["جَمَل", "jamal", "tuya", "اَلْجَمَلُ كَبِير.", "Al-jamalu kabīr.", "Tuya katta."],
          ["جَبَل", "jabal", "tog'", "جَبَلٌ كَبِير", "jabalun kabīr", "katta tog'"],
          ["حَلِيب", "ḥalīb", "sut", "أَشْرَبُ الْحَلِيب.", "Ashrabu l-ḥalīb.", "Men sut ichaman."],
          ["حِصَان", "ḥiṣān", "ot (hayvon)", "اَلْحِصَانُ سَرِيع.", "Al-ḥiṣānu sarī‘.", "Ot tez yuradi."],
          ["خُبْز", "xubz", "non", "آكُلُ الْخُبْز.", "Ākulu l-xubz.", "Men non yeyman."],
          ["دَرْس", "dars", "dars", "اَلدَّرْسُ سَهْل.", "Ad-darsu sahl.", "Dars oson."],
          ["ذَهَب", "dhahab", "oltin", "خَاتَمٌ مِنْ ذَهَب", "xātamun min dhahab", "oltin uzuk"],
        ],
        questions: [
          ["Qaysi harf nuqtasiz?", ["ج", "خ", "ذ", "ح"], 3, "ح (ḥā’) nuqtasiz yoziladi."],
          ["Sukun nimani bildiradi?", ["Harfdan keyin unli yo'qligini", "\"u\" unlisini", "Harf ikkilanganini", "Cho'ziq unlini"], 0, "Sukunli harf unlisiz o'qiladi: xubz."],
          ["Qaysi harf keyingi harfga ulanmaydi?", ["ج", "د", "خ", "ح"], 1, "د va ذ o'zidan keyingi harfga ulanmaydi."],
        ],
      },
      {
        title: "Rādan shīngacha", arabic: "س", summary: "ر ز س ش harflari va tashdid belgisi",
        body: `Bu to'rtta harfning tovushi o'zbek tilida ham bor, shuning uchun talaffuzi oson.

## Bugungi harflar
@ ر ز س ش

- **Rā’ va zāy** keyingi harfga ulanmaydi. Farqi bitta nuqtada.
- **Sīn va shīn** uchta tishchali. Shīnning ustida uchta nuqta bor.

## Tashdid
Harf ustidagi kichik "tishcha" belgisi (ّ) **tashdid** deyiladi. U harfni ikki marta, ushlab turib o'qishni bildiradi.
سَيَّارَة | sayyāra | mashina: "y" ikki marta
أُمّ | umm | ona: "m" ikki marta

## Quyosh harflari
**Al-** qo'shimchasi so'zni aniq qiladi. Undan keyin ر ز س ش ت ث د ذ kabi "quyosh harfi" kelsa, "l" o'qilmaydi va o'sha harf ikkilanadi.
اَلشَّمْس | ash-shams | quyosh ("al-shams" emas)
اَلْقَمَر | al-qamar | oy: bu yerda "l" o'qiladi`,
        homework: "سَمَك , شَمْس va رَجُل so'zlarini harakatlari bilan 3 martadan yozib, rasmga olib yuboring.",
        words: [
          ["رَجُل", "rajul", "erkak kishi", "هٰذَا رَجُل.", "Hādhā rajul.", "Bu erkak kishi."],
          ["رَأْس", "ra’s", "bosh", "رَأْسٌ كَبِير", "ra’sun kabīr", "katta bosh"],
          ["زَهْرَة", "zahra", "gul", "زَهْرَةٌ جَمِيلَة", "zahratun jamīla", "chiroyli gul"],
          ["زَيْت", "zayt", "yog'", "زَيْتُ الزَّيْتُون", "zaytu z-zaytūn", "zaytun yog'i"],
          ["سَمَك", "samak", "baliq", "اَلسَّمَكُ لَذِيذ.", "As-samaku ladhīdh.", "Baliq mazali."],
          ["سَيَّارَة", "sayyāra", "mashina", "هٰذِهِ سَيَّارَتِي.", "Hādhihi sayyāratī.", "Bu mening mashinam."],
          ["شَمْس", "shams", "quyosh", "اَلشَّمْسُ حَارَّة.", "Ash-shamsu ḥārra.", "Quyosh issiq."],
          ["شَاي", "shāy", "choy", "أَشْرَبُ الشَّاي.", "Ashrabu sh-shāy.", "Men choy ichaman."],
        ],
        questions: [
          ["Tashdid nimani bildiradi?", ["Unli yo'qligini", "Cho'ziq \"a\" ni", "Harf ikki marta o'qilishini", "Savolni"], 2, "Tashdidli harf ikkilanadi: sayyāra."],
          ["اَلشَّمْس qanday o'qiladi?", ["ash-shams", "al-shams", "a-shams", "shams"], 0, "ش quyosh harfi, shuning uchun \"l\" o'qilmaydi."],
          ["ر va ز nimasi bilan farq qiladi?", ["Uzunligi", "Nuqtasi", "Harakati", "Farqi yo'q"], 1, "ز ustida bitta nuqta bor."],
        ],
      },
      {
        title: "To'rtta qalin harf", arabic: "ص", summary: "ص ض ط ظ: til orqasini ko'tarib aytiladigan tovushlar",
        body: `Bu harflar **qalin** (yo'g'on) aytiladi: tilning orqa qismi tanglayga ko'tariladi, ovoz og'iz to'lib chiqadi. Yonidagi "a" ham "o" ga yaqin eshitiladi.

## Bugungi harflar
@ ص ض ط ظ

## Ingichka va qalin juftliklar
Avval birinchisini, keyin ikkinchisini ayting va farqini eshiting.
سَ | sa | ingichka "s"
صَ | ṣa | qalin "s"
تَ | ta | ingichka "t"
طَ | ṭa | qalin "t"
دَ | da | ingichka "d"
ضَ | ḍa | qalin "d"

## Nega muhim?
Bitta harf almashsa, so'z ma'nosi o'zgaradi.
تِين | tīn | anjir
طِين | ṭīn | loy`,
        homework: "تِين va طِين so'zlarini navbat bilan 5 martadan aytib, ovozingizni yozib yuboring. Farqi eshitilsin.",
        words: [
          ["صَدِيق", "ṣadīq", "do'st", "هٰذَا صَدِيقِي.", "Hādhā ṣadīqī.", "Bu mening do'stim."],
          ["صَبَاح", "ṣabāḥ", "tong, ertalab", "صَبَاحٌ جَمِيل", "ṣabāḥun jamīl", "chiroyli tong"],
          ["ضَيْف", "ḍayf", "mehmon", "اَلضَّيْفُ فِي الْبَيْت.", "Aḍ-ḍayfu fi l-bayt.", "Mehmon uyda."],
          ["ضَوْء", "ḍaw’", "yorug'lik", "ضَوْءُ الْقَمَر", "ḍaw’u l-qamar", "oy yorug'i"],
          ["طَالِب", "ṭālib", "talaba, o'quvchi", "أَنَا طَالِب.", "Anā ṭālib.", "Men talabaman."],
          ["طَعَام", "ṭa‘ām", "ovqat", "اَلطَّعَامُ لَذِيذ.", "Aṭ-ṭa‘āmu ladhīdh.", "Ovqat mazali."],
          ["ظُهْر", "ẓuhr", "peshin", "صَلَاةُ الظُّهْر", "ṣalātu ẓ-ẓuhr", "peshin namozi"],
          ["ظَرْف", "ẓarf", "konvert", "اَلرِّسَالَةُ فِي الظَّرْف.", "Ar-risālatu fi ẓ-ẓarf.", "Xat konvertda."],
        ],
        questions: [
          ["Qaysi harf qalin aytiladi?", ["س", "ت", "ط", "د"], 2, "ص ض ط ظ qalin harflardir."],
          ["طِين nimani anglatadi?", ["Anjir", "Loy", "Ovqat", "Mehmon"], 1, "طِين (ṭīn): loy. تِين (tīn): anjir."],
          ["ص va ض nimasi bilan farq qiladi?", ["ض ustida nuqta bor", "ص ostida nuqta bor", "ض ulanmaydi", "Farqi yo'q"], 0, "ض ustida bitta nuqta bor."],
        ],
      },
      {
        title: "‘Ayndan kāfgacha", arabic: "ع", summary: "Bo'g'iz tovushi ع va غ ف ق ك harflari",
        body: `Bu darsda arab tilining eng mashhur tovushi, **‘ayn** bor. O'zbekchada unga o'xshash tovush yo'q, shoshilmasdan mashq qiling.

## Bugungi harflar
@ ع غ ف ق ك

- **‘Ayn** ع: bo'g'iz o'rtasini siqib, "a" deb ko'ring. O'qilishida **‘** belgisi bilan yozamiz.
- **G‘ayn** غ: o'zbekcha "g'" kabi.
- **Fā’** ف ustida bitta, **qāf** ق ustida ikkita nuqta.
- **Qāf** o'zbekcha "q", **kāf** "k" kabi.

## Ehtiyot bo'ling: q va k
قَلْب | qalb | yurak
كَلْب | kalb | it

## Hamza
Hamza (ء) ovozni bir lahza to'xtatishni bildiradi. U alohida yoki أ إ ؤ ئ ko'rinishida yoziladi. O'qilishida **’** belgisi qo'yamiz.
مَاء | mā’ | suv: oxirida ovoz keskin uziladi`,
        homework: "قَلْب va كَلْب so'zlarini, keyin عَسَل so'zini 3 martadan aytib, ovozingizni yozib yuboring.",
        words: [
          ["عَيْن", "‘ayn", "ko'z", "عَيْنٌ جَمِيلَة", "‘aynun jamīla", "chiroyli ko'z"],
          ["عَسَل", "‘asal", "asal", "اَلْعَسَلُ حُلْو.", "Al-‘asalu ḥulw.", "Asal shirin."],
          ["غُرْفَة", "g‘urfa", "xona", "غُرْفَتِي كَبِيرَة.", "G‘urfatī kabīra.", "Xonam katta."],
          ["فِيل", "fīl", "fil", "اَلْفِيلُ كَبِير.", "Al-fīlu kabīr.", "Fil katta."],
          ["قَلَم", "qalam", "qalam, ruchka", "هٰذَا قَلَمِي.", "Hādhā qalamī.", "Bu mening qalamim."],
          ["قَلْب", "qalb", "yurak", "قَلْبٌ كَبِير", "qalbun kabīr", "katta yurak"],
          ["كِتَاب", "kitāb", "kitob", "أَقْرَأُ الْكِتَاب.", "Aqra’u l-kitāb.", "Men kitob o'qiyapman."],
          ["كَلْب", "kalb", "it", "كَلْبٌ صَغِير", "kalbun ṣag‘īr", "kichkina it"],
        ],
        questions: [
          ["\"Yurak\" qaysi biri?", ["كَلْب", "قَلْب", "قَلَم", "كِتَاب"], 1, "قَلْب (qalb): yurak. كَلْب (kalb): it."],
          ["ق ustida nechta nuqta bor?", ["Bitta", "Uchta", "Nuqtasiz", "Ikkita"], 3, "ف bitta, ق ikkita nuqtali."],
          ["O'qilishidagi ‘ belgisi qaysi harfni bildiradi?", ["ع", "غ", "ء", "ق"], 0, "‘ belgisi ع (‘ayn) harfini bildiradi."],
        ],
      },
      {
        title: "Oxirgi harflar", arabic: "م", summary: "ل م ن ه و ي, cho'ziq unlilar va tanvin",
        body: `Mana, alifbo tugadi! Bu darsdan keyin harakatli arabcha so'zlarni o'qiy olasiz.

## Bugungi harflar
@ ل م ن ه و ي

- **Lām va alif** qo'shilsa, maxsus shaklda yoziladi: لا (lā).
- **Wāw** keyingi harfga ulanmaydi. Lablarni dumaloq qilib "w" deb ayting.
- **Hā’** ه oddiy "h", bo'g'iz tovushi ح bilan adashtirmang.

## Uchta cho'ziq unli
نَا | nā | fatha + alif
نِي | nī | kasra + yā’
نُو | nū | damma + wāw

## Tanvin
So'z oxirida harakat ikkita bo'lsa, "n" qo'shib o'qiladi. Gap oxirida to'xtaganda bu "n" odatda aytilmaydi.
كِتَابٌ | kitābun | ikkita damma: "un"
كِتَابًا | kitāban | ikkita fatha: "an"
كِتَابٍ | kitābin | ikkita kasra: "in"

## Tā’ marbūṭa
So'z oxiridagi ة ko'pincha ayol jinsidagi so'zlarda uchraydi. To'xtaganda "a" kabi o'qiladi.
وَرْدَة | warda | atirgul`,
        homework: "28 ta harfning hammasini tartib bilan yozib, rasmga oling. Keyin harflar nomini aytib, ovozingizni ham yuboring.",
        words: [
          ["لَيْل", "layl", "tun", "اَللَّيْلُ طَوِيل.", "Al-laylu ṭawīl.", "Tun uzun."],
          ["مَاء", "mā’", "suv", "أَشْرَبُ الْمَاء.", "Ashrabu l-mā’.", "Men suv ichaman."],
          ["نَار", "nār", "olov", "اَلنَّارُ حَارَّة.", "An-nāru ḥārra.", "Olov issiq."],
          ["هِلَال", "hilāl", "yangi oy, hilol", "هِلَالُ رَمَضَان", "hilālu ramaḍān", "Ramazon hiloli"],
          ["وَلَد", "walad", "o'g'il bola", "هٰذَا وَلَد.", "Hādhā walad.", "Bu o'g'il bola."],
          ["وَرْدَة", "warda", "atirgul", "وَرْدَةٌ حَمْرَاء", "wardatun ḥamrā’", "qizil atirgul"],
          ["يَد", "yad", "qo'l", "يَدِي نَظِيفَة.", "Yadī naẓīfa.", "Qo'lim toza."],
        ],
        questions: [
          ["نُو qanday o'qiladi?", ["nā", "nī", "nū", "nun"], 2, "Damma + و cho'ziq \"ū\" beradi."],
          ["كِتَابٌ qanday o'qiladi?", ["kitābun", "kitāban", "kitābin", "kitābu"], 0, "Ikkita damma \"un\" deb o'qiladi."],
          ["لا qaysi harflardan tuzilgan?", ["ا va ب", "ل va م", "ن va ا", "ل va ا"], 3, "لا (lā): lām va alif birga."],
        ],
      },
    ],
  },
  {
    // Oyatlar bor: sun'iy ovoz qo'yilmaydi, faqat o'qituvchi yozadi (scripts/voice-texts.ts).
    title: "Qur'on o'qishga tayyorgarlik", arabic: "قِرَاءَة", voice: false,
    lessons: [
      {
        title: "Cho'zish va to'xtash", arabic: "مَدّ", summary: "Madd (cho'zish) va vaqf (to'xtash) qoidalari",
        body: `Qur'on o'qishda har bir unlining uzunligi muhim: qisqa unlini cho'zish yoki cho'ziqni qisqartirish ma'noni o'zgartirishi mumkin. Bu darslar qoidani tushuntiradi, talaffuzni esa **ustozingiz ovozidan** o'rganing.

## Tabiiy madd: 2 harakat
**Harakat** bu o'lchov: bitta qisqa unli aytiladigan vaqt. Cho'ziq unli ikki harakat cho'ziladi.
قَالَ | qāla | fatha + alif
قِيلَ | qīla | kasra + yā’
يَقُولُ | yaqūlu | damma + wāw

## Kichik alif
Ba'zi so'zlarda alif harf qatorida emas, tepada kichkina yoziladi. U ham cho'ziq "ā" o'qiladi.
ذٰلِكَ | dhālika | o'sha, ana shu

## Maddan keyin hamza
Bir so'z ichida cho'ziq unlidan keyin hamza (ء) kelsa, unli 4-5 harakat cho'ziladi.
جَاءَ | jā’a | keldi

## Vaqf: to'xtaganda
- Oxirgi qisqa unli aytilmaydi: **al-‘ālamīna** deb yozilgan so'z **al-‘ālamīn** deb tugaydi.
- Oxirgi **ة** "h" bo'ladi: **raḥmah**.
- Ikkita fatha (ً) cho'ziq "ā" bo'ladi: **‘alīman** so'zi **‘alīmā** deb tugaydi.`,
        homework: "قَالَ , قِيلَ , يَقُولُ va جَاءَ so'zlarini cho'ziqligiga e'tibor berib 3 martadan o'qing va ovozingizni yozib yuboring.",
        words: [
          ["قَالَ", "qāla", "dedi", "قَالَ رَبِّ", "qāla rabbi", "Dedi: ey Rabbim"],
          ["ذٰلِكَ", "dhālika", "o'sha, ana shu", "ذٰلِكَ الْكِتَابُ", "dhālika l-kitāb", "ana shu Kitob"],
          ["جَاءَ", "jā’a", "keldi", "إِذَا جَاءَ نَصْرُ اللَّهِ", "idhā jā’a naṣru llāh", "Allohning yordami kelganda"],
          ["سَمَاء", "samā’", "osmon", "اَللَّهُ نُورُ السَّمَاوَاتِ وَالْأَرْضِ", "Allāhu nūru s-samāwāti wa l-arḍ", "Alloh osmonlar va yerning nuridir"],
          ["أَرْض", "arḍ", "yer", "فِي الْأَرْضِ", "fi l-arḍ", "yerda"],
          ["نُور", "nūr", "nur, yorug'lik", "نُورٌ عَلَىٰ نُورٍ", "nūrun ‘alā nūr", "nur ustiga nur"],
          ["دِين", "dīn", "din; jazo", "يَوْمِ الدِّينِ", "yawmi d-dīn", "jazo (qiyomat) kuni"],
        ],
        questions: [
          ["Tabiiy madd necha harakat cho'ziladi?", ["1", "2", "5", "Cho'zilmaydi"], 1, "Oddiy cho'ziq unli 2 harakat cho'ziladi."],
          ["جَاءَ so'zida \"ā\" nega uzunroq cho'ziladi?", ["Undan keyin hamza kelgani uchun", "Tashdid bo'lgani uchun", "Sukun bo'lgani uchun", "So'z qisqa bo'lgani uchun"], 0, "Bir so'zda maddan keyin hamza kelsa, 4-5 harakat cho'ziladi."],
          ["To'xtaganda so'z oxiridagi ة qanday o'qiladi?", ["t", "n", "O'qilmaydi", "h"], 3, "رَحْمَة to'xtaganda raḥmah bo'ladi."],
        ],
      },
      {
        title: "Sukunli nūn va tanvin", arabic: "نْ", summary: "To'rt qoida: izhor, idg'om, iqlob, ixfo",
        body: `Sukunli **nūn** (نْ) yoki tanvindan keyin qaysi harf kelishiga qarab "n" to'rt xil o'qiladi.

## 1. Izhor: ochiq o'qish
Bo'g'iz harflari ء ه ع ح غ خ oldida "n" aniq aytiladi.
أَنْعَمْتَ | an‘amta | in'om qilding
مَنْ آمَنَ | man āmana | kim iymon keltirsa

## 2. Idg'om: qo'shib yuborish
ي ر م ل و ن harflari oldida "n" keyingi harfga singib ketadi. ي ن م و bo'lsa, burundan **g'unna** bilan aytiladi, ل va ر da g'unna yo'q.
مَنْ يَعْمَلْ | may ya‘mal | kim amal qilsa
مِنْ رَبِّهِمْ | mir rabbihim | Rabblaridan

## 3. Iqlob: almashtirish
ب oldida "n" tovushi "m" ga aylanadi va g'unna qilinadi.
مِنْ بَعْدِ | mim ba‘di | ...dan keyin

## 4. Ixfo: yashirish
Qolgan 15 harf oldida "n" to'liq aytilmaydi, burunda yashirilib, 2 harakat g'unna qilinadi.
مِنْ قَبْلِكَ | min qablika | sendan oldin

## Istisno
Nūn va keyingi harf bitta so'z ichida bo'lsa, idg'om qilinmaydi: دُنْيَا **dunyā**.`,
        homework: "Darsdagi 4 qoidaning har biridan bittadan misolni o'qib, ovozingizni yozib yuboring. Har misoldan oldin qoidaning nomini ayting.",
        words: [
          ["مَنْ", "man", "kim", "مَنْ يَعْمَلْ", "may ya‘mal", "kim amal qilsa"],
          ["مِنْ", "min", "...dan", "مِنْ رَبِّهِمْ", "mir rabbihim", "Rabblaridan"],
          ["أَنْعَمْتَ", "an‘amta", "in'om qilding", "أَنْعَمْتَ عَلَيْهِمْ", "an‘amta ‘alayhim", "ularga in'om qilding"],
          ["بَعْد", "ba‘d", "keyin", "مِنْ بَعْدِ", "mim ba‘di", "...dan keyin"],
          ["قَبْل", "qabl", "oldin", "مِنْ قَبْلِكَ", "min qablika", "sendan oldin"],
          ["أَنْزَلَ", "anzala", "nozil qildi", "أَنْزَلَ الْكِتَابَ", "anzala l-kitāb", "Kitobni nozil qildi"],
          ["دُنْيَا", "dunyā", "dunyo", "اَلْحَيَاةُ الدُّنْيَا", "al-ḥayātu d-dunyā", "dunyo hayoti"],
        ],
        questions: [
          ["مِنْ بَعْدِ da qaysi qoida bor?", ["Izhor", "Idg'om", "Iqlob", "Ixfo"], 2, "ب oldida \"n\" tovushi \"m\" ga aylanadi: iqlob."],
          ["Qaysi biri izhorga misol?", ["أَنْعَمْتَ", "مَنْ يَعْمَلْ", "مِنْ بَعْدِ", "مِنْ قَبْلِكَ"], 0, "ع bo'g'iz harfi, shuning uchun \"n\" aniq o'qiladi."],
          ["دُنْيَا da nega idg'om yo'q?", ["ي idg'om harfi emas", "So'z qisqa", "Tashdid bor", "Nūn va ي bitta so'z ichida"], 3, "Idg'om faqat ikki so'z oralig'ida bo'ladi."],
        ],
      },
      {
        title: "Qalqala va g'unna", arabic: "ق", summary: "Tebranib chiqadigan harflar, g'unna va Alloh lafzi",
        body: `## Qalqala
Quyidagi 5 harf sukunli bo'lsa yoki so'z oxirida to'xtalsa, tovush **sal tebranib** chiqadi. Unli qo'shib yubormang.
@ ق ط ب ج د
أَحَدْ | aḥad | to'xtaganda "d" tebranadi
صَبْر | ṣabr | "b" tebranadi

## G'unna
Tashdidli **نّ** va **مّ** burundan 2 harakat ushlab o'qiladi.
إِنَّ | inna | albatta
ثُمَّ | thumma | keyin

## Alloh lafzi
"Alloh" so'zidagi "l" oldingi harakatga qarab o'qiladi.
هُوَ اللَّهُ | huwa llāh | fatha yoki dammadan keyin qalin
بِسْمِ اللَّهِ | bismi llāh | kasradan keyin ingichka`,
        homework: "أَحَدْ , صَبْر , إِنَّ , ثُمَّ va بِسْمِ اللَّهِ ni qoidasiga rioya qilib o'qing va ovozingizni yozib yuboring.",
        words: [
          ["قُلْ", "qul", "ayt", "قُلْ أَعُوذُ بِرَبِّ النَّاسِ", "qul a‘ūdhu bi-rabbi n-nās", "Ayting: odamlar Rabbidan panoh so'rayman"],
          ["أَحَد", "aḥad", "bir, yagona", "قُلْ هُوَ اللَّهُ أَحَدٌ", "qul huwa llāhu aḥad", "Ayting: U Alloh yagonadir"],
          ["فَلَق", "falaq", "tong", "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ", "qul a‘ūdhu bi-rabbi l-falaq", "Ayting: tong Rabbidan panoh so'rayman"],
          ["نَاس", "nās", "odamlar", "مَلِكِ النَّاسِ", "maliki n-nās", "odamlarning Podshohi"],
          ["إِنَّ", "inna", "albatta", "إِنَّ اللَّهَ غَفُورٌ رَحِيمٌ", "inna llāha g‘afūrur raḥīm", "Albatta, Alloh kechirimli va rahmlidir"],
          ["ثُمَّ", "thumma", "keyin, so'ngra", "ثُمَّ كَلَّا", "thumma kallā", "so'ngra, yo'q!"],
          ["صَبْر", "ṣabr", "sabr", "بِالصَّبْرِ وَالصَّلَاةِ", "biṣ-ṣabri waṣ-ṣalāh", "sabr va namoz bilan"],
        ],
        questions: [
          ["Qaysi harf qalqala harfi emas?", ["ق", "د", "س", "ب"], 2, "Qalqala harflari: ق ط ب ج د."],
          ["إِنَّ da \"n\" qanday o'qiladi?", ["Burundan 2 harakat ushlab", "Tez va qisqa", "\"m\" kabi", "O'qilmaydi"], 0, "Tashdidli nūn g'unna bilan o'qiladi."],
          ["بِسْمِ اللَّهِ da Alloh lafzining \"l\" tovushi qanday?", ["Qalin", "Ingichka", "O'qilmaydi", "Tebranadi"], 1, "Oldin kasra kelgani uchun ingichka o'qiladi."],
        ],
      },
      {
        title: "Fotiha surasi so'zlari", arabic: "رَبّ", summary: "Qur'onda ko'p uchraydigan so'zlar va Fotiha mazmuni",
        body: `Fotiha surasidagi so'zlar Qur'onda qayta-qayta uchraydi. Ularni bilsangiz, o'qiyotganingizning ma'nosini anglay boshlaysiz. Tarjima o'rnida oyatlarning **mazmuni** berilgan.

## Boshlashdan oldin
أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ | A‘ūdhu billāhi mina sh-shayṭāni r-rajīm | Quvilgan shaytondan Alloh panohiga qochaman

## Fotiha
بِسْمِ اللَّهِ الرَّحْمٰنِ الرَّحِيمِ | Bismi llāhi r-raḥmāni r-raḥīm | Mehribon va rahmli Alloh nomi bilan
اَلْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ | Al-ḥamdu lillāhi rabbi l-‘ālamīn | Hamd olamlar Rabbi Allohga xosdir
اَلرَّحْمٰنِ الرَّحِيمِ | Ar-raḥmāni r-raḥīm | Mehribon va rahmli
مَالِكِ يَوْمِ الدِّينِ | Māliki yawmi d-dīn | Jazo kunining egasi
إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ | Iyyāka na‘budu wa iyyāka nasta‘īn | Faqat Senga ibodat qilamiz va faqat Sendan yordam so'raymiz
اِهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ | Ihdina ṣ-ṣirāṭa l-mustaqīm | Bizni to'g'ri yo'lga boshla
صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ | Ṣirāṭa lladhīna an‘amta ‘alayhim | In'om qilganlaring yo'liga
غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ | G‘ayri l-mag‘ḍūbi ‘alayhim wa la ḍ-ḍāllīn | G'azabga uchraganlar va adashganlar yo'liga emas`,
        homework: "Fotiha surasini shoshilmasdan, qoidalarga rioya qilib o'qing va ovozingizni yozib yuboring.",
        words: [
          ["رَبّ", "rabb", "Rabb, Parvardigor", "رَبِّ الْعَالَمِينَ", "rabbi l-‘ālamīn", "olamlar Rabbi"],
          ["حَمْد", "ḥamd", "hamd, maqtov", "اَلْحَمْدُ لِلَّهِ", "al-ḥamdu lillāh", "hamd Allohga xosdir"],
          ["رَحِيم", "raḥīm", "rahmli", "اَلرَّحْمٰنِ الرَّحِيمِ", "ar-raḥmāni r-raḥīm", "mehribon va rahmli"],
          ["يَوْم", "yawm", "kun", "مَالِكِ يَوْمِ الدِّينِ", "māliki yawmi d-dīn", "jazo kunining egasi"],
          ["نَعْبُدُ", "na‘budu", "ibodat qilamiz", "إِيَّاكَ نَعْبُدُ", "iyyāka na‘bud", "faqat Senga ibodat qilamiz"],
          ["صِرَاط", "ṣirāṭ", "yo'l", "اَلصِّرَاطَ الْمُسْتَقِيمَ", "aṣ-ṣirāṭa l-mustaqīm", "to'g'ri yo'l"],
          ["اَلَّذِينَ", "alladhīna", "o'shalar, ...ganlar", "اَلَّذِينَ آمَنُوا", "alladhīna āmanū", "iymon keltirganlar"],
          ["عَلَيْهِمْ", "‘alayhim", "ularga, ularning ustiga", "أَنْعَمْتَ عَلَيْهِمْ", "an‘amta ‘alayhim", "ularga in'om qilding"],
        ],
        questions: [
          ["رَبِّ الْعَالَمِينَ nimani anglatadi?", ["Jazo kunining egasi", "Olamlar Rabbi", "To'g'ri yo'l", "Mehribon va rahmli"], 1, "رَبّ Rabb, عَالَمِينَ olamlar."],
          ["\"Faqat Senga ibodat qilamiz\" qaysi biri?", ["اَلْحَمْدُ لِلَّهِ", "بِسْمِ اللَّهِ", "إِيَّاكَ نَعْبُدُ", "اَلصِّرَاطَ الْمُسْتَقِيمَ"], 2, "إِيَّاكَ faqat Senga, نَعْبُدُ ibodat qilamiz."],
          ["يَوْم nimani anglatadi?", ["Kun", "Yo'l", "Olam", "Kitob"], 0, "يَوْم (yawm): kun."],
        ],
      },
    ],
  },
];
