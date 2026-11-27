// ----------------------------------------------------------------------------
// BUVİSAN — PERİYODİK BAKIM FORMU (A4 DİKEY) 📋
// ----------------------------------------------------------------------------
//  KAYNAK (tek doğruluk kaynağı): docs/periyodik-bakim-formlari.md
//    • VİNÇ PERİYODİK BAKIM FORMU              (4 grup / 32 madde)
//    • YÜK PLATFORMU PERİYODİK BAKIM FORMU     (6 grup / 32 madde)
//
//  NE BASAR?
//    1) Üst     : solda turuncu buvisan marka bloğu (tek <img>) · sağda firma künyesi
//    2) Şerit   : sarı (#F5C518) marka şeridi + SERİ / KONTROL TARİHİ kutuları
//    3) Başlık  : form adı + MARKASI / KODU
//    4) FİRMA BİLGİLERİ (geniş satır; forma özel ek alanlar: MAKİNE / ÜRETİCİ FİRMA)
//    5) Künye   : 4 satır (şablonun `alanlar` tanımı) — 4. satırda ONAY / RET kutuları
//    6) Maddeler: GRUP (dikey, rowspan) | KONTROL MADDESİ | ONAY | RET
//                 + maddenin altında personel notu (madde_notu, italik)
//    7) NOT     : geniş serbest metin kutusu
//    8) İmzalar : KONTROLLERİ YAPAN · FİRMA GÖREVLİSİ (AD/SOYAD + İMZA)
//                 imza dataURL ise <img> (max 52px), yoksa kesikli boş satır
//    9) Alt     : sarı iletişim kutusu (4 satır, servis@buvisan.com)
//                 + sağ altta 7px `SÜRÜM: 2026-11-27-V4` damgası
//                 (hangi build'in ürettiği PDF'ten anlaşılsın)
//
//  ⚠️ Bu formda HİÇ TUTAR / ÜCRET gösterilmez (para kolonu yok).
//  ⚠️ Saf HTML + CSS — Tailwind YOK; html2canvas + jsPDF ile uyumludur.
//  ⚠️ ÖLÇÜLER PX (mm/pt YOK): html2canvas `pt`/`mm` değerlerini px gibi
//     yorumlayıp font/padding ölçeğini bozuyordu → yazılar satır çizgisinin
//     üstüne biniyordu. Tüm ölçüler sabit px; sayfa 718px (≈190mm @96dpi).
//  ⚠️ V4 — vertical-align YOK: html2canvas tablo HÜCRELERİNDE
//     `vertical-align: middle` UYGULAMIYOR (metni hücre tepesine yapıştırıp
//     alt çizgiye bindiriyordu). Çözüm: her satıra SABİT px yükseklik
//     (madde 20px / notlu 34px / künye 22px) + hücre içinde tek blok
//     `.hucre-ic` (height:100%, padding-top = (satır − satır metni)/2) ve
//     metin `display:block; line-height:15px; margin:0`. ONAY/RET işaretleri
//     ayrı sabit blok (height/line-height 20px). Böylece yazı hücrenin
//     TAM ortasında; alt çizgiye ≥2px mesafe kalır (hem tarayıcı hem raster).
//  ⚠️ Font Arial (sistemde garantili) — Segoe UI iframe'de yüklenmezse
//     html2canvas metni ölçülenden farklı metrikle çizer (kayma).
//  ⚠️ PDF (html2canvas) uyumu: `border-collapse: separate` + hücre bazlı
//     border-right/bottom (çift çizgi yok), flex yok (gap/space-between
//     html2canvas'ta çalışmıyor → iç içe geçen yazılar), transform/zoom yok.
//  ⚠️ Tek sayfa: içerik A4 yüksekliğine (≈1046px) sığacak şekilde sıkı ölçülür.
//  ⚠️ Eksik alan hata vermez: boş basılır (elle doldurulacak kutu olarak kalır).
// ----------------------------------------------------------------------------

const YUK_KODU = "yuk_platformu_periyodik";

/** Üretim adresi — html2canvas logo için MUTLAK URL ister. */
const VARSAYILAN_SITE = "https://servis.buvisan.com";

/** Logo dosyası (public/) — kırpılmış turuncu marka bloğu, beyaz zeminli PNG. */
const LOGO_YOLU = "/bakim-form-logo.png";

/** V4 sürüm damgası — PDF'te alt kutunun sağ altında 7px basılır. */
const SURUM = "2026-11-27-V4";

const SERIT_METNI =
  "BUVİSAN BİR ZM METAL MAK. İML. SAN. VE TİC. LTD. ŞTİ. MARKASIDIR";

const FIRMA_KUNYESI: string[] = [
  "ZM METAL MAKİNA İML. SAN. VE TİC. LTD. ŞTİ.",
  "DEMİRCİ MAH. DOĞAN CAD. NO:40 NİLÜFER / BURSA",
  "V.D.: ÇEKİRGE · V. NO: 999 089 8517",
];

const ILETISIM: string[] = [
  "DEMİRCİ MAH. DOĞAN CAD. NO:40 NİLÜFER/BURSA",
  "0224 374 00 01 / 0224 25 50 100",
  "www.zmmetal.com.tr / www.buvisan.com.tr",
  "muhasebe@zmmetal.com.tr / servis@buvisan.com",
];

export type BakimFormuAlani = {
  etiket: string;
  /** 'text' → etiket + boş değer kutusu · 'onay_ret' → ONAY/RET işaret kutusu */
  tip?: string;
  /** Künye satır numarası (1..4) — docs'taki sıra */
  satir?: number;
  deger?: string | null;
};

export type BakimFormuMaddesi = {
  grup?: string | null;
  sira?: number | null;
  madde?: string | null;
  sonuc?: "onay" | "ret" | null;
  /** Personel notu (maddenin altında italik basılır) */
  notu?: string | null;
  madde_notu?: string | null;
};

export type BakimFormuVeri = {
  /** 'vinc_periyodik' | 'yuk_platformu_periyodik' */
  sablonKod?: string;
  formAdi?: string;
  markasi?: string;
  kodu?: string;
  seri?: string;
  kontrolTarihi?: string;
  kontrolSaati?: string;
  tarihEtiketi?: string;
  musteri?: string;
  musteriTelefon?: string;
  makine?: string;
  /** FİRMA BİLGİLERİ satırını doğrudan doldurur (boşsa müşteri + telefon basılır) */
  firmaBilgileri?: string;
  /** FİRMA BİLGİLERİ satırına eklenen forma özel alanlar (ör. ÜRETİCİ FİRMA) */
  firmaEk?: { etiket: string; deger?: string | null }[];
  /** Künye tanımı — boşsa forma göre varsayılan kullanılır */
  alanlar?: BakimFormuAlani[];
  /** Etiket → değer: { "KAPASİTE": "10 ton", ... } */
  kunye?: Record<string, unknown> | string | null;
  maddeler?: BakimFormuMaddesi[];
  notlar?: string;
  kontrolEdenAd?: string;
  kontrolEdenImza?: string;
  firmaGorevlisiAd?: string;
  firmaGorevlisiImza?: string;
  durum?: string;
};

/** VİNÇ — künye satırları (docs'taki 4 satır, birebir) */
const VINC_ALANLARI: BakimFormuAlani[] = [
  { etiket: "KAPASİTE", tip: "text", satir: 1 },
  { etiket: "KALDIRMA GRUBU", tip: "text", satir: 1 },
  { etiket: "KEDİ YÜRÜTME GRUBU", tip: "text", satir: 1 },
  { etiket: "KÖPRÜ YÜRÜTME GRUBU", tip: "text", satir: 1 },
  { etiket: "HALAT/ZİNCİR ÇAPI", tip: "text", satir: 2 },
  { etiket: "MOTOR", tip: "text", satir: 2 },
  { etiket: "HALAT BOYU", tip: "text", satir: 3 },
  { etiket: "REDÜKTÖR", tip: "text", satir: 3 },
  { etiket: "KALDIRMA YÜKSEKLİĞİ", tip: "text", satir: 4 },
  { etiket: "ONAY", tip: "onay_ret", satir: 4 },
  { etiket: "RET", tip: "onay_ret", satir: 4 },
  { etiket: "KÖPRÜ AYAK AÇIKLIĞI", tip: "text", satir: 4 },
  { etiket: "KANCA TİPİ", tip: "text", satir: 4 },
];

/** YÜK PLATFORMU — künye satırları (docs'taki 4 satır, birebir) */
const YUK_ALANLARI: BakimFormuAlani[] = [
  { etiket: "KAPASİTE", tip: "text", satir: 1 },
  { etiket: "KALDIRMA GRUBU", tip: "text", satir: 1 },
  { etiket: "REDÜKTÖR GRUBU", tip: "text", satir: 1 },
  { etiket: "BULUNDUĞU YER", tip: "text", satir: 1 },
  { etiket: "HALAT ÇAPI", tip: "text", satir: 2 },
  { etiket: "KW", tip: "text", satir: 2 },
  { etiket: "DONAM SAYISI", tip: "text", satir: 2 },
  { etiket: "HALAT BOYU", tip: "text", satir: 3 },
  { etiket: "MARKA", tip: "text", satir: 3 },
  { etiket: "ASANSÖR TİPİ", tip: "text", satir: 3 },
  { etiket: "KALDIRMA YÜKSEKLİĞİ", tip: "text", satir: 4 },
  { etiket: "ONAY", tip: "onay_ret", satir: 4 },
  { etiket: "RET", tip: "onay_ret", satir: 4 },
  { etiket: "KAT SAYISI", tip: "text", satir: 4 },
  { etiket: "KANCA TİPİ", tip: "text", satir: 4 },
];

// ─────────────────────────────────────────────────────────────────────────────
//  CSS — RASTER-SAFE (TAMAMI px). html2canvas `pt`/`mm` değerlerini px gibi
//  yorumluyordu → font-size / line-height / padding ölçeği bozulup METİN SATIR
//  ÇİZGİSİNE BİNİYORDU. Tüm ölçüler sabit px; font Arial (deterministik metrik).
//  Tablo çizgileri hücreye ait (border-collapse: separate), flex yok.
// ─────────────────────────────────────────────────────────────────────────────
const css = `
  * { box-sizing: border-box; margin: 0; padding: 0; }

  @page { size: A4 portrait; margin: 38px; }

  html, body { background: #fff; }
  body {
    margin: 0;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 11.3px;
    line-height: 15px;
    color: #111;
    background: #fff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* A4 dikey gövde: 718px (≈190mm @96dpi). transform / zoom YOK. */
  .sayfa { width: 718px; margin: 0 auto; background: #fff; }

  /* ───── TABLO TEMELİ: separate + HÜCRE BAZLI çizgi ─────
     border-collapse: collapse html2canvas'ta çizgileri kaydırıp yazıyla iç içe
     sokuyordu. Her blok YALNIZCA sağ/alt çizgi çizer; üst çizgi bir üstteki
     blogun alt çizgisidir. Bitişik bloklarda border-top kapatılır → çift çizgi yok. */
  table { width: 100%; border-collapse: separate; border-spacing: 0; table-layout: fixed; }
  td, th {
    /* ⚠️ middle KULLANILMAZ: html2canvas hücrede vertical-align'ı yok sayıyor.
       Metin hizası artık sabit satır yüksekliği + .hucre-ic padding-top ile. */
    vertical-align: top;
    white-space: normal;
    /* ⚠️ word-break: break-word SADECE serbest metin hücrelerinde (aşağıda).
       Tüm hücrelere verilirse html2canvas kendi ölçümüyle etiketleri
       ORTADAN bölüyor ("MARKAS / I") — PDF'te yazı çizgiyle çakışıyordu. */
    word-break: normal;
    overflow-wrap: break-word;
  }
  .blok td, .blok th { border-right: 1px solid #111; border-bottom: 1px solid #111; }
  .blok tr > *:first-child { border-left: 1px solid #111; }
  .blok tr:first-child > * { border-top: 1px solid #111; }
  .blok.bitisik tr:first-child > * { border-top: 0; }

  /* ───── HÜCRE İÇİ TEK BLOK (V4) ─────
     Sabit satır yüksekliği + padding-top = dikey ortalama. height:100% ve
     padding-top her hücrede İNLİNE px olarak verilir (hesaplanmış değer).
     Metin display:block + line-height:15px + margin:0 (satır aralığı yok). */
  .hucre-ic { display: block; margin: 0; line-height: 15px; }

  /* ───── ÜST: turuncu marka bloğu (tek <img>) · firma künyesi ───── */
  .ust { border-bottom: 2px solid #111; }
  .ust td { padding: 0 0 2px; vertical-align: top; }
  .ust-logo { width: 212px; }
  .logo { height: 52px; width: auto; display: block; }
  .ust-kunye {
    padding-left: 11px; text-align: right; font-size: 8.5px;
    line-height: 11.5px; font-weight: 700;
  }
  .ust-kunye .f-ad { font-size: 9.6px; font-weight: 900; letter-spacing: 0.4px; }

  /* ───── SARI MARKA ŞERİDİ ───── */
  .serit td { background: #F5C518; padding: 3px 8px; }
  .serit-metin { width: 324px; font-size: 8.5px; font-weight: 900; line-height: 10px; }
  .s-alan { width: 197px; text-align: right; white-space: nowrap; }
  .s-et { font-size: 7.9px; font-weight: 900; letter-spacing: 0.4px; }
  .s-kutu {
    display: inline-block; min-width: 72px; margin-left: 4px; padding: 1px 4px;
    background: #fff; border: 1px solid #111; font-size: 9.3px; font-weight: 800;
    line-height: 13px; vertical-align: middle; white-space: nowrap; overflow: hidden;
  }

  /* ───── BAŞLIK: MARKASI · FORM ADI · KODU ───── */
  .baslik td { font-size: 11px; line-height: 14px; padding: 1.5px 6px; }
  .baslik .b-et { width: 66px; font-size: 8.3px; font-weight: 900; white-space: nowrap; }
  .baslik .b-deger { width: 111px; font-size: 10.7px; font-weight: 800; word-break: break-word; }
  .baslik .b-ad {
    width: 363px; text-align: center; font-size: 12.7px; font-weight: 900;
    letter-spacing: 0.2px; text-transform: uppercase;
  }

  /* ───── FİRMA BİLGİLERİ (geniş satır) ───── */
  .fb td { font-size: 11px; line-height: 14px; padding: 1.5px 6px; }
  .fb .fb-et { width: 151px; font-size: 8.3px; font-weight: 900; letter-spacing: 0.4px; }
  .fb .fb-deger { font-size: 10.9px; font-weight: 800; word-break: break-word; }
  .fb .fb-ek { width: 113px; font-size: 8.3px; font-weight: 900; white-space: nowrap; }
  .fb .fb-ek-deger { width: 197px; font-size: 10.1px; font-weight: 800; }

  /* ───── KÜNYE TABLOSU (4 satır · SABİT 22px) ───── */
  .k-satir td { height: 22px; font-size: 11px; line-height: 15px; padding: 0 6px; }
  /* satır ölçüsü .k-satir td'de; etiket sınıfı daha ÖZEL olmalı ki küçük
     font korunsun (tek başına .k-et, .k-satir td tarafından eziliyordu) */
  .k-satir .k-et { font-size: 7.7px; font-weight: 900; white-space: nowrap; }
  .k-satir .k-deger { font-size: 10.9px; font-weight: 800; word-break: break-word; }
  /* ONAY/RET: etiket + kutu tek blok (vertical-align yok) */
  .k-onay { text-align: center; padding: 0; }
  .k-onay .hucre-ic { padding-top: 1px; }
  .k-onay-et { font-size: 7.7px; font-weight: 900; line-height: 9px; white-space: nowrap; }
  .k-kutu { width: 9px; height: 9px; border: 1px solid #111; margin: 1px auto 0; }

  /* ───── MADDE TABLOSU (grup %14 / madde %62 / onay %12 / ret %12) ───── */
  .madde-tablo col.c-grup { width: 14%; }
  .madde-tablo col.c-sec { width: 12%; }
  .madde-tablo thead th {
    background: #fff; padding: 3px 6px; text-align: center;
    font-size: 8.8px; font-weight: 900; line-height: 11px; letter-spacing: 0.6px;
  }
  .madde-tablo thead th.m-sol { text-align: left; }
  .madde-tablo thead th.th-grup { padding: 3px 2px; font-size: 8px; letter-spacing: 0.2px; }
  /* 32 madde tek sayfaya sığsın: satır yükseklikleri SABİT px (pt/mm değil).
     Madde satırı 20px · notlu satır 34px. vertical-align YOK; dikey hiza
     .hucre-ic padding-top (3px) ile kurulur → metin satır ORTASINDA. */
  .madde-tablo tbody tr { height: 20px; }
  .madde-tablo tbody tr.m-notlu { height: 34px; }
  .madde-tablo tbody td { padding: 0 6px; page-break-inside: avoid; }
  .madde-tablo td.grup { background: #e5e7eb; padding: 0; text-align: center; }
  .m-madde { font-size: 11.3px; font-weight: 600; line-height: 15px; text-align: left; word-break: break-word; }
  /* ⚠️ 900 Arial Black metriklerine düşüp satırı 1px büyütüyordu (32 satır = 32px)
     → 700 (Arial Bold) hem aynı görünür hem satır yüksekliği sabit kalır. */
  .m-no { font-weight: 700; }
  /* Madde metni: tek satırlık blok (line-height 15px, margin 0) */
  .m-metin { display: block; margin: 0; line-height: 15px; }
  /* Not: madde metninin ALTINDA, aynı blok içinde (10px / 13px) */
  .m-not {
    display: block; margin: 0; font-size: 10px; font-style: italic;
    font-weight: 600; line-height: 13px; color: #555;
  }
  /* ONAY / RET işareti: ayrı SABİT BLOK (vertical-align yok).
     20px satırın iç yüksekliği 19px'tir (1px alt çizgi) → margin-bottom:-1px
     bloğun dış yüksekliğini 19px yapar, satır 20px'te kalır. */
  .madde-tablo td.m-onay, .madde-tablo td.m-ret { padding: 0; text-align: center; }
  .m-im {
    display: block; height: 20px; line-height: 20px; text-align: center;
    font-size: 14px; font-weight: 900; margin: 0 0 -1px;
  }
  .madde-tablo tr.m-notlu .m-im { height: 34px; line-height: 34px; }
  /* GRUP etiketi dikey yazı: harfler 90° döndürülmüş, alttan üste okunur.
     html2canvas writing-mode/transform uygulamadığı için (PDF bu yolla üretiliyor)
     etiket SVG <text rotate(-90)> ile basılır — tarayıcıda da PDF'te de aynı.
     ⚠️ SVG MUTLAKA inline-block: html2canvas block seviye <svg>'yi hiç
     rasterlemiyor (etiket PDF'te kayboluyordu). Sarmalayıcı line-height:0 →
     satır kutusu tam SVG yüksekliği, dikey ortalama padding-top ile. */
  .grup-ic { display: block; line-height: 0; }
  .grup-svg { display: inline-block; vertical-align: top; }

  /* ───── NOT KUTUSU ───── */
  .not-et {
    width: 76px; text-align: center; font-size: 9.3px; font-weight: 900;
    letter-spacing: 0.8px;
  }
  .not-metin {
    height: 26px; padding: 2px 8px; font-size: 10.4px; font-weight: 600;
    line-height: 13px; white-space: pre-wrap; vertical-align: top; word-break: break-word;
  }

  /* ───── İMZA BLOKLARI (flex yok → tablo) ───── */
  .imzalar { margin-top: 7px; }
  .imzalar > tbody > tr > td { width: 50%; padding: 0; vertical-align: top; }
  .imzalar > tbody > tr > td + td { padding-left: 11px; }
  .imza-k { border: 1px solid #111; }
  .imza-bas {
    border-bottom: 1px solid #111; padding: 2px 8px; text-align: center;
    font-size: 9.3px; font-weight: 900; letter-spacing: 0.8px; line-height: 13px;
  }
  .imza-ic td { padding: 2px 8px; border-bottom: 1px solid #111; line-height: 13px; }
  .imza-ic tr:last-child td { border-bottom: 0; }
  .imza-et { width: 83px; font-size: 7.9px; font-weight: 900; letter-spacing: 0.4px; white-space: nowrap; }
  .imza-deger { font-size: 10.9px; font-weight: 800; word-break: break-word; }
  .imza-imza { height: 34px; }
  /* ✍️ İmza görseli (dataURL PNG) — html2canvas dataURL'i doğrudan basar */
  .imza-img { max-height: 40px; max-width: 100%; display: block; margin: 0 auto; }
  /* İmza yoksa: orijinaldeki gibi boş alan + kesikli yazı çizgisi */
  .imza-bos { display: block; width: 100%; height: 19px; border-bottom: 1px dashed #9ca3af; }

  /* ───── SARI İLETİŞİM KUTUSU (4 satır) + SÜRÜM DAMGASI ───── */
  .iletisim { margin-top: 7px; }
  .iletisim td {
    background: #F5C518; border: 1px solid #111; padding: 2px 8px;
    text-align: center; font-size: 8px; font-weight: 800; line-height: 10px;
  }
  .il-satir { display: block; }
  /* V4 sürüm damgası: kutunun sağ altı — kullanıcı PDF'te hangi build
     olduğunu görsün (deploy/cache ayrımı). Akışta, sağa yaslı son satır. */
  .surum {
    display: block; margin: 1px 0 0; text-align: right;
    font-size: 7px; color: #7a7a7a; font-weight: 400; line-height: 9px;
  }

  @media print {
    @page { size: A4 portrait; margin: 38px; }
    body { background: #fff; }
    .sayfa { width: 718px; }
    tr { page-break-inside: avoid; }
  }
`;

function esc(s: unknown): string {
  if (s === null || s === undefined) return "";
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** ISO ('2026-11-27') veya serbest metin → '27.11.2026' */
function tarih(s: unknown): string {
  const v = String(s ?? "").trim();
  if (!v) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(v)) {
    const p = v.slice(0, 10).split("-");
    return `${p[2]}.${p[1]}.${p[0]}`;
  }
  return v;
}

function jsonObj(v: unknown): Record<string, unknown> {
  try {
    if (!v) return {};
    if (typeof v === "object" && !Array.isArray(v)) return v as Record<string, unknown>;
    if (typeof v === "string") {
      const j = JSON.parse(v);
      return j && typeof j === "object" && !Array.isArray(j) ? j : {};
    }
    return {};
  } catch {
    return {};
  }
}

function onayMi(sonuc: unknown): boolean {
  const s = String(sonuc ?? "").trim().toLowerCase();
  return s === "onay" || s === "ok" || s === "✓";
}

function retMi(sonuc: unknown): boolean {
  const s = String(sonuc ?? "").trim().toLowerCase();
  return s === "ret" || s === "red" || s === "✕";
}

/**
 * İmza: data-URI görsel ise <img>, değilse yazılı ad.
 * Hiçbiri yoksa orijinaldeki gibi BOŞ alan + kesikli yazı çizgisi basılır
 * (elle imzalanacak yer kalsın).
 */
function imzaBas(v: unknown): string {
  const s = String(v ?? "").trim();
  if (!s) return '<span class="imza-bos"></span>';
  if (/^data:image\//i.test(s)) {
    return `<img class="imza-img" src="${esc(s)}" alt="İmza" />`;
  }
  return `<span class="imza-deger">${esc(s)}</span>`;
}

/** Künye: etiket → değer (jsonb veya düz nesne). */
function kunyeDegeri(kunye: Record<string, unknown>, alan: BakimFormuAlani): string {
  const ham =
    kunye[alan.etiket] !== undefined && kunye[alan.etiket] !== null
      ? kunye[alan.etiket]
      : alan.deger;
  return String(ham ?? "").trim();
}

/** Maddeleri ARDIŞIK gruplara ayır (grup sırası veriden gelir). */
function maddeGruplari(maddeler: BakimFormuMaddesi[]): { ad: string; items: BakimFormuMaddesi[] }[] {
  const gruplar: { ad: string; items: BakimFormuMaddesi[] }[] = [];
  for (const m of maddeler) {
    const ad = String(m?.grup ?? "").trim() || "KONTROL MADDELERİ";
    const son = gruplar[gruplar.length - 1];
    if (son && son.ad === ad) son.items.push(m);
    else gruplar.push({ ad, items: [m] });
  }
  return gruplar;
}

/**
 * GRUP hücresi: dikey (90° döndürülmüş) etiket — SVG ile.
 * html2canvas `writing-mode` + `rotate(180deg)` uygulamıyor (harfler dağılıyor);
 * SVG <text rotate(-90)> hem tarayıcıda hem html2canvas/PDF çıktısında aynı.
 * V4: hücre dikey ortalanır (vertical-align YOK) → rowspan toplam yüksekliğine
 * göre üst padding. Etiket hücreden uzunsa SVG viewBox korunarak KÜÇÜLTÜLÜR.
 */
function grupEtiketi(ad: string, hucreYuksekligi: number): string {
  const yazi = String(ad || "");
  const gerekli = Math.max(36, Math.round(yazi.length * 4.9 + 10));
  // 1px alt çizgi hücre iç yüksekliğine dahil değil
  const icYuk = Math.max(12, Math.min(gerekli, hucreYuksekligi - 1));
  const orta = gerekli / 2;
  const ustBosluk = Math.max(0, Math.floor((hucreYuksekligi - 1 - icYuk) / 2));
  return `<div class="grup-ic" style="padding-top:${ustBosluk}px">`
    + `<svg class="grup-svg" width="20" height="${icYuk}" viewBox="0 0 20 ${gerekli}" `
    + `preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">`
    + `<text x="10" y="${orta}" text-anchor="middle" dominant-baseline="central" `
    + `transform="rotate(-90 10 ${orta})" font-family="Arial, Helvetica, sans-serif" `
    + `font-size="6.5" font-weight="900" fill="#111">${esc(yazi)}</text></svg></div>`;
}

/**
 * Periyodik bakım formu — A4 dikey, birebir orijinal tablo düzeni.
 * @param veri  bakim_form + bakim_form_madde kayıtları
 * @param site  logo için mutlak taban adres (verilmezse üretim adresi)
 */
export function bakimFormuHtml(veri: BakimFormuVeri = {}, site?: string): string {
  const SITE = String(site || VARSAYILAN_SITE).trim().replace(/\/+$/, "") || VARSAYILAN_SITE;

  const yuk = String(veri.sablonKod || "") === YUK_KODU;
  const formAdi =
    String(veri.formAdi || "").trim() ||
    (yuk ? "YÜK PLATFORMU PERİYODİK BAKIM FORMU" : "VİNÇ PERİYODİK BAKIM FORMU");

  const kunye = jsonObj(veri.kunye);
  const alanlar =
    Array.isArray(veri.alanlar) && veri.alanlar.length > 0
      ? veri.alanlar
      : yuk
        ? YUK_ALANLARI
        : VINC_ALANLARI;

  // Künye 4 satır — tanım sırası korunur
  const satirlar = new Map<number, BakimFormuAlani[]>();
  for (const a of alanlar) {
    const satir = Math.max(1, Number(a?.satir) || 1);
    const liste = satirlar.get(satir) || [];
    liste.push(a);
    satirlar.set(satir, liste);
  }

  // Künye hücre genişlikleri (px). table-layout: fixed olduğu için etiket
  // hücresi metne göre ölçülür; kalan alan değer hücrelerine dağıtılır.
  // 7.7px Arial Bold büyük harf ortalaması ≈ 5.75px/karakter.
  const KUNYE_IC = 718;              // .sayfa iç genişliği (px)
  const K_ONAY_GENIS = 45;           // ONAY / RET kutusu (px)
  const K_EN_AZ_DEGER = 53;          // değer hücresi alt sınırı (px)
  // 7.7px Arial Bold büyük harf ≈ 5.75px/karakter + 2x6px padding + çerçeve + pay.
  const etiketGenisligi = (etiket: string) =>
    Math.min(144, Math.max(45, String(etiket).length * 5.75 + 21));
  const kunyeSatirlari = Array.from(satirlar.keys())
    .sort((a, b) => a - b)
    .map((no) => {
      const hucreler = satirlar.get(no) || [];
      const etiketler = hucreler.filter((a) => String(a.tip || "") !== "onay_ret");
      const onayAdet = hucreler.length - etiketler.length;
      const etiketToplam = etiketler.reduce((t, a) => t + etiketGenisligi(a.etiket), 0);
      const kalan = KUNYE_IC - etiketToplam - onayAdet * K_ONAY_GENIS;
      const degerGenis =
        etiketler.length > 0 ? Math.max(K_EN_AZ_DEGER, kalan / etiketler.length) : 0;
      const icerik = hucreler
        .map((a) => {
          if (String(a.tip || "") === "onay_ret") {
            return `<td class="k-onay" style="width:${K_ONAY_GENIS}px">`
              + `<div class="hucre-ic" style="height:100%; padding-top:1px">`
              + `<div class="k-onay-et">${esc(a.etiket)}</div>`
              + `<div class="k-kutu"></div></div></td>`;
          }
          return `<td class="k-et" style="width:${etiketGenisligi(a.etiket).toFixed(1)}px">`
            + `<div class="hucre-ic" style="height:100%; padding-top:3px">${esc(a.etiket)}</div></td>`
            + `<td class="k-deger" style="width:${degerGenis.toFixed(1)}px">`
            + `<div class="hucre-ic" style="height:100%; padding-top:3px">${esc(kunyeDegeri(kunye, a))}</div></td>`;
        })
        .join("");
      // Her satır ayrı tablo: hücre genişlikleri satıra göre hesaplanır.
      // .bitisik → üst çizgi önceki satırın alt çizgisidir (çift çizgi yok).
      return `<table class="k-satir blok bitisik"><tr>${icerik}</tr></table>`;
    })
    .join("");

  const maddeler = Array.isArray(veri.maddeler) ? veri.maddeler : [];
  const gruplar = maddeGruplari(maddeler);

  const maddeSatirlari = gruplar
    .map((g) => {
      // rowspan hücresinin toplam yüksekliği = satır yükseklikleri toplamı
      const grupH = g.items.reduce(
        (t, m) => t + (String(m?.notu ?? m?.madde_notu ?? "").trim() ? 34 : 20),
        0
      );
      return g.items
        .map((m, i) => {
          const notu = String(m?.notu ?? m?.madde_notu ?? "").trim();
          const onay = onayMi(m?.sonuc);
          const ret = retMi(m?.sonuc);
          const grupHucresi =
            i === 0
              ? `<td class="grup" rowspan="${g.items.length}">${grupEtiketi(g.ad, grupH)}</td>`
              : "";
          return `<tr${notu ? ' class="m-notlu"' : ""}>${grupHucresi}`
            + `<td class="m-madde">`
            + `<div class="hucre-ic" style="height:100%; padding-top:3px">`
            + `<div class="m-metin"><span class="m-no">${i + 1}.</span> ${esc(m?.madde)}</div>`
            + (notu ? `<div class="m-not">${esc(notu)}</div>` : "")
            + "</div></td>"
            + `<td class="m-onay">${onay ? '<div class="m-im">✓</div>' : ""}</td>`
            + `<td class="m-ret">${ret ? '<div class="m-im">✕</div>' : ""}</td>`
            + "</tr>";
        })
        .join("");
    })
    .join("");

  const firmaEk = Array.isArray(veri.firmaEk) ? veri.firmaEk : [];
  const firmaEkHucreleri = firmaEk
    .map((e) => {
      return `<td class="fb-ek">${esc(e?.etiket)}</td>`
        + `<td class="fb-ek-deger">${esc(e?.deger)}</td>`;
    })
    .join("");

  const firmaBilgisi =
    String(veri.firmaBilgileri || "").trim() ||
    [String(veri.musteri || "").trim(), String(veri.musteriTelefon || "").trim()]
      .filter(Boolean)
      .join(" · ");

  const seri = String(veri.seri || "").trim();
  const tarihMetni = [tarih(veri.kontrolTarihi), String(veri.kontrolSaati || "").trim()]
    .filter(Boolean)
    .join(" ");
  const tarihEtiketi = String(veri.tarihEtiketi || "KONTROL TARİHİ").trim();

  const markasi = String(veri.markasi || "").trim();
  const kodu = String(veri.kodu || "").trim();
  const notlar = String(veri.notlar || "").trim();

  return `<!-- BAKIM-FORM-V4 --><!DOCTYPE html><html lang="tr"><head><meta charset="utf-8">
<title>${esc(formAdi)}${seri ? " - " + esc(seri) : ""}</title><style>${css}</style></head>
<body><div class="sayfa">

  <!-- ÜST: solda turuncu buvisan marka bloğu (tek <img>) · sağda firma künyesi -->
  <table class="ust"><tr>
    <td class="ust-logo"><img class="logo" src="${esc(SITE + LOGO_YOLU)}" style="height:52px;width:auto" alt="BUVİSAN"></td>
    <td class="ust-kunye">
      <div class="f-ad">${esc(FIRMA_KUNYESI[0])}</div>
      <div>${esc(FIRMA_KUNYESI[1])}</div>
      <div>${esc(FIRMA_KUNYESI[2])}</div>
    </td>
  </tr></table>

  <!-- SARI MARKA ŞERİDİ + SERİ / KONTROL TARİHİ -->
  <table class="serit blok bitisik"><tr>
    <td class="serit-metin">${esc(SERIT_METNI)}</td>
    <td class="s-alan"><span class="s-et">SERİ</span><span class="s-kutu">${esc(seri)}</span></td>
    <td class="s-alan"><span class="s-et">${esc(tarihEtiketi)}</span><span class="s-kutu">${esc(tarihMetni)}</span></td>
  </tr></table>

  <!-- BAŞLIK: MARKASI · FORM ADI · KODU -->
  <table class="baslik blok bitisik"><tr>
    <td class="b-et">MARKASI</td>
    <td class="b-deger">${esc(markasi)}</td>
    <td class="b-ad">${esc(formAdi)}</td>
    <td class="b-et">KODU</td>
    <td class="b-deger">${esc(kodu)}</td>
  </tr></table>

  <!-- FİRMA BİLGİLERİ (geniş satır) + forma özel ek alanlar -->
  <table class="fb blok bitisik"><tr>
    <td class="fb-et">FİRMA BİLGİLERİ</td>
    <td class="fb-deger">${esc(firmaBilgisi)}</td>
  </tr></table>
  ${firmaEk.length > 0 ? `<table class="fb blok bitisik"><tr>${firmaEkHucreleri}</tr></table>` : ""}

  <!-- KÜNYE (4 satır) -->
  ${kunyeSatirlari}

  <!-- KONTROL MADDELERİ -->
  <table class="madde-tablo blok bitisik">
    <colgroup>
      <col class="c-grup" /><col /><col class="c-sec" /><col class="c-sec" />
    </colgroup>
    <thead><tr>
      <th class="th-grup">GRUP</th>
      <th class="m-sol">KONTROL MADDESİ</th>
      <th>ONAY</th>
      <th>RET</th>
    </tr></thead>
    <tbody>${maddeSatirlari}</tbody>
  </table>

  <!-- NOT -->
  <table class="not-kutu blok bitisik"><tr>
    <td class="not-et">NOT:</td>
    <td class="not-metin">${esc(notlar)}</td>
  </tr></table>

  <!-- İMZA BLOKLARI -->
  <table class="imzalar"><tr>
    <td>
      <div class="imza-k">
        <div class="imza-bas">KONTROLLERİ YAPAN</div>
        <table class="imza-ic"><tr>
          <td class="imza-et">AD / SOYAD</td>
          <td class="imza-deger">${esc(veri.kontrolEdenAd)}</td>
        </tr><tr>
          <td class="imza-et">İMZA</td>
          <td class="imza-imza">${imzaBas(veri.kontrolEdenImza)}</td>
        </tr></table>
      </div>
    </td>
    <td>
      <div class="imza-k">
        <div class="imza-bas">FİRMA GÖREVLİSİ</div>
        <table class="imza-ic"><tr>
          <td class="imza-et">AD / SOYAD</td>
          <td class="imza-deger">${esc(veri.firmaGorevlisiAd)}</td>
        </tr><tr>
          <td class="imza-et">İMZA</td>
          <td class="imza-imza">${imzaBas(veri.firmaGorevlisiImza)}</td>
        </tr></table>
      </div>
    </td>
  </tr></table>

  <!-- SARI İLETİŞİM KUTUSU (4 satır) + sağ altta V4 sürüm damgası -->
  <table class="iletisim"><tr><td>
    ${ILETISIM.map((s) => `<span class="il-satir">${esc(s)}</span>`).join("")}
    <div class="surum">SÜRÜM: ${esc(SURUM)}</div>
  </td></tr></table>

</div></body></html>`;
}
