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
//    6) Maddeler: GRUP (dikey etiket) | KONTROL MADDESİ | ONAY | RET
//                 + maddenin altında personel notu (madde_notu, italik)
//    7) NOT     : geniş serbest metin kutusu
//    8) İmzalar : KONTROLLERİ YAPAN · FİRMA GÖREVLİSİ (AD/SOYAD + İMZA)
//                 imza dataURL ise <img> (max 40px), yoksa kesikli boş satır
//    9) Alt     : sarı iletişim kutusu (4 satır, servis@buvisan.com)
//                 + kutunun İÇİNDE, sağa yaslı 7px `SÜRÜM: 2026-11-27-V5` damgası
//                 (hangi build'in ürettiği PDF'ten anlaşılsın) — sayfa sonundan
//                 en az 8px yukarıda kalır, raster/PDF'te kesilmez.
//
//  ⚠️ Bu formda HİÇ TUTAR / ÜCRET gösterilmez (para kolonu yok).
//  ⚠️ Saf HTML + CSS — Tailwind YOK; html2canvas + jsPDF ile uyumludur.
//  ⚠️ ÖLÇÜLER PX (mm/pt YOK): html2canvas `pt`/`mm` değerlerini px gibi
//     yorumlayıp font/padding ölçeğini bozuyordu. Tüm ölçüler sabit px.
//  ⚠️ V5 — TABLOSUZ SATIR LAYOUT'U (künye + maddeler):
//     html2canvas tablo hücresinde dikey ortalamayı UYGULAMIYOR: `vertical-align`
//     yok sayılıyor, `padding-top` ile kurulan ortalama ise metni satır
//     çizgisine yaklaştırıyordu (20px satırda alt çizgiye 2.0-2.7px kalıyor,
//     kullanıcı PDF'inde "yazı çizgiye biniyor" olarak görünüyordu).
//     Yeni kural — DİKEY ORTALAMA = LINE-HEIGHT:
//       satır : <div class="satir" style="height:Npx">  (yalnız border-bottom)
//       hücre : display:inline-block · SABİT px genişlik · height:100%
//               · line-height = N-1 (satırın 1px'lik alt çizgisi düşülmüş iç
//               yüksekliği) → metin satır kutusunda TAM ortada.
//       Satırda `font-size:0` → inline-block'lar arasında boşluk kalmaz,
//       hücre genişlikleri toplamı satır genişliğine TAM eşit olur.
//     `vertical-align`, `padding-top`, `flex` ile ortalama KULLANILMAZ.
//  ⚠️ GRUP kolonu rowspan yerine FLOAT: solda `float:left` dikey etiket div'i
//     (height = grup yüksekliği, arka plan + sağ/sol/alt çizgi), sağda
//     `margin-left:64px` satır bloğu. `float` html2canvas'ta destekleniyor
//     (yerleşimi Chrome klonda yapar), `flex` desteklenmiyor.
//  ⚠️ Font Arial (sistemde garantili) — Segoe UI iframe'de yüklenmezse
//     html2canvas metni ölçülenden farklı metrikle çizer (kayma).
//  ⚠️ Tek sayfa: toplam yükseklik ≈1060px (< 1080px sınırı, A4 ≈1122px)
//     → `lib/yazdirPaylas.ts` raster sonrası ÖLÇÜLEN yükseklik > 1122px ise
//     oransal küçültür, damga ve alt çizgiler sayfa kenarından kesilmez.
//  ⚠️ Eksik alan hata vermez: boş basılır (elle doldurulacak kutu olarak kalır).
// ----------------------------------------------------------------------------

const YUK_KODU = "yuk_platformu_periyodik";

/** Üretim adresi — html2canvas logo için MUTLAK URL ister. */
const VARSAYILAN_SITE = "https://servis.buvisan.com";

/** Logo dosyası (public/) — kırpılmış turuncu marka bloğu, beyaz zeminli PNG. */
const LOGO_YOLU = "/bakim-form-logo.png";

/** V5 sürüm damgası — PDF'te alt kutunun sağ altında 7px basılır. */
const SURUM = "2026-11-27-V5";

/** HTML başındaki build işareti (hangi şablonun ürettiği anlaşılsın). */
const BUILD_ISARETI = "<!-- BAKIM-FORM-V5 -->";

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
//  ÖLÇÜLER (px) — tek yerden yönetilir. Toplam yükseklik ≤ 1080px olmalı:
//  A4 @96dpi = 1122px; 1080 sınırı damga + alt çizgiler için ~42px pay bırakır.
// ─────────────────────────────────────────────────────────────────────────────
/** .sayfa iç genişliği (≈190mm @96dpi) */
const SAYFA_W = 718;
/** Madde satırı yüksekliği — 32 madde tek sayfaya sığsın (20px denenmişti: 1095px) */
const SATIR_H = 19;
/**
 * METİN DİKEY PAYI (px): hücre line-height = (satır iç yüksekliği − pay).
 * RASTER ÖLÇÜMÜ (test-v5.png): `line-height = iç yükseklik` ile metin
 * Chrome'un çizdiği yerin ~1.2px ALTINA düşüyordu (html2canvas taban çizgisi
 * ölçümü); alt çizgiye 2.0px, notlu satırda 1.3px kalıyordu. 2px pay metni
 * yukarı çekip üst/alt boşluğu dengeliyor (ölçüm: üst 4.7 / alt 3.0 px). */
const METIN_PAY = 2;
/** Notlu madde satırı: 2px üst boşluk + 16px madde + 14px not = 32px iç + 1px çizgi */
const NOTLU_H = 33;
/** Madde bloğu başlık satırı */
const BASLIK_H = 18;
/** GRUP kolonu (dikey etiket) */
const GRUP_W = 64;
/** ONAY / RET kolonları */
const SEC_W = 86;
/** Madde metni kolonu */
const MADDE_W = SAYFA_W - GRUP_W - SEC_W * 2; // 482
/** Grup kolonu çıktıktan sonra satır iç genişliği */
const MADDE_IC = SAYFA_W - GRUP_W; // 654
/** Künye satırı yüksekliği */
const KUNYE_H = 21;
/** Künye ONAY/RET kutusu */
const K_ONAY_GENIS = 45;
/** Künye değer hücresi alt sınırı */
const K_EN_AZ_DEGER = 53;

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
//  CSS — RASTER-SAFE (TAMAMI px). Künye + maddeler TABLOSUZ: satır div'i +
//  inline-block hücre + line-height ile dikey ortalama (V5).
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

  /* ───── ÜST BLOKLAR: üst / şerit / başlık / firma bilgileri / not / imza ─────
     Bunlar tek satırlık bloklar; hücre içi metin padding ile konumlanır ve
     html2canvas padding'i doğru uygular. Künye + maddeler ARTIK TABLO DEĞİL. */
  table { width: 100%; border-collapse: separate; border-spacing: 0; table-layout: fixed; }
  td, th {
    vertical-align: top;
    white-space: normal;
    /* ⚠️ word-break: normal — break-word html2canvas'ta etiketleri ORTADAN
       bölüyor ("MARKAS / I"); serbest metin hücrelerinde aşağıda açılır. */
    word-break: normal;
    overflow-wrap: break-word;
  }
  .blok td, .blok th { border-right: 1px solid #111; border-bottom: 1px solid #111; }
  .blok tr > *:first-child { border-left: 1px solid #111; }
  .blok tr:first-child > * { border-top: 1px solid #111; }
  .blok.bitisik tr:first-child > * { border-top: 0; }

  /* ───── V5: TABLOSUZ SATIR (künye + maddeler) ─────
     Satır: sabit px yükseklik + yalnız alt çizgi. Hücre: inline-block, sabit px
     genişlik, height:100%, line-height = satır iç yüksekliği (satırH-1).
     DİKEY ORTALAMA SADECE line-height İLE — vertical-align / padding-top YOK. */
  .satir {
    position: relative;
    font-size: 0;              /* inline-block'lar arası boşluk = 0 */
    border-bottom: 1px solid #111;
  }
  .hucre {
    display: inline-block;
    vertical-align: top;
    height: 100%;
    padding: 0 6px;
    border-right: 1px solid #111;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-size: 11.3px;
    font-weight: 600;
  }
  .hucre.sol { border-left: 1px solid #111; }   /* satırın sol kenar çizgisi */
  .hucre.orta { text-align: center; padding: 0; }

  /* ───── ÜST: turuncu marka bloğu (tek <img>) · firma künyesi ───── */
  .ust { border-bottom: 2px solid #111; }
  .ust td { padding: 0 0 2px; }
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

  /* ───── KÜNYE (V5 · div satır) ───── */
  .k-et { color: #111; }
  /* ONAY / RET: etiket üstte + 8px kutu altta (satır içi blok, dikey ortalama
     line-height ile; kutu 2px üst boşluktan sonra gelir) */
  .k-onay-et { font-size: 7.7px; font-weight: 900; line-height: 8px; white-space: nowrap; }
  .k-kutu { width: 8px; height: 8px; border: 1px solid #111; margin: 1px auto 0; }

  /* ───── MADDE BLOĞU (V5 · div satır + float grup etiketi) ─────
     ⚠️ Sarmalayıcıya border-top VERİLMEZ: bloğun üst çizgisi künye son
     satırının border-bottom'ıdır (ikisi 2px kalın çizgi yapıyordu). */
  .grup { position: relative; }
  /* Dikey grup etiketi: rowspan yerine float; yükseklik = grup satır toplamı */
  .grup-et {
    float: left;
    width: 64px;
    background: #e5e7eb;
    border-left: 1px solid #111;
    border-right: 1px solid #111;
    border-bottom: 1px solid #111;
    text-align: center;
  }
  .grup-satirlar { margin-left: 64px; }
  /* Grup etiketi dikey yazı: harfler 90° döndürülmüş, alttan üste okunur.
     html2canvas writing-mode/transform uygulamadığı için (PDF bu yolla üretiliyor)
     etiket SVG <text rotate(-90)> ile basılır — tarayıcıda da PDF'te de aynı.
     ⚠️ SVG MUTLAKA inline-block: html2canvas block seviye <svg>'yi hiç
     rasterlemiyor (etiket PDF'te kayboluyordu). Sarmalayıcı line-height:0 →
     satır kutusu tam SVG yüksekliği, dikey ortalama padding-top ile. */
  .grup-ic { display: block; line-height: 0; }
  .grup-svg { display: inline-block; vertical-align: top; }

  /* Madde metni: notlu satırda 16px satır, not 12px → 1+16+12 = 29px (32px iç) */
  .m-metin { display: block; font-size: 11.3px; font-weight: 600; line-height: 16px; margin: 0; }
  .m-not {
    display: block; margin: 0; font-size: 10px; font-style: italic;
    font-weight: 600; line-height: 12px; color: #555;
  }
  .m-no { font-weight: 700; }

  /* ───── NOT KUTUSU ───── */
  .not-et {
    width: 76px; text-align: center; font-size: 9.3px; font-weight: 900;
    letter-spacing: 0.8px;
  }
  .not-metin {
    height: 26px; padding: 2px 8px; font-size: 10.4px; font-weight: 600;
    line-height: 13px; white-space: pre-wrap; word-break: break-word;
  }

  /* ───── İMZA BLOKLARI (flex yok → tablo) ───── */
  .imzalar { margin-top: 7px; }
  .imzalar > tbody > tr > td { width: 50%; padding: 0; }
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

  /* ───── SARI İLETİŞİM KUTUSU (4 satır) + SÜRÜM DAMGASI (V5) ─────
     Damga kutunun İÇİNDE, akışta, sağa yaslı ve altta 7px boşlukla: sayfa
     sonundan ~9px yukarıda kalır → hiçbir raster/PDF'te kesilmez. */
  .iletisim {
    margin-top: 7px;
    background: #F5C518;
    border: 1px solid #111;
    padding: 2px 8px 0;
    text-align: center;
    font-size: 8px; font-weight: 800; line-height: 10px;
  }
  .il-satir { display: block; }
  .surum {
    display: block; margin: 1px 0 0; padding: 0 0 7px;
    text-align: right;
    font-size: 7px; color: #7a7a7a; font-weight: 400; line-height: 9px;
  }

  @media print {
    @page { size: A4 portrait; margin: 38px; }
    body { background: #fff; }
    .sayfa { width: 718px; }
    tr, .satir, .grup { page-break-inside: avoid; }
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

/** Maddenin personel notu (varsa satır notlu satır olur). */
function maddeNotu(m: BakimFormuMaddesi): string {
  return String(m?.notu ?? m?.madde_notu ?? "").trim();
}

/**
 * GRUP hücresi: dikey (90° döndürülmüş) etiket — SVG ile.
 * html2canvas `writing-mode` + `rotate(180deg)` uygulamıyor (harfler dağılıyor);
 * SVG <text rotate(-90)> hem tarayıcıda hem html2canvas/PDF çıktısında aynı.
 * V5: hücre = float div (height = grup yüksekliği) → etiket dikey ortalanır,
 * etiket hücreden uzunsa SVG viewBox korunarak KÜÇÜLTÜLÜR.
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

// ─────────────────────────────────────────────────────────────────────────────
//  V5 SATIR ÜRETİCİLERİ — tablo YOK.
// ─────────────────────────────────────────────────────────────────────────────

type HucreTanimi = {
  /** px genişlik (yuvarlanır; satır toplamı `toplam`a tamamlanır) */
  w: number;
  /** hücre içeriği (kaçışlı HTML) */
  ic: string;
  /** ek sınıf: "sol" (sol çizgi) · "orta" (ortala, padding 0) */
  sinif?: string;
  /**
   * ek inline stil. `line-height` buraya yazılırsa satırın line-height'ını
   * EZER (notlu madde hücresi `line-height:normal` kullanır).
   */
  stil?: string;
  /**
   * line-height düzeltmesi (px): hücre line-height = (satır iç yüksekliği - pay).
   * RASTER ÖLÇÜMÜ: html2canvas metni Chrome'un çizdiği yerin ~1.2px ALTINA
   * basıyor; 2px pay metni yukarı çekip üst/alt boşluğu dengeliyor.
   * Simge hücreleri (✓ / ✕) pay:0 kullanır — glif kendi içinde ortalanır.
   */
  pay?: number;
};

/**
 * TEK SATIR: `<div class="satir" style="height:Npx">` + inline-block hücreler.
 * • Satır yüksekliği sabit px; yalnızca 1px alt çizgi (border-bottom).
 * • Her hücre `height:100%` + `line-height` → metin satır ortasında.
 * • `font-size:0` satırda → inline-block boşlukları sıfır, genişlikler toplamı
 *   satır genişliğine eşit (tek px bile kaymaz).
 */
function divSatir(
  hucreler: HucreTanimi[],
  yukseklik: number,
  secenek: { solKenar?: boolean; toplam?: number; ekSinif?: string } = {}
): string {
  const toplamW = secenek.toplam || SAYFA_W;
  const icYuk = yukseklik - 1; // 1px alt çizgi iç yüksekliğe girmez
  const genislikler = hucreler.map((h) => Math.max(1, Math.round(h.w)));
  // Yuvarlama artığını SON hücreye ekle → satır tam olarak toplamW olur
  const fark = toplamW - genislikler.reduce((t, w) => t + w, 0);
  genislikler[genislikler.length - 1] = Math.max(
    1,
    genislikler[genislikler.length - 1] + fark
  );
  const ic = hucreler
    .map((h, i) => {
      const sinif =
        "hucre"
        + (secenek.solKenar && i === 0 ? " sol" : "")
        + (h.sinif ? " " + h.sinif : "");
      const pay = h.pay === undefined ? METIN_PAY : h.pay;
      const stil = `width:${genislikler[i]}px;line-height:${icYuk - pay}px`
        + (h.stil ? ";" + h.stil : "");
      return `<div class="${sinif}" style="${stil}">${h.ic}</div>`;
    })
    .join("");
  const ek = secenek.ekSinif ? " " + secenek.ekSinif : "";
  return `<div class="satir${ek}" style="height:${yukseklik}px">${ic}</div>`;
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

  // Künye hücre genişlikleri (px). Etiket hücresi metne göre ölçülür; kalan
  // alan değer hücrelerine eşit dağıtılır. 7.7px Arial Bold büyük harf
  // ortalaması ≈ 5.75px/karakter (+ 2x6px padding + çerçeve + pay).
  const etiketGenisligi = (etiket: string) =>
    Math.min(144, Math.max(45, String(etiket).length * 5.75 + 21));

  const kunyeSatirlari = Array.from(satirlar.keys())
    .sort((a, b) => a - b)
    .map((no) => {
      const hucreler = satirlar.get(no) || [];
      const etiketler = hucreler.filter((a) => String(a.tip || "") !== "onay_ret");
      const onayAdet = hucreler.length - etiketler.length;
      const etiketToplam = etiketler.reduce((t, a) => t + etiketGenisligi(a.etiket), 0);
      const kalan = SAYFA_W - etiketToplam - onayAdet * K_ONAY_GENIS;
      const degerGenis =
        etiketler.length > 0 ? Math.max(K_EN_AZ_DEGER, kalan / etiketler.length) : 0;

      // Satırdaki hücreler TANIM SIRASINA göre (etiket, değer, [ONAY], [RET])
      const tanimlar: HucreTanimi[] = hucreler.map((a) => {
        if (String(a.tip || "") === "onay_ret") {
          return {
            w: K_ONAY_GENIS,
            sinif: "orta",
            stil: "line-height:normal;padding:2px 0 0",
            ic:
              `<div class="k-onay-et">${esc(a.etiket)}</div>`
              + `<div class="k-kutu"></div>`,
          };
        }
        return {
          w: etiketGenisligi(a.etiket),
          stil: "font-size:7.7px;font-weight:900",
          ic: esc(a.etiket),
        };
      });
      // Değer hücreleri: her metin hücresinden hemen sonra
      const sirali: HucreTanimi[] = [];
      hucreler.forEach((a, i) => {
        sirali.push(tanimlar[i]);
        if (String(a.tip || "") !== "onay_ret") {
          sirali.push({
            w: degerGenis,
            stil: "font-size:10.9px;font-weight:800",
            ic: esc(kunyeDegeri(kunye, a)),
          });
        }
      });
      return divSatir(sirali, KUNYE_H, { solKenar: true });
    })
    .join("");

  const maddeler = Array.isArray(veri.maddeler) ? veri.maddeler : [];
  const gruplar = maddeGruplari(maddeler);

  // ───── Madde bloğu başlığı (GRUP | KONTROL MADDESİ | ONAY | RET) ─────
  //     8.8px başlık yazısı raster ölçümünde satırın ÜSTÜNE kaçıyordu
  //     (üst 2.0 / alt 7.3 px) → hücrelere 2px üst padding verilip line-height
  //     15px'e çekilir: metin ~4.0px aşağı iner (üst ~4.0 / alt ~5.3 px),
  //     satır kutusu içeriğe tam oturur (taşma bayrağı yok).
  const maddeBasligi = divSatir(
    [
      {
        w: GRUP_W, sinif: "orta",
        stil: "font-size:8px;font-weight:900;letter-spacing:0.2px;padding-top:2px",
        ic: "GRUP",
      },
      {
        w: MADDE_W,
        stil: "font-size:8.8px;font-weight:900;letter-spacing:0.6px;padding-top:2px",
        ic: "KONTROL MADDESİ",
      },
      {
        w: SEC_W, sinif: "orta",
        stil: "font-size:8.8px;font-weight:900;letter-spacing:0.6px;padding-top:2px",
        ic: "ONAY",
      },
      {
        w: SEC_W, sinif: "orta",
        stil: "font-size:8.8px;font-weight:900;letter-spacing:0.6px;padding-top:2px",
        ic: "RET",
      },
    ],
    BASLIK_H,
    { solKenar: true }
  );

  // ───── Gruplar: solda FLOAT dikey etiket, sağda satırlar (margin-left:64) ─────
  const maddeGruplari_html = gruplar
    .map((g) => {
      const grupYuk = g.items.reduce((t, m) => t + (maddeNotu(m) ? NOTLU_H : SATIR_H), 0);
      const satirlarHtml = g.items
        .map((m, i) => {
          const notu = maddeNotu(m);
          const onay = onayMi(m?.sonuc);
          const ret = retMi(m?.sonuc);
          const numara = `<span class="m-no">${i + 1}.</span> `;
          const maddeTanim: HucreTanimi = notu
            ? {
                w: MADDE_W,
                // line-height:normal → madde (16px) + not (12px) tek blok
                stil: "text-align:left;line-height:normal;padding:1px 6px 0",
                ic:
                  `<div class="m-metin">${numara}${esc(m?.madde)}</div>`
                  + `<div class="m-not">${esc(notu)}</div>`,
              }
            : {
                w: MADDE_W,
                stil: "text-align:left",
                ic: `${numara}${esc(m?.madde)}`,
              };
          return divSatir(
            [
              maddeTanim,
              {
                w: SEC_W, sinif: "orta", pay: 0,
                stil: "font-size:14px;font-weight:900",
                ic: onay ? "✓" : "",
              },
              {
                w: SEC_W, sinif: "orta", pay: 0,
                stil: "font-size:14px;font-weight:900",
                ic: ret ? "✕" : "",
              },
            ],
            notu ? NOTLU_H : SATIR_H,
            { toplam: MADDE_IC }
          );
        })
        .join("");
      return `<div class="grup">`
        + `<div class="grup-et" style="height:${grupYuk}px">${grupEtiketi(g.ad, grupYuk)}</div>`
        + `<div class="grup-satirlar">${satirlarHtml}</div>`
        + `</div>`;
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

  return `${BUILD_ISARETI}<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8">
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

  <!-- KÜNYE (4 satır · div satır layout · V5) -->
  ${kunyeSatirlari}

  <!-- KONTROL MADDELERİ (div satır layout · V5 · grup etiketi float) -->
  <div class="maddeler">
    ${maddeBasligi}
    ${maddeGruplari_html}
  </div>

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

  <!-- SARI İLETİŞİM KUTUSU (4 satır) + kutunun İÇİNDE V5 sürüm damgası -->
  <div class="iletisim">
    ${ILETISIM.map((s) => `<span class="il-satir">${esc(s)}</span>`).join("")}
    <div class="surum">SÜRÜM: ${esc(SURUM)}</div>
  </div>

</div></body></html>`;
}
