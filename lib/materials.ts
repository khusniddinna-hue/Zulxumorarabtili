/** Darsga biriktiriladigan fayllar. Turi ro‘yxatda yo‘q fayl (masalan, HTML yoki dastur) qabul qilinmaydi.
 *  Ro‘yxat yoki hajm o‘zgarsa, Supabase’dagi "materials" bucket’ini ham yangilang (db/supabase-materials.sql). */
export const MATERIALS: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  txt: "text/plain",
  jpg: "image/jpeg",
  png: "image/png",
};
export const MAX_MATERIAL = 20 * 1024 * 1024;
export const MAX_MATERIALS = 10; // bitta darsda
export const MATERIAL_ACCEPT = [...Object.values(MATERIALS), ...Object.keys(MATERIALS).map((e) => `.${e}`), ".jpeg"].join(",");

/** Fayl turi: nomidagi kengaytmadan, u bo‘lmasa brauzer aytgan turdan. */
export function materialExt(name: string, mime = "") {
  const ext = name.match(/\.(\w+)$/)?.[1].toLowerCase().replace("jpeg", "jpg");
  if (ext && Object.hasOwn(MATERIALS, ext)) return ext;
  return ext ? undefined : Object.keys(MATERIALS).find((e) => MATERIALS[e] === mime);
}

/** Brauzerning o‘zi ko‘rsata (listeningni o‘ynata) oladigan turlar. Qolganlari (Word, Excel...) yuklab olinadi. */
export const viewable = (key: string) => /\.(pdf|jpg|png|mp3|m4a|aac|ogg|wav)$/.test(key);

export const sizeText = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
