"""Boshlang'ich darslar uchun sun'iy arabcha ovoz: public/voice/*.mp3 va lib/voice.json.

Har bir yozuv nutqni taniydigan dastur (Whisper) bilan qayta tinglab tekshiriladi. Eng aniq variant olinadi,
yetarlicha aniq chiqmagani tashlab yuboriladi: noto'g'ri talaffuzdan ko'ra ovoz yo'qligi yaxshi.
Kerak: pip install sherpa-onnx==1.13.8 numpy, ffmpeg, k2-fsa/sherpa-onnx relizlaridagi "supertonic-3" va "whisper-small".
Ishlatish: node scripts/voice-texts.ts > texts.json && python3 scripts/voice.py SUPERTONIC WHISPER texts.json [bo'lak/jami]
"""
import difflib, hashlib, json, os, re, subprocess, sys, unicodedata
import numpy as np
import sherpa_onnx as so

tts_dir, asr_dir, texts_file = sys.argv[1:4]
part, parts = map(int, (sys.argv[4] if len(sys.argv) > 4 else "0/1").split("/"))
f = lambda name: os.path.join(tts_dir, name)
tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=2, supertonic=so.OfflineTtsSupertonicModelConfig(
    duration_predictor=f("duration_predictor.int8.onnx"), text_encoder=f("text_encoder.int8.onnx"), vector_estimator=f("vector_estimator.int8.onnx"),
    vocoder=f("vocoder.int8.onnx"), tts_json=f("tts.json"), unicode_indexer=f("unicode_indexer.bin"), voice_style=f("voice.bin")))))
w = lambda name: os.path.join(asr_dir, name)
asr = so.OfflineRecognizer.from_whisper(encoder=w("small-encoder.int8.onnx"), decoder=w("small-decoder.int8.onnx"), tokens=w("small-tokens.txt"), language="ar", num_threads=2)


def bare(s):
    s = "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c))
    return re.sub("[^ء-ي]", "", re.sub("[أإآٱ]", "ا", s).replace("ة", "ه").replace("ى", "ي").replace("اا", "ا"))


def hear(x, rate):
    x = np.interp(np.arange(0, len(x), rate / 16000), np.arange(len(x)), x)
    s = asr.create_stream()
    s.accept_waveform(16000, np.concatenate([np.zeros(8000), x, np.zeros(8000)]).astype("float32"))
    asr.decode_stream(s)
    return s.result.text


index = {}
for text in json.load(open(texts_file, encoding="utf8"))[part::parts]:
    if len(bare(text)) < 3:  # alohida bo'g'inlarni model ishonchli ayta olmaydi
        continue
    best = (0, None, 0, "")
    for sid in (5, 0, 5, 7):
        c = so.GenerationConfig()
        c.sid, c.speed, c.num_steps, c.extra = sid, 0.85, 12, {"lang": "ar"}
        g = tts.generate(text + ".", c)
        x = np.array(g.samples)
        heard = hear(x, g.sample_rate)
        score = difflib.SequenceMatcher(None, bare(text), bare(heard)).ratio()
        if score > best[0]:
            best = (score, x, g.sample_rate, heard)
        if score > 0.95:
            break
    ok = best[0] >= 0.8
    print(f"{best[0]:.2f} {'+' if ok else '-'} {text} | {best[3]}", flush=True)
    if not ok:
        continue
    name = hashlib.sha1(text.encode()).hexdigest()[:12]
    index[text] = name
    pcm = (np.clip(best[1], -1, 1) * 32767).astype("<i2").tobytes()
    trim = "silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.08"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(best[2]), "-ac", "1", "-i", "-", "-af",
                    f"{trim},areverse,{trim},areverse,loudnorm=I=-18:TP=-2", "-ar", "24000", "-b:a", "48k", f"public/voice/{name}.mp3"], input=pcm, check=True)
json.dump(index, open(f"lib/voice.{part}.json" if parts > 1 else "lib/voice.json", "w", encoding="utf8"), ensure_ascii=False, indent=0, sort_keys=True)
