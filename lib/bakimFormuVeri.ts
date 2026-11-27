// ----------------------------------------------------------------------------
// BUVİSAN — PERİYODİK BAKIM FORMU VERİSİ 📋
// ----------------------------------------------------------------------------
//  TEK YERDEN EŞLEME: veritabanı satırı (bakim_form + bakim_form_madde) veya
//  müşteri portalı RPC json'u → bakimFormuHtml() girdisi.
//
//    • bakimFormHtmlVerisi(kayit, sablon) → BakimFormuVeri
//    • bakimFormuPdfIndir(kayit, sablon)  → gerçek PDF (olmazsa yazdır)
//
//  KULLANAN EKRANLAR
//    1) Personel doldurma  → app/personel/bakim-formu
//    2) Admin listesi      → app/admin/bakim-formlari ("PERİYODİK FORMLAR")
//    3) Müşteri portalı    → components/MusteriPortaliV4 (BAKIM FORMLARIM)
//
//  ⚠️ Tutar / prim / KDV YOK — bu formlarda para alanı basılmaz.
//  ⚠️ lib/bakimFormuHtml.ts imzası DEĞİŞMEZ; burada sadece veri hazırlanır.
//  ⚠️ A4 tek sayfa düzeni bozulmasın diye ek alanlar `firmaEk` (opsiyonel) ile
//     basılır — sabit künye listesi yazılmaz, şablonun `alanlar` jsonb'si esastır.
// ----------------------------------------------------------------------------

import { bakimFormuHtml, type BakimFormuVeri } from "@/lib/bakimFormuHtml";
import { yazdirVeyaPaylas } from "@/lib/yazdirPaylas";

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
    kunye: nesne(f.kunye),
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

/** Form → A4 HTML (admin önizlemesi, portal, PDF — hepsi aynı çıktı) */
export function bakimFormuHtmlMetni(kayit: any, sablon?: any | null): string {
  return bakimFormuHtml(bakimFormHtmlVerisi(kayit, sablon));
}

/** A4 formu → gerçek PDF (başarısızsa yazdırma penceresi) */
export async function bakimFormuPdfIndir(
  kayit: any,
  sablon?: any | null,
  secenek: { baslik?: string; dosyaAdi?: string } = {}
): Promise<"pdf" | "yazdir" | "hata"> {
  const veri = bakimFormHtmlVerisi(kayit, sablon);
  const html = bakimFormuHtml(veri);

  const gun = String(veri.kontrolTarihi || "").replace(/[^0-9]/g, "").slice(0, 8);
  const kisa = String((kayit && (kayit.id || kayit.form_id)) || "")
    .replace(/[^0-9A-Za-z]/g, "")
    .slice(0, 6)
    .toLowerCase();
  const dosyaAdi =
    secenek.dosyaAdi || ["bakim-formu", gun, kisa].filter(Boolean).join("-");

  return yazdirVeyaPaylas(html, {
    baslik:
      secenek.baslik ||
      ["Periyodik Bakım Formu", metin(veri.formAdi), metin(veri.seri)]
        .filter(Boolean)
        .join(" · "),
    dosyaAdi,
    // ⭐ Bakım formu: scale 3 PNG raster → A4'e tam sayfa (çizgi/yazı kayması yok).
    //    Diğer belgeler (teklif, servis formu...) varsayılan yolu kullanmaya devam eder.
    yuksekKalite: true,
  });
}
