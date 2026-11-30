// ----------------------------------------------------------------------------
// BUVİSAN — PERİYODİK BAKIM FORMU VERİSİ 📋
// ----------------------------------------------------------------------------
//  TEK YERDEN EŞLEME: veritabanı satırı (bakim_form + bakim_form_madde) veya
//  müşteri portalı RPC json'u → BakimFormuVeri (ekran önizlemesi + PDF girdisi).
//
//    • bakimFormHtmlVerisi(kayit, sablon) → BakimFormuVeri
//    • bakimFormuHtmlMetni(kayit, sablon) → A4 HTML (SADECE ekran önizlemesi)
//
//  KULLANAN EKRANLAR
//    1) Personel doldurma  → components/BakimFormuEkrani
//    2) Admin listesi      → app/admin/bakim-formlari ("PERİYODİK FORMLAR")
//    3) Müşteri portalı    → components/MusteriPortaliV4 (BAKIM FORMLARIM)
//
//  PDF: html2canvas / yazdirVeyaPaylas YOLU YOK. Ekranlar veriyi burada
//  hazırlar ve `lib/bakimFormuPdf.ts::bakimFormuPdfIndir(veri)` çağırır
//  (vektörel jsPDF, A4 tek sayfa, Roboto gömülü).
//
//  ⚠️ Tutar / prim / KDV YOK — bu formlarda para alanı basılmaz.
//  ⚠️ lib/bakimFormuHtml.ts imzası DEĞİŞMEZ; burada sadece veri hazırlanır.
//  ⚠️ A4 tek sayfa düzeni bozulmasın diye ek alanlar `firmaEk` (opsiyonel) ile
//     basılır — sabit künye listesi yazılmaz, şablonun `alanlar` jsonb'si esastır.
// ----------------------------------------------------------------------------

import { bakimFormuHtml, type BakimFormuVeri } from "@/lib/bakimFormuHtml";

/** Görünen metin (obje/dizi gelirse boş — PDF'e [object Object] basılmasın) */
const metin = (v: unknown): string => {
  if (v === null || v === undefined) return "";
  if (typeof v === "object") return "";
  return String(v).trim();
};

/** jsonb → nesne (string gelirse de çözülür) */
const nesne = (v: unknown): Record<string, unknown> => {
  try {
    if (!v) return {};
    if (typeof v === "object" && !Array.isArray(v)) return v as Record<string, unknown>;
    if (typeof v === "string") {
      const j = JSON.parse(v);
      return j && typeof j === "object" && !Array.isArray(j) ? (j as Record<string, unknown>) : {};
    }
    return {};
  } catch {
    return {};
  }
};

// ─────────────────────────────────────────────────────────────────────────────
//  KÜNYE ALAN ADI GERİYE UYUMLULUĞU (SQL 215)
//    Eski şablonlarda doldurulmuş formlarda eski anahtarlar kalabilir
//    (migration henüz çalışmamış / eski kayıt). GÖSTERİMDE yeni etiketin
//    altında görünsün: eski anahtar → yeni etiket ALIAS'ı eklenir.
//    • Eski anahtar SİLİNMEZ → 215 öncesi eski şablon da bozulmaz.
//    • Yeni anahtar doluysa o kazanır (migration sonrası veri esas).
//    • Kaldırılan MOTOR gösterilmez (yeni şablonda alan yok); KW değeri ise
//      KALDIRMA MOTOR KW henüz boşsa oraya taşınır (SQL 215 ile aynı kural).
// ─────────────────────────────────────────────────────────────────────────────
const KUNYE_ESKI_ADLAR: Record<string, string> = {
  "KALDIRMA GRUBU": "KALDIRMA MOTOR KW",
  "KEDİ YÜRÜTME GRUBU": "KEDİ YÜRÜTME MOTOR KW",
  "KÖPRÜ YÜRÜTME GRUBU": "KÖPRÜ YÜRÜTME MOTOR KW",
  "REDÜKTÖR GRUBU": "REDÜKTÖR KW",
  KW: "KALDIRMA MOTOR KW",
};

function kunyeGeriUyumlu(v: unknown): Record<string, unknown> {
  const k = nesne(v);
  const sonuc: Record<string, unknown> = { ...k };
  for (const [eski, yeni] of Object.entries(KUNYE_ESKI_ADLAR)) {
    const mevcut = sonuc[yeni];
    if ((mevcut === undefined || mevcut === null || mevcut === "") && k[eski] !== undefined) {
      sonuc[yeni] = k[eski];
    }
  }
  return sonuc;
}

/**
 * Tarihi 'YYYY-MM-DD' biçimine getirir (input[type=date] ve karşılaştırma için).
 * '27.11.2026' → '2026-11-27' · '2026-11-27T10:00' → '2026-11-27' · anlaşılmazsa "".
 */
export function bakimTarihIso(v: unknown): string {
  const s = metin(v);
  if (!s) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const n = s.match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})/);
  if (n) return `${n[3]}-${n[2].padStart(2, "0")}-${n[1].padStart(2, "0")}`;
  return "";
}

/** 'HH:MM' (veya 'HH:MM:SS') → 'HH:MM' */
export function bakimSaat(v: unknown): string {
  const s = metin(v);
  const n = s.match(/^(\d{1,2}):(\d{2})/);
  return n ? `${n[1].padStart(2, "0")}:${n[2]}` : s;
}

/**
 * DB satırı (veya RPC json'u) → bakimFormuHtml() girdisi.
 * Şablon nesnesi verilmezse kaydın kendi `alanlar` / `sablon_ad` / `sablon_kod`
 * alanları kullanılır (müşteri portalı böyle çalışır).
 */
export function bakimFormHtmlVerisi(kayit: any = {}, sablon?: any | null): BakimFormuVeri {
  const f: any = kayit || {};
  const s: any = sablon || {};

  const alanlar =
    Array.isArray(s.alanlar) && s.alanlar.length > 0
      ? s.alanlar
      : Array.isArray(f.alanlar) && f.alanlar.length > 0
        ? f.alanlar
        : undefined;

  const maddeler = (Array.isArray(f.maddeler) ? f.maddeler : []).map((m: any, i: number) => {
    const sonuc = metin(m?.sonuc).toLowerCase();
    return {
      grup: metin(m?.grup) || "KONTROL MADDELERİ",
      sira: Number(m?.sira) || i + 1,
      madde: metin(m?.madde),
      sonuc: sonuc === "onay" ? ("onay" as const) : sonuc === "ret" ? ("ret" as const) : null,
      notu: metin(m?.notu) || metin(m?.madde_notu),
    };
  });

  const makine = metin(f.makine);

  return {
    sablonKod: metin(f.sablon_kod) || metin(s.kod),
    formAdi: metin(s.ad) || metin(f.sablon_ad) || metin(f.form_adi),
    // MARKASI / KODU kutuları elle doldurulacak (AI formunda boş bırakılabilir)
    markasi: metin(f.markasi),
    kodu: metin(f.kodu),
    seri: metin(f.seri),
    kontrolTarihi:
      bakimTarihIso(f.kontrol_tarihi) || bakimTarihIso(f.tarih_iso) || metin(f.tarih),
    kontrolSaati: bakimSaat(f.kontrol_saati) || bakimSaat(f.saat),
    musteri: metin(f.musteri),
    musteriTelefon: metin(f.musteri_telefon),
    makine,
    firmaBilgileri: metin(f.firma_bilgileri),
    // Makine bilgisi formun altına ek satır olarak basılır (sabit künye listesi yok)
    firmaEk: makine ? [{ etiket: "MAKİNE", deger: makine }] : [],
    alanlar,
    kunye: kunyeGeriUyumlu(f.kunye),
    maddeler,
    notlar: metin(f.notlar),
    kontrolEdenAd: metin(f.kontrol_eden_ad) || metin(f.personel),
    // ✍️ İmzalar: dataURL PNG (max 600×200) veya elle yazılmış ad — HTML ikisini de basar.
    //    Kolonlar `text` (base64); boşsa "" → PDF kesikli boş satır basar.
    kontrolEdenImza: metin(f.kontrol_eden_imza),
    firmaGorevlisiAd: metin(f.firma_gorevlisi_ad),
    firmaGorevlisiImza: metin(f.firma_gorevlisi_imza),
    durum: metin(f.durum),
  };
}

/** Form → A4 HTML (SADECE ekran önizlemesi — PDF için bakimFormuPdfIndir) */
export function bakimFormuHtmlMetni(kayit: any, sablon?: any | null): string {
  return bakimFormuHtml(bakimFormHtmlVerisi(kayit, sablon));
}

// ⚠️ PDF üretimi burada DEĞİL: `lib/bakimFormuPdf.ts` (vektörel jsPDF, tek sayfa).
//    Ekranlar: bakimFormuPdfIndir(bakimFormHtmlVerisi(kayit, sablon), secenek).
