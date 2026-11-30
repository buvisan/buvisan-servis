// ----------------------------------------------------------------------------
// BUVİSAN — PERİYODİK BAKIM FORMU (A4 DİKEY) · V6
// ----------------------------------------------------------------------------
//  KAYNAK (tek doğruluk kaynağı): docs/periyodik-bakim-formlari.md
//    • VİNÇ PERİYODİK BAKIM FORMU              (4 grup / 32 madde)
//    • YÜK PLATFORMU PERİYODİK BAKIM FORMU     (6 grup / 32 madde)
//
//  V6 — GÖRSEL KATMAN (kırpılma sınıfı hataların kökü kurutuldu):
//    1) SATIR YÜKSEKLİĞİ ARTIK SABİT DEĞİL: `height:auto; min-height:23px`.
//       html2canvas + Chrome aynı akışı kullanır; metin hiçbir zaman sabit bir
//       kutunun altına sıkışmaz. Hücre içi nefes: 3.5px 7px 4.5px.
//    2) `overflow:hidden` METİN HÜCRELERİNDE YOK. Uzun metin satırı büyütür
//       (`word-break:normal; white-space:normal`) — ş/ğ/ç/j kuyrukları kesilmez.
//    3) `line-height:1.45` (unitless). Sabit px satır aralığı yok.
//    4) TİPOGRAFİ ÖLÇEĞİ: madde 10.5px · künye etiketi 8px uppercase
//       letter-spacing .04em #475569 · künye değeri 10.5px bold #0f172a ·
//       form adı 13px letter-spacing .06em · tablo başlığı 8px uppercase #334155.
//    5) NUMARA KOLONU: madde metnine "1." gömülmez; ayrı 22px hücre,
//       sağa yaslı kolon, 8.5px bold #94a3b8. Metin kolonu hep aynı hizada başlar.
//    6) ✓ / ✕ FONT DEĞİL, SVG: yeşil #15803d / kırmızı #b91c1c, stroke 2px,
//       11×11, hücre ortasında (6px / notlu satırda 14px üst nefes).
//    7) IZGARA: dış çerçeve 1.2px #0f172a · iç çizgiler 0.8px #94a3b8.
//       Yazı ile çizgi arası padding + yarım satır aralığı ile ≥2px garanti.
//
//  ⚠️ Bu formda HİÇ TUTAR / ÜCRET gösterilmez (para kolonu yok).
//  ⚠️ Saf HTML + CSS — Tailwind YOK; html2canvas + jsPDF ile uyumludur.
//  ⚠️ ÖLÇÜLER PX (mm/pt YOK): html2canvas `pt`/`mm` değerlerini px gibi
//     yorumlayıp font/padding ölçeğini bozuyordu. Tüm ölçüler sabit px.
//  ⚠️ Dikey hizalama `vertical-align` ile KURULMAZ (html2canvas tablo
//     hücresinde uygulamıyor): her hücrede içerik bloğu üstten padding ile
//     konumlanır, tablo satırı içeriğe göre büyür. Tüm hücrelerin üst padding'i
//     aynı olduğu için metin taban çizgileri kendiliğinden hizalanır.
//  ⚠️ GRUP etiketi dikey yazı: html2canvas `writing-mode`/`transform`
//     uygulamadığı için SVG <text rotate(-90)> ile basılır (tarayıcı = PDF).
//     SVG inline-block olmak ZORUNDA (block SVG'yi html2canvas rasterlemiyor).
//  ⚠️ Font Arial (sistemde garantili) — Segoe UI iframe'de yüklenmezse
//     html2canvas metni ölçülenden farklı metrikle çizer (kayma).
//  ⚠️ Tek sayfa: içerik toplamı ~1.2k px; `lib/yazdirPaylas.ts` raster sonrası
//     ölçülen yüksekliği A4'e oransal oturtur (damga/alt çizgi kesilmez).
//  ⚠️ Eksik alan hata vermez: boş basılır (elle doldurulacak kutu olarak kalır).
// ----------------------------------------------------------------------------

const YUK_KODU = "yuk_platformu_periyodik";

/** Üretim adresi — html2canvas logo için MUTLAK URL ister. */
const VARSAYILAN_SITE = "https://servis.buvisan.com";

/** Logo dosyası (public/) — kırpılmış turuncu marka bloğu, beyaz zeminli PNG. */
const LOGO_YOLU = "/bakim-form-logo.png";

/** V6 sürüm damgası — PDF'te alt kutunun sağ altında 6.5px basılır. */
const SURUM = "2026-11-30-V6";

/** HTML başındaki build işareti (hangi şablonun ürettiği anlaşılsın). */
const BUILD_ISARETI = "<!-- BAKIM-FORM-V6 -->";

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

// ─────────────────────────────────────────────────────────────────────────────
//  ÖLÇÜLER (px) — tek yerden yönetilir.
//  Madde satırı iç yüksekliği = 3.5 + 10.5×1.45 + 4.5 = 23.225px (≥ min 23).
//  Notlu satır = 23.225 + 2 + 9.5×1.45 = 39.0px.
// ─────────────────────────────────────────────────────────────────────────────
/** .sayfa iç genişliği (≈190mm @96dpi) */
const SAYFA_W = 718;
/** GRUP kolonu (dikey etiket) */
const GRUP_W = 62;
/** Numara kolonu (şartname: 22px, sağa yaslı) */
const NO_W = 22;
/** ONAY / RET kolonları */
const SEC_W = 74;
/** Madde metni kolonu */
const MADDE_W = SAYFA_W - GRUP_W - NO_W - SEC_W * 2; // 484
/** Madde satırı iç yüksekliği (border hariç) */
const SATIR_IC = 3.5 + 10.5 * 1.45 + 4.5; // 23.225
/** Notlu madde satırı iç yüksekliği (border hariç) */
const NOT_SATIR_IC = SATIR_IC + 2 + 9.5 * 1.45; // 39.0
/** İç çizgi (px) — tüm ızgara */
const CIZGI = 0.8;
/** Dış çerçeve (px) */
const DIS_CIZGI = 1.2;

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
//  CSS — RASTER-SAFE (TAMAMI px). Tablo + içerik bloğu + padding.
//  Metin hücrelerinde overflow:hidden YOK; sabit yükseklik YOK.
// ─────────────────────────────────────────────────────────────────────────────
const css = `
  * { box-sizing: border-box; margin: 0; padding: 0; }

  @page { size: A4 portrait; margin: 38px; }

  html, body { background: #fff; }
  body {
    margin: 0;
    padding: 0;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 10.5px;
    line-height: 1.45;
    color: #0f172a;
    background: #fff;
    -webkit-font-smoothing: antialiased;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* A4 dikey gövde: 718px (≈190mm @96dpi). transform / zoom YOK. */
  .sayfa { width: 718px; margin: 0 auto; background: #fff; }

  /* ───── IZGARA TEMELİ ─────
     border-collapse:separate → html2canvas hücre çizgilerini tek tek basar
     (collapse'ta bazı çizgiler kayboluyordu). Çizgi daima hücrenin kendi
     border'ı; komşu hücreye border-left VERİLMEZ → çift çizgi olmaz. */
  table.izgara {
    width: 718px;
    border-collapse: separate;
    border-spacing: 0;
    table-layout: fixed;
  }
  table.izgara td, table.izgara th {
    padding: 0;
    vertical-align: top;   /* html2canvas zaten top kabul eder → raster = tarayıcı */
    font-weight: normal;
  }
  .cerceve-sol { border-left: ${DIS_CIZGI}px solid #0f172a; }
  .cerceve-sag { border-right: ${DIS_CIZGI}px solid #0f172a; }
  .cerceve-ust { border-top: ${DIS_CIZGI}px solid #0f172a; }
  .cerceve-alt { border-bottom: ${DIS_CIZGI}px solid #0f172a; }
  .ic-cizgi { border-bottom: ${CIZGI}px solid #94a3b8; }
  .dikey { border-right: ${CIZGI}px solid #94a3b8; }

  /* ───── İÇERİK BLOĞU (her hücrede) ─────
     min-height + padding: satır yüksekliği içeriğe göre büyür, metin asla
     çizgiye sıkışmaz. height YOK. line-height unitless 1.45. */
  .h {
    height: auto;
    padding: 3.5px 7px 4.5px;
    min-height: 23px;
    line-height: 1.45;
    font-size: 10.5px;
    color: #0f172a;
    word-break: normal;
    white-space: normal;
  }
  /* künye / imza etiketi: 8px uppercase, taban çizgisi değerle aynı */
  .h-et {
    height: auto;
    padding: 6.5px 7px 4.5px;
    min-height: 23px;
    font-size: 8px;
    line-height: 1.45;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: #475569;
    white-space: nowrap;
  }
  .h-deger {
    font-size: 10.5px;
    font-weight: 700;
    color: #0f172a;
  }

  /* ───── ÜST: turuncu buvisan marka bloğu (tek <img>) · firma künyesi ───── */
  .ust td { border-bottom: ${CIZGI}px solid #94a3b8; }
  .ust-logo { width: 214px; }
  .logo { display: block; height: 40px; width: auto; margin: 3px 0 4px 7px; }
  .ust-kunye { text-align: right; }
  .ust-kunye-ic { padding: 4px 8px 4px 12px; }
  .ust-kunye .f-ad {
    font-size: 9.8px; font-weight: 700; letter-spacing: 0.02em;
    line-height: 1.45; color: #0f172a; white-space: nowrap;
  }
  .ust-kunye .f-alt {
    font-size: 8.1px; font-weight: 400; line-height: 1.45; color: #334155;
    white-space: nowrap;
  }

  /* ───── SARI MARKA ŞERİDİ ───── */
  .serit td {
    background: #F5C518;
    border-bottom: ${CIZGI}px solid #94a3b8;
  }
  .serit-metin {
    padding: 5.5px 8px 5px;
    font-size: 9px; font-weight: 700; letter-spacing: 0.03em;
    line-height: 1.45; color: #0f172a; min-height: 25px;
  }
  .s-alan { padding: 2.5px 8px; min-height: 25px; text-align: right; white-space: nowrap; }
  .s-et {
    display: inline-block; vertical-align: middle;
    font-size: 8px; font-weight: 700; letter-spacing: 0.04em; color: #0f172a;
    margin-right: 5px;
  }
  .s-kutu {
    display: inline-block; vertical-align: middle;
    min-height: 20px; padding: 2.5px 8px 2px;
    background: #fff; border: ${DIS_CIZGI}px solid #0f172a;
    font-size: 10px; font-weight: 700; line-height: 1.45; color: #0f172a;
    white-space: nowrap;
  }
  .s-kutu.bos { color: #94a3b8; }

  /* ───── BAŞLIK: MARKASI · FORM ADI · KODU (tek satır, min 32px) ───── */
  .baslik td { border-bottom: ${CIZGI}px solid #94a3b8; }
  .bas-et {
    height: auto;
    padding: 11.5px 6px 8.9px;
    min-height: 32px;
    font-size: 8px; font-weight: 700; letter-spacing: 0.04em;
    line-height: 1.45; color: #475569; white-space: nowrap;
  }
  .bas-deger {
    height: auto;
    padding: 8.4px 7px;
    min-height: 32px;
    font-size: 10.5px; font-weight: 700; line-height: 1.45; color: #0f172a;
    white-space: nowrap;
  }
  .bas-ad {
    height: auto;
    padding: 6.5px 6px 6.6px;
    min-height: 32px;
    font-size: 13px; font-weight: 700; letter-spacing: 0.06em;
    line-height: 1.45; color: #0f172a; text-align: center; white-space: nowrap;
  }

  /* ───── FİRMA BİLGİLERİ ───── */
  .fb td { border-bottom: ${CIZGI}px solid #94a3b8; }
  .fb-et {
    padding: 6.5px 7px 4.5px;
    min-height: 23px;
    font-size: 8px; font-weight: 700; letter-spacing: 0.04em;
    line-height: 1.45; color: #475569; white-space: nowrap;
  }
  .fb-deger {
    padding: 3.5px 7px 4.5px;
    min-height: 23px;
    font-size: 10.5px; font-weight: 700; line-height: 1.45; color: #0f172a;
  }

  /* ───── KÜNYE (4 satır) ───── */
  .k-satir td { border-bottom: ${CIZGI}px solid #94a3b8; }
  .k-onay { padding: 4.5px 4px 4px; min-height: 23px; text-align: center; white-space: nowrap; }
  .k-onay-et {
    display: inline-block; vertical-align: middle;
    font-size: 7.5px; font-weight: 700; letter-spacing: 0.04em; color: #334155;
    margin-right: 4px;
  }
  .k-kutu {
    display: inline-block; vertical-align: middle;
    width: 9px; height: 9px; border: ${DIS_CIZGI}px solid #0f172a; background: #fff;
  }

  /* ───── MADDE TABLOSU ───── */
  .maddeler thead th {
    background: #f8fafc;
    border-bottom: ${CIZGI}px solid #94a3b8;
    font-size: 8px; font-weight: 700; letter-spacing: 0.05em;
    line-height: 1.45; color: #334155; text-align: center;
  }
  .maddeler thead th.m-bas-sol { text-align: left; }
  .m-bas-ic { padding: 5px 7px; min-height: 21px; }
  .m-bas-grup { padding: 5px 4px; min-height: 21px; }

  .maddeler tbody td { border-bottom: ${CIZGI}px solid #94a3b8; }
  table.izgara td.grup {
    background: #f1f5f9;
    border-left: ${DIS_CIZGI}px solid #0f172a;
    border-right: ${CIZGI}px solid #94a3b8;
    border-bottom: ${CIZGI}px solid #94a3b8;
    padding: 0;
  }
  .grup-ic { line-height: 0; text-align: center; }
  .grup-svg { display: inline-block; vertical-align: top; }

  .m-no-k { border-right: 0; }
  .m-no {
    padding: 5.5px 6px 0 0;
    text-align: right;
    font-size: 8.5px; font-weight: 700; line-height: 1.45; color: #94a3b8;
    white-space: nowrap;
  }
  .m-metin-k { border-right: ${CIZGI}px solid #94a3b8; }
  .m-metin { font-size: 10.5px; font-weight: 400; line-height: 1.45; color: #0f172a; }
  /* notlu satır şartname alt sınırı: 32px (içerik 39px'e büyür, kırpılmaz) */
  .maddeler tr.notlu .m-ic { min-height: 32px; }
  .m-not {
    display: block;
    margin-top: 2px;
    font-size: 9.5px; font-style: italic; font-weight: 400;
    line-height: 1.45; color: #334155;
  }
  .m-sec { border-right: ${CIZGI}px solid #94a3b8; text-align: center; }
  .m-sec-sag { border-right: ${DIS_CIZGI}px solid #0f172a; }
  .m-ikon { line-height: 0; text-align: center; }
  .m-ikon svg { display: inline-block; vertical-align: top; }

  /* ───── NOT KUTUSU ───── */
  .not-kutu td { border-bottom: ${DIS_CIZGI}px solid #0f172a; }
  table.izgara td.not-et-k { background: #f8fafc; }
  .not-et {
    padding: 10px 4px 4px; min-height: 28px;
    text-align: center; font-size: 8px; font-weight: 700;
    letter-spacing: 0.04em; color: #334155; white-space: nowrap;
  }
  .not-metin {
    padding: 4.5px 9px 5px; min-height: 28px;
    font-size: 9.5px; font-weight: 400; line-height: 1.45; color: #0f172a;
    white-space: pre-wrap; word-break: normal;
  }
  .not-metin.bos { color: #94a3b8; }

  /* ───── İMZA BLOKLARI (iki eşit kutu) ───── */
  .imzalar { width: 718px; border-collapse: separate; border-spacing: 0; table-layout: fixed; margin-top: 8px; }
  .imzalar > tbody > tr > td { padding: 0; vertical-align: top; }
  .imza-k { border: ${DIS_CIZGI}px solid #0f172a; background: #fff; }
  .imza-bas {
    background: #f1f5f9;
    border-bottom: ${CIZGI}px solid #94a3b8;
    padding: 4.5px 8px;
    text-align: center;
    font-size: 9px; font-weight: 700; letter-spacing: 0.06em;
    line-height: 1.45; color: #0f172a; white-space: nowrap;
  }
  .imza-ic { width: 100%; border-collapse: separate; border-spacing: 0; table-layout: fixed; }
  .imza-ic td { padding: 0; vertical-align: top; }
  .imza-et-k { width: 78px; border-right: ${CIZGI}px solid #94a3b8; border-bottom: ${CIZGI}px solid #94a3b8; }
  .imza-deger-k { border-bottom: ${CIZGI}px solid #94a3b8; }
  .imza-et {
    padding: 12.5px 6px 4px; min-height: 34px;
    font-size: 8px; font-weight: 700; letter-spacing: 0.04em;
    line-height: 1.45; color: #475569; white-space: nowrap;
  }
  .imza-deger {
    padding: 9.5px 8px 9px; min-height: 34px;
    font-size: 10.5px; font-weight: 700; line-height: 1.45; color: #0f172a;
  }
  .imza-imza-k { width: 78px; border-right: ${CIZGI}px solid #94a3b8; }
  .imza-imza { padding: 3px 8px 4px; min-height: 34px; text-align: center; line-height: 0; }
  .imza-img { display: block; max-height: 48px; max-width: 100%; margin: 0 auto; }
  .imza-bos {
    display: block; width: 100%; height: 26px;
    border-bottom: 1px dashed #94a3b8; margin-top: 3px;
  }
  .imza-yazi {
    display: block; font-size: 10.5px; font-weight: 700; line-height: 1.45;
    color: #0f172a; text-align: left;
  }

  /* ───── SARI İLETİŞİM KUTUSU (4 satır) + SÜRÜM DAMGASI (V6) ─────
     Damga kutunun İÇİNDE, sağ altta absolute; akışa girmez → yer kaplamaz,
     alt çerçevenin 3px üstünde kalır, hiçbir raster/PDF'te kesilmez. */
  .iletisim {
    position: relative;
    margin-top: 8px;
    background: #F5C518;
    border: ${DIS_CIZGI}px solid #0f172a;
    padding: 5px 10px 8px;
    text-align: center;
    font-size: 9px; font-weight: 700; line-height: 1.5;
    color: #0f172a;
  }
  .il-satir { display: block; }
  .surum {
    position: absolute; right: 8px; bottom: 3px;
    font-size: 6.5px; font-weight: 700; letter-spacing: 0.04em;
    color: #475569; line-height: 1.4; white-space: nowrap;
  }

  @media print {
    @page { size: A4 portrait; margin: 38px; }
    body { background: #fff; }
    .sayfa { width: 718px; }
    tr, td, th, .grup { page-break-inside: avoid; }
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

/** Türkçe büyük harf (CSS text-transform html2canvas'ta güvenilir değil). */
function buyuk(s: unknown): string {
  return esc(String(s ?? "").toLocaleUpperCase("tr-TR"));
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

// ─────────────────────────────────────────────────────────────────────────────
//  SVG İKONLAR — font glif DEĞİL (hizasızlık/kırpılma yok).
//  viewBox 11×11 = px; stroke 2px tam istenen kalınlık.
// ─────────────────────────────────────────────────────────────────────────────
function ikonOnay(): string {
  return `<svg width="11" height="11" viewBox="0 0 11 11" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`
    + `<path d="M1.7 5.9 L4.3 8.5 L9.4 2.3" fill="none" stroke="#15803d" stroke-width="2" `
    + `stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function ikonRet(): string {
  return `<svg width="11" height="11" viewBox="0 0 11 11" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`
    + `<path d="M2 2 L9 9 M9 2 L2 9" fill="none" stroke="#b91c1c" stroke-width="2" `
    + `stroke-linecap="round"/></svg>`;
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
  return `<span class="imza-yazi">${esc(s)}</span>`;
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

/** Maddenin personel notu (varsa satır notlu satır olur). */
function maddeNotu(m: BakimFormuMaddesi): string {
  return String(m?.notu ?? m?.madde_notu ?? "").trim();
}

/**
 * GRUP hücresi: dikey (90° döndürülmüş) etiket — SVG.
 * html2canvas `writing-mode` + `rotate(180deg)` uygulamıyor (harfler dağılıyor);
 * SVG <text rotate(-90)> hem tarayıcıda hem html2canvas/PDF çıktısında aynı.
 * Etiket hücreden uzunsa SVG viewBox korunarak KÜÇÜLTÜLÜR; etiket grup
 * yüksekliğine göre dikey ortalanır (üst padding).
 */
function grupEtiketi(ad: string, hucreYuksekligi: number): string {
  const yazi = String(ad || "");
  const gerekli = Math.max(34, Math.round(yazi.length * 5.05 + 12));
  const icYuk = Math.max(12, Math.min(gerekli, hucreYuksekligi - 10));
  const orta = gerekli / 2;
  const ustBosluk = Math.max(2, Math.floor((hucreYuksekligi - icYuk) / 2));
  return `<div class="grup-ic" style="padding-top:${ustBosluk}px">`
    + `<svg class="grup-svg" width="19" height="${icYuk}" viewBox="0 0 19 ${gerekli}" `
    + `preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">`
    + `<text x="9.5" y="${orta}" text-anchor="middle" dominant-baseline="central" `
    + `transform="rotate(-90 9.5 ${orta})" font-family="Arial, Helvetica, sans-serif" `
    + `font-size="7" font-weight="700" letter-spacing="0.4" fill="#334155">${esc(yazi)}</text>`
    + `</svg></div>`;
}

// ─────────────────────────────────────────────────────────────────────────────
//  HÜCRE / SATIR ÜRETİCİLERİ
// ─────────────────────────────────────────────────────────────────────────────

/** Künye etiketi genişliği — 8px Arial Bold büyük harf + 0.04em + padding. */
function etiketGenisligi(etiket: string): number {
  return Math.min(148, Math.max(54, String(etiket).length * 5.3 + 18));
}

/**
 * Periyodik bakım formu — A4 dikey, profesyonel tipografi (V6).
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

  // Künye hücre genişlikleri: etiket metne göre, kalan değerlere eşit.
  const kunyeSatirlari = Array.from(satirlar.keys())
    .sort((a, b) => a - b)
    .map((no) => {
      const hucreler = satirlar.get(no) || [];
      const etiketler = hucreler.filter((a) => String(a.tip || "") !== "onay_ret");
      const onayAdet = hucreler.length - etiketler.length;
      const K_ONAY_GENIS = 48;
      const etiketToplam = etiketler.reduce((t, a) => t + etiketGenisligi(a.etiket), 0);
      const kalan = SAYFA_W - etiketToplam - onayAdet * K_ONAY_GENIS;
      const degerGenis =
        etiketler.length > 0 ? Math.max(56, kalan / etiketler.length) : 0;

      // Hücreleri ETİKET → DEĞER sırasına aç (ONAY/RET tek hücre kalır)
      type KunyeHucre = { a: BakimFormuAlani; tip: "etiket" | "deger" | "onay" };
      const acik: KunyeHucre[] = [];
      for (const a of hucreler) {
        if (String(a.tip || "") === "onay_ret") {
          acik.push({ a, tip: "onay" });
        } else {
          acik.push({ a, tip: "etiket" });
          acik.push({ a, tip: "deger" });
        }
      }

      const ic = acik
        .map((c, i) => {
          const ilk = i === 0;
          const sonuncu = i === acik.length - 1;
          const kenar =
            (ilk ? " cerceve-sol" : "")
            + (sonuncu ? " cerceve-sag" : " dikey");
          if (c.tip === "onay") {
            return `<td class="${kenar}" style="width:${K_ONAY_GENIS}px">`
              + `<div class="k-onay">`
              + `<span class="k-onay-et">${buyuk(c.a.etiket)}</span>`
              + `<span class="k-kutu"></span>`
              + `</div></td>`;
          }
          if (c.tip === "etiket") {
            return `<td class="${kenar}" style="width:${etiketGenisligi(c.a.etiket)}px">`
              + `<div class="h h-et">${buyuk(c.a.etiket)}</div></td>`;
          }
          return `<td class="${kenar}" style="width:${degerGenis}px">`
            + `<div class="h h-deger">${esc(kunyeDegeri(kunye, c.a))}</div></td>`;
        })
        .join("");

      return `<table class="izgara k-satir"><tbody><tr>${ic}</tr></tbody></table>`;
    })
    .join("");

  const maddeler = Array.isArray(veri.maddeler) ? veri.maddeler : [];
  const gruplar = maddeGruplari(maddeler);

  // ───── Madde bloğu başlığı (GRUP | # | KONTROL MADDESİ | ONAY | RET) ─────
  const maddeBasligi =
    `<thead><tr>`
    + `<th class="cerceve-sol dikey" style="width:${GRUP_W}px"><div class="m-bas-grup">GRUP</div></th>`
    + `<th style="width:${NO_W}px"><div class="m-bas-ic"></div></th>`
    + `<th class="dikey" style="width:${MADDE_W}px"><div class="m-bas-ic m-bas-sol">KONTROL MADDESİ</div></th>`
    + `<th class="dikey" style="width:${SEC_W}px"><div class="m-bas-ic">ONAY</div></th>`
    + `<th class="cerceve-sag" style="width:${SEC_W}px"><div class="m-bas-ic">RET</div></th>`
    + `</tr></thead>`;

  // ───── Satırlar: GRUP rowspan + ayrı numara kolonu + SVG ikonlar ─────
  const grubs = gruplar.map((g) => {
    const normalAdet = g.items.filter((m) => !maddeNotu(m)).length;
    const notAdet = g.items.length - normalAdet;
    const grupYuk =
      normalAdet * (SATIR_IC + CIZGI) + notAdet * (NOT_SATIR_IC + CIZGI);

    const satirlarHtml = g.items
      .map((m, i) => {
        const notu = maddeNotu(m);
        const onay = onayMi(m?.sonuc);
        const ret = retMi(m?.sonuc);
        const grupHucresi =
          i === 0
            ? `<td class="grup" rowspan="${g.items.length}">`
              + grupEtiketi(g.ad, grupYuk)
              + `</td>`
            : "";
        const ikonPad = notu ? 14 : 6;
        return `<tr class="madde${notu ? " notlu" : ""}">`
          + grupHucresi
          + `<td class="m-no-k"><div class="m-no">${i + 1}.</div></td>`
          + `<td class="m-metin-k"><div class="h m-ic">`
          + `<div class="m-metin">${esc(m?.madde)}</div>`
          + (notu ? `<div class="m-not">${esc(notu)}</div>` : "")
          + `</div></td>`
          + `<td class="m-sec"><div class="m-ikon" style="padding-top:${ikonPad}px">`
          + (onay ? ikonOnay() : "") + `</div></td>`
          + `<td class="m-sec m-sec-sag"><div class="m-ikon" style="padding-top:${ikonPad}px">`
          + (ret ? ikonRet() : "") + `</div></td>`
          + `</tr>`;
      })
      .join("");
    return satirlarHtml;
  });

  const maddeTablosu =
    `<table class="izgara maddeler">`
    + `<colgroup><col style="width:${GRUP_W}px"><col style="width:${NO_W}px">`
    + `<col style="width:${MADDE_W}px"><col style="width:${SEC_W}px"><col style="width:${SEC_W}px"></colgroup>`
    + maddeBasligi
    + `<tbody>${grubs.join("")}</tbody>`
    + `</table>`;

  const firmaEk = Array.isArray(veri.firmaEk) ? veri.firmaEk : [];
  const firmaEkHucreleri = firmaEk
    .map((e, i) => {
      const son = i === firmaEk.length - 1;
      return `<td class="dikey" style="width:104px"><div class="h h-et">${buyuk(e?.etiket)}</div></td>`
        + `<td class="${son ? "cerceve-sag" : "dikey"}"><div class="h h-deger">${esc(e?.deger)}</div></td>`;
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

  return `${BUILD_ISARETI}<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8">
<title>${esc(formAdi)}${seri ? " - " + esc(seri) : ""}</title><style>${css}</style></head>
<body><div class="sayfa">

  <!-- ÜST: turuncu buvisan marka bloğu (tek <img>) · sağda firma künyesi -->
  <table class="izgara ust"><tbody><tr>
    <td class="ust-logo cerceve-ust cerceve-sol dikey">
      <img class="logo" src="${esc(SITE + LOGO_YOLU)}" alt="BUVİSAN">
    </td>
    <td class="ust-kunye cerceve-ust cerceve-sag">
      <div class="ust-kunye-ic">
        <div class="f-ad">${esc(FIRMA_KUNYESI[0])}</div>
        <div class="f-alt">${esc(FIRMA_KUNYESI[1])}</div>
        <div class="f-alt">${esc(FIRMA_KUNYESI[2])}</div>
      </div>
    </td>
  </tr></tbody></table>

  <!-- SARI MARKA ŞERİDİ + SERİ / KONTROL TARİHİ -->
  <table class="izgara serit"><tbody><tr>
    <td class="cerceve-sol dikey" style="width:348px"><div class="serit-metin">${esc(SERIT_METNI)}</div></td>
    <td class="dikey" style="width:138px"><div class="s-alan">
      <span class="s-et">SERİ</span><span class="s-kutu${seri ? "" : " bos"}">${esc(seri || "—")}</span>
    </div></td>
    <td class="cerceve-sag" style="width:232px"><div class="s-alan">
      <span class="s-et">${buyuk(tarihEtiketi)}</span><span class="s-kutu${tarihMetni ? "" : " bos"}">${esc(tarihMetni || "—")}</span>
    </div></td>
  </tr></tbody></table>

  <!-- BAŞLIK: MARKASI · FORM ADI · KODU (tek satır) -->
  <table class="izgara baslik"><tbody><tr>
    <td class="cerceve-sol dikey" style="width:64px"><div class="bas-et">MARKASI</div></td>
    <td class="dikey" style="width:110px"><div class="bas-deger">${esc(markasi)}</div></td>
    <td class="dikey" style="width:380px"><div class="bas-ad">${buyuk(formAdi)}</div></td>
    <td class="dikey" style="width:44px"><div class="bas-et">KODU</div></td>
    <td class="cerceve-sag" style="width:120px"><div class="bas-deger">${esc(kodu)}</div></td>
  </tr></tbody></table>

  <!-- FİRMA BİLGİLERİ (geniş satır) + forma özel ek alanlar -->
  <table class="izgara fb"><tbody><tr>
    <td class="cerceve-sol dikey" style="width:138px"><div class="fb-et">FİRMA BİLGİLERİ</div></td>
    <td class="cerceve-sag"><div class="fb-deger">${esc(firmaBilgisi || "—")}</div></td>
  </tr></tbody></table>
  ${firmaEk.length > 0 ? `<table class="izgara fb"><tbody><tr>
    <td class="cerceve-sol dikey" style="width:138px"><div class="fb-et">EK BİLGİLER</div></td>
    ${firmaEkHucreleri}
  </tr></tbody></table>` : ""}

  <!-- KÜNYE (4 satır · div satır layout · V6) -->
  ${kunyeSatirlari}

  <!-- KONTROL MADDELERİ (grup rowspan + numara + SVG onay/ret) -->
  ${maddeTablosu}

  <!-- NOT -->
  <table class="izgara not-kutu"><tbody><tr>
    <td class="not-et-k cerceve-sol dikey" style="width:${GRUP_W}px"><div class="not-et">NOT</div></td>
    <td class="cerceve-sag"><div class="not-metin${notlar ? "" : " bos"}">${esc(notlar || "—")}</div></td>
  </tr></tbody></table>

  <!-- İMZA BLOKLARI -->
  <table class="imzalar"><tbody><tr>
    <td style="width:355px">
      <div class="imza-k">
        <div class="imza-bas">KONTROLLERİ YAPAN</div>
        <table class="imza-ic"><tbody><tr>
          <td class="imza-et-k"><div class="imza-et">AD / SOYAD</div></td>
          <td class="imza-deger-k"><div class="imza-deger">${esc(veri.kontrolEdenAd)}</div></td>
        </tr><tr>
          <td class="imza-imza-k"><div class="imza-et">İMZA</div></td>
          <td class="imza-imza">${imzaBas(veri.kontrolEdenImza)}</td>
        </tr></tbody></table>
      </div>
    </td>
    <td style="width:8px"></td>
    <td style="width:355px">
      <div class="imza-k">
        <div class="imza-bas">FİRMA GÖREVLİSİ</div>
        <table class="imza-ic"><tbody><tr>
          <td class="imza-et-k"><div class="imza-et">AD / SOYAD</div></td>
          <td class="imza-deger-k"><div class="imza-deger">${esc(veri.firmaGorevlisiAd)}</div></td>
        </tr><tr>
          <td class="imza-imza-k"><div class="imza-et">İMZA</div></td>
          <td class="imza-imza">${imzaBas(veri.firmaGorevlisiImza)}</td>
        </tr></tbody></table>
      </div>
    </td>
  </tr></tbody></table>

  <!-- SARI İLETİŞİM KUTUSU (4 satır) + kutunun İÇİNDE V6 sürüm damgası -->
  <div class="iletisim">
    ${ILETISIM.map((s) => `<span class="il-satir">${esc(s)}</span>`).join("")}
    <div class="surum">SÜRÜM: ${esc(SURUM)}</div>
  </div>

</div></body></html>`;
}
