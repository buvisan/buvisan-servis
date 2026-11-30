// ----------------------------------------------------------------------------
// BUVİSAN — PERİYODİK BAKIM FORMU (A4 DİKEY) · V8
// ----------------------------------------------------------------------------
//  KAYNAK (tek doğruluk kaynağı): docs/periyodik-bakim-formlari.md
//    • VİNÇ PERİYODİK BAKIM FORMU              (4 grup / 32 madde)
//    • YÜK PLATFORMU PERİYODİK BAKIM FORMU     (6 grup / 32 madde)
//
//  V8 — MUTLAK KOORDİNATLI IZGARA (kolon kayması kökten imkânsız):
//    Canlı PDF'te tablo/inline-block/float layout'u kolonları kaydırıyordu:
//    "RET" başlığı en sola düşüyor, ✓/✕ işaretleri madde metninin üstüne
//    biniyor, ONAY/RET kolonları çöküyordu. Sebep: raster (html2canvas) kopya
//    penceresi daraldığında tarayıcının layout motoru hücreleri yeniden
//    akıtıyor (shrink-to-fit / sarma / yüzde hesabı).
//
//    ÇÖZÜM: HİÇ tablo, inline-block veya float YOK. Her hücre, her çizgi,
//    her ikon `position:absolute` + sabit px `left/top/width/height` ile
//    basılır. Tarayıcının layout motoruna hiç güvenilmez: hücrenin yeri
//    yalnızca üreteçteki y koordinatına bağlıdır → kolon kayması imkânsız.
//
//    1) SABİT TUVAL: `.sayfa { position:relative; width:718px; height:Hpx }`
//       (≈190mm @96dpi). H, JS döngüsünde satır satır biriktirilir ve
//       A4'ün 10mm kenarlı sınırının (≈1046px) altında kalır → tek sayfa,
//       raster büyütülmez/küçültülmez (1:1 basım).
//    2) KOLON ŞEMASI (px, SABİT): GRUP 54 · NO 22 · MADDE 440 ·
//       ONAY 101 · RET 101 = 718. ONAY kolonu her satırda x=516,
//       RET kolonu her satırda x=617 — veriden bağımsız, değişmez.
//    3) DİKEY ORTALAMA: hücre yüksekliğine EŞİT `line-height` (başka yöntem
//       yok; `vertical-align`, padding, flex hepsi raster'da oynuyordu).
//    4) İÇERİK: `white-space:nowrap; overflow:visible` → madde metni
//       SARMAZ, hücre büyümez, satır kaymaz. Sarma yalnızca serbest
//       metinlerde (madde notu, NOT kutusu).
//    5) ✓/✕ FONT DEĞİL SVG (11×11): hücrenin TAM ortasına mutlak konur
//       (left = hücreX + (101-11)/2). Font glif ölçüsü raster'da değişiyordu.
//    6) GRUP dikey etiketi: `writing-mode` YOK; SVG <text rotate(-90)>,
//       grup hücresinin ortasına mutlak konur (tarayıcı = html2canvas).
//    7) NOTLU SATIR 34px: madde metni üstte 16px, not altta 12px italik.
//    8) DIŞ ÇERÇEVE ayrı mutlak div (1.2px), hücrelerde yalnız sağ+alt çizgi.
//
//  ⚠️ Bu formda HİÇ TUTAR / ÜCRET gösterilmez (para kolonu yok).
//  ⚠️ Saf HTML + CSS — Tailwind YOK; html2canvas + jsPDF ile uyumludur.
//  ⚠️ ÖLÇÜLER PX (mm/pt YOK): html2canvas `pt`/`mm` değerlerini px gibi
//     yorumlayıp ölçeği bozuyordu.
//  ⚠️ Font Arial (sistemde garantili): iframe'de yüklenmeyen font raster'da
//     farklı metrikle çiziliyor → ölçü kayması.
//  ⚠️ Eksik alan hata vermez: boş basılır (elle doldurulacak kutu olarak kalır).
// ----------------------------------------------------------------------------

const YUK_KODU = "yuk_platformu_periyodik";

/** Üretim adresi — html2canvas logo için MUTLAK URL ister. */
const VARSAYILAN_SITE = "https://servis.buvisan.com";

/** Logo dosyası (public/) — kırpılmış turuncu marka bloğu, beyaz zeminli PNG. */
const LOGO_YOLU = "/bakim-form-logo.png";

/** V8 sürüm damgası — PDF'te alt kutunun sağ altında 6.5px basılır. */
const SURUM = "2026-11-30-V8";

/** HTML başındaki build işareti (hangi şablonun ürettiği anlaşılsın). */
const BUILD_ISARETI = "<!-- BAKIM-FORM-V8 -->";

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
//  KOLON ŞEMASI (px) — SABİT. Veri ne olursa olsun değişmez.
//   0        54   76              516        617       718
//   ├─GRUP──┤NO├──── MADDE ──────┤── ONAY ──┤── RET ──┤
//     54     22        440            101       101      = 718
// ─────────────────────────────────────────────────────────────────────────────
/** Sayfa iç genişliği (≈190mm @96dpi) */
const SAYFA_W = 718;
/** Dış çerçeve kalınlığı (px) */
const KENAR = 1.2;

/** GRUP kolonu (dikey etiket) */
const GRUP_W = 54;
/** Numara kolonu (sağa yaslı) */
const NO_W = 22;
/** Madde metni kolonu */
const MADDE_W = 440;
/** ONAY / RET kolonları (eşit) */
const SEC_W = 101;

/** Kolon x konumları — üreteçte TEK KAYNAK (satır farkı yok). */
const X_GRUP = 0; // 0
const X_NO = X_GRUP + GRUP_W; // 54
const X_MADDE = X_NO + NO_W; // 76
const X_ONAY = X_MADDE + MADDE_W; // 516
const X_RET = X_ONAY + SEC_W; // 617
/** Toplam = 718 (X_RET + SEC_W) */
const X_SON = X_RET + SEC_W; // 718

/** ✓ / ✕ ikon kutusu (px) */
const IKON = 11;

// ─────────────────────────────────────────────────────────────────────────────
//  BLOK YÜKSEKLİKLERİ (px). Toplam ≤ 1046px (A4 10mm kenar sınırı) → tek sayfa
//  ve raster 1:1 (küçültme yok, genişlik tam 190mm).
// ─────────────────────────────────────────────────────────────────────────────
const UST_H = 40; // logo + firma künyesi
const SERIT_H = 22; // sarı marka şeridi + SERİ / TARİH
const BASLIK_H = 23; // MARKASI · FORM ADI · KODU
const FB_H = 21; // FİRMA BİLGİLERİ
const KUNYE_H = 21; // künye satırı (4 satır)
const THEAD_H = 21; // madde tablosu başlığı
const ITEM_H = 19; // normal madde satırı
const NOTLU_H = 34; // notlu madde satırı (madde 16 + not 13 + nefes)
const NOT_MIN_H = 24; // NOT kutusu (tek satır)
const IMZA_H = 78; // imza bloğu (başlık 18 + ad 22 + imza 36 + çerçeve)
const ILETISIM_H = 50; // sarı iletişim kutusu (4 satır)
const ARALIK = 5; // imza / iletişim üstü boşluk

// ─────────────────────────────────────────────────────────────────────────────
//  CSS — her hücre mutlak; sınıflar yalnız tipografi/renk taşır, GEOMETRİ
//  inline `left/top/width/height/line-height` ile verilir.
// ─────────────────────────────────────────────────────────────────────────────
const css = `
  * { box-sizing: border-box; margin: 0; padding: 0; }

  @page { size: A4 portrait; margin: 38px; }

  /* V8: sabit tuval. Dar viewport'ta (html2canvas klonu 300px) bile
     .sayfa 718px kalır; içindeki her şey MUTLAK koordinatlı olduğu için
     viewport genişliği yerleşimi HİÇ etkilemez. */
  html, body {
    width: ${SAYFA_W}px;
    min-width: ${SAYFA_W}px;
    background: #fff;
  }
  body {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 10.5px;
    line-height: 1.2;
    color: #0f172a;
    background: #fff;
    -webkit-font-smoothing: antialiased;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .sayfa {
    position: relative;
    width: ${SAYFA_W}px;
    min-width: ${SAYFA_W}px;
    margin: 0 auto;
    background: #fff;
    overflow: visible;
  }

  /* ───── HÜCRE: MUTLAK KOORDİNAT ─────
     Tarayıcı layout motoru devrede değil: hücrenin yeri yalnızca inline
     left/top'tan gelir. Sağ + alt çizgi hücrenin kendisinde (komşuya
     border-left verilmez) → çift çizgi yok, kolon kayması yok. */
  .h {
    position: absolute;
    border-right: 1px solid #0f172a;
    border-bottom: 1px solid #0f172a;
    box-sizing: border-box;
    padding: 0 7px;
    font-size: 10.5px;
    white-space: nowrap;
    overflow: visible;
    color: #0f172a;
  }
  .h.nob { border-right: 0; }
  .h.nbb { border-bottom: 0; }
  .h.ctr { text-align: center; }
  .h.rgt { text-align: right; }
  .h.lbl { font-size: 8px; font-weight: 700; letter-spacing: 0.04em; color: #475569; }
  .h.val { font-weight: 700; }
  .h.num { padding: 0 6px 0 0; font-size: 8.5px; font-weight: 700; color: #94a3b8; }
  .h.sh {
    background: #f8fafc;
    font-size: 8px; font-weight: 700; letter-spacing: 0.05em;
    color: #334155; text-align: center;
  }
  .h.sh.sol { text-align: left; }
  .h.bas {
    font-size: 12.5px; font-weight: 700; letter-spacing: 0.06em;
    text-align: center;
  }
  .h.sb { background: #F5C518; }
  .h.grup { background: #f1f5f9; }
  .h.notc { background: #f8fafc; }
  .h.imzab { background: #f1f5f9; }
  .h.nm { font-size: 9.5px; font-style: italic; font-weight: 400; color: #334155; }

  /* mutlak, kenarsız kutu (metin bloğu / ikon / damga / gölge) */
  .k { position: absolute; box-sizing: border-box; white-space: nowrap; overflow: visible; }

  /* sarı iletişim kutusu */
  .ilet {
    position: absolute;
    background: #F5C518;
    border: ${KENAR}px solid #0f172a;
    box-sizing: border-box;
  }

  /* imza bloğu çerçevesi */
  .imza {
    position: absolute;
    background: #fff;
    border: 1px solid #0f172a;
    box-sizing: border-box;
  }

  .logo { position: absolute; height: 34px; width: auto; }

  @media print {
    @page { size: A4 portrait; margin: 38px; }
    body { background: #fff; }
    .sayfa { width: ${SAYFA_W}px; min-width: ${SAYFA_W}px; }
  }
`;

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
 * Hiçbiri yoksa orijinaldeki gibi BOŞ alan + kesikli yazı çizgisi basılır.
 */
function imzaBas(v: unknown): string {
  const s = String(v ?? "").trim();
  if (/^data:image\//i.test(s)) {
    return `<img src="${esc(s)}" alt="İmza" style="display:inline-block;max-height:30px;max-width:259px;margin-top:2px" />`;
  }
  if (s) {
    return `<div class="k" style="left:8px;top:8px;width:259px;font-size:10.5px;font-weight:700;line-height:18px;text-align:center">${esc(s)}</div>`;
  }
  return `<div class="k" style="left:8px;top:22px;width:259px;height:10px;border-bottom:1px dashed #94a3b8;line-height:0"></div>`;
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

// ─────────────────────────────────────────────────────────────────────────────
//  MUTLAK KOORDİNAT YARDIMCILARI
//  Tek kural: her kutu inline `left/top/width/height` alır; dikey ortalama
//  DAİMA `line-height = height`. Başka hizalama yöntemi yok.
// ─────────────────────────────────────────────────────────────────────────────
const px = (v: number): string => `${Math.round(v * 100) / 100}px`;

/** Izgaralı hücre (sağ + alt çizgi hücrenin kendisinde). */
function hucre(
  x: number,
  y: number,
  w: number,
  h: number,
  sinif = "",
  icerik = "",
  lh: number = h
): string {
  return `<div class="h${sinif ? " " + sinif : ""}" style="left:${px(x)};top:${px(y)};`
    + `width:${px(w)};height:${px(h)};line-height:${px(lh)}">${icerik}</div>`;
}

/** Kenarsız mutlak kutu (metin bloğu, ikon, damga, çizgi). */
function kutu(
  x: number,
  y: number,
  w: number,
  h: number,
  stil: string,
  icerik = "",
  lh: number = h
): string {
  return `<div class="k" style="left:${px(x)};top:${px(y)};width:${px(w)};height:${px(h)};`
    + `line-height:${px(lh)};${stil}">${icerik}</div>`;
}

/** Tam genişlik satır: verilen genişlikler sırayla dizilir (son hücre 718'e oturur). */
function diz(y: number, h: number, parcalar: Array<[number, string, string]>): string {
  let x = 0;
  let s = "";
  for (let i = 0; i < parcalar.length; i++) {
    const [w0, sinif, icerik] = parcalar[i];
    const w = i === parcalar.length - 1 ? SAYFA_W - x : w0;
    s += hucre(x, y, w, h, sinif, icerik);
    x += w;
  }
  return s;
}

/** ✓/✕ ikonu — hücrenin TAM ortasına (kayma ≤ 0.5px). */
function ikonKutu(x: number, y: number, svg: string): string {
  return `<div class="k" style="left:${px(x)};top:${px(y)};width:${IKON}px;height:${IKON}px;line-height:0">${svg}</div>`;
}

/**
 * GRUP hücresi: dikey (90° döndürülmüş) etiket — SVG.
 * `writing-mode`/`rotate(180deg)` html2canvas'ta uygulanmıyor (harfler
 * dağılıyor); SVG <text rotate(-90)> hem tarayıcıda hem raster'da aynı.
 * Etiket hücreden uzunsa viewBox korunarak KÜÇÜLTÜLÜR, hücreye ortalanır.
 */
function grupSvg(ad: string, x: number, y: number, w: number, h: number): string {
  const yazi = String(ad || "");
  const gerekli = Math.max(30, Math.round(yazi.length * 5.05 + 10));
  const icYuk = Math.max(12, Math.min(gerekli, h - 10));
  const orta = gerekli / 2;
  const sol = x + (w - 19) / 2;
  const ust = y + (h - icYuk) / 2;
  return `<div class="k" style="left:${px(sol)};top:${px(ust)};width:19px;`
    + `height:${px(icYuk)};line-height:0">`
    + `<svg width="19" height="${Math.round(icYuk)}" viewBox="0 0 19 ${gerekli}" `
    + `preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">`
    + `<text x="9.5" y="${orta}" text-anchor="middle" dominant-baseline="central" `
    + `transform="rotate(-90 9.5 ${orta})" font-family="Arial, Helvetica, sans-serif" `
    + `font-size="7" font-weight="700" letter-spacing="0.4" fill="#334155">${esc(yazi)}</text>`
    + `</svg></div>`;
}

/** Künye etiketinin ihtiyaç duyduğu min genişlik (8px Arial Bold + padding). */
function etiketMin(etiket: string): number {
  return Math.min(128, Math.max(84, String(etiket).length * 5.3 + 18));
}

/**
 * Sabit toplam (718) içinde TAM SAYI genişlik dağıtımı.
 * Artan yer DEĞER hücrelerine eşit gider (kullanıcı elle doldurur);
 * eksik varsa önce değerler, sonra etiketler kırpılır. Deterministik.
 */
function dagit(
  minler: number[],
  tipler: Array<"etiket" | "deger" | "onay">,
  toplam = SAYFA_W
): number[] {
  const w = minler.map((v) => Math.max(24, Math.round(v)));
  let fark = toplam - w.reduce((a, b) => a + b, 0);
  const degerIdx = tipler.map((t, i) => (t === "deger" ? i : -1)).filter((i) => i >= 0);
  const hedef = degerIdx.length > 0 ? degerIdx : w.map((_, i) => i);

  if (fark > 0) {
    const ek = Math.floor(fark / hedef.length);
    let kalan = fark - ek * hedef.length;
    for (const i of hedef) {
      w[i] += ek;
      if (kalan > 0) {
        w[i] += 1;
        kalan--;
      }
    }
  } else if (fark < 0) {
    let kirp = -fark;
    const sira = [...hedef, ...w.map((_, i) => i).filter((i) => !hedef.includes(i))];
    for (const i of sira) {
      if (kirp <= 0) break;
      const alt = tipler[i] === "onay" ? 40 : 44;
      const al = Math.min(kirp, Math.max(0, w[i] - alt));
      w[i] -= al;
      kirp -= al;
    }
  }
  return w;
}

/** NOT metninin kaç satır tutacağını tahmin et (9.5px Arial, satır başına ~120 karakter). */
function notSatirSayisi(metin: string): number {
  const satirBasiKapasite = 120;
  const parcalar = metin.split("\n");
  let n = 0;
  for (const p of parcalar) n += Math.max(1, Math.ceil(p.length / satirBasiKapasite));
  return Math.max(1, n);
}

// ─────────────────────────────────────────────────────────────────────────────
//  ANA ÜRETEÇ
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Periyodik bakım formu — A4 dikey, MUTLAK koordinatlı ızgara (V8).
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
  const kunyeSatirNo = Array.from(satirlar.keys()).sort((a, b) => a - b);

  const maddeler = Array.isArray(veri.maddeler) ? veri.maddeler : [];
  const gruplar = maddeGruplari(maddeler);

  const firmaEk = Array.isArray(veri.firmaEk) ? veri.firmaEk : [];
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

  const par: string[] = [];
  /** Dikey imleç — TEK kaynak. Her blok y'yi kendi yüksekliği kadar artırır. */
  let y = 0;

  // ── 1) ÜST: turuncu buvisan marka bloğu (tek <img>) + firma künyesi ────────
  par.push(diz(y, UST_H, [[214, "", ""], [SAYFA_W - 214, "", ""]]));
  par.push(
    `<img class="logo" src="${esc(SITE + LOGO_YOLU)}" alt="BUVİSAN" style="left:9px;top:4px" />`
  );
  {
    const satirlar3: Array<[number, number, number, number]> = [
      [3, 12, 9.8, 700],
      [15, 11, 8.1, 400],
      [26, 11, 8.1, 400],
    ];
    satirlar3.forEach(([ust, hh, fs, fw], i) => {
      par.push(
        kutu(
          214,
          y + ust,
          SAYFA_W - 214,
          hh,
          `text-align:right;padding-right:9px;font-size:${fs}px;font-weight:${fw};`
            + `color:${i === 0 ? "#0f172a" : "#334155"};letter-spacing:0.02em`,
          esc(FIRMA_KUNYESI[i]),
          hh
        )
      );
    });
  }
  y += UST_H;

  // ── 2) SARI MARKA ŞERİDİ + SERİ / KONTROL TARİHİ ──────────────────────────
  par.push(
    diz(y, SERIT_H, [
      [348, "sb", `<span style="font-size:9px;font-weight:700;letter-spacing:0.03em">${esc(SERIT_METNI)}</span>`],
      [138, "sb", ""],
      [SAYFA_W - 348 - 138, "sb", ""],
    ])
  );
  {
    // SERİ: etiket sağa yaslı → beyaz kutu (mutlak)
    const kutuW = 96;
    const kutuX = 486 - 8 - kutuW; // 382
    par.push(
      kutu(352, y, kutuX - 352 - 6, SERIT_H,
        "text-align:right;font-size:8px;font-weight:700;letter-spacing:0.04em",
        "SERİ", SERIT_H)
    );
    par.push(
      kutu(kutuX, y + 3, kutuW, 16,
        "background:#fff;border:1.2px solid #0f172a;text-align:center;font-size:9.5px;"
          + "font-weight:700" + (seri ? "" : ";color:#94a3b8"),
        esc(seri || "—"), 16)
    );
    // KONTROL TARİHİ: etiket sağa yaslı → beyaz kutu (mutlak)
    const kutu2W = 126;
    const kutu2X = SAYFA_W - 8 - kutu2W; // 584
    par.push(
      kutu(490, y, kutu2X - 490 - 6, SERIT_H,
        "text-align:right;font-size:8px;font-weight:700;letter-spacing:0.04em",
        buyuk(tarihEtiketi), SERIT_H)
    );
    par.push(
      kutu(kutu2X, y + 3, kutu2W, 16,
        "background:#fff;border:1.2px solid #0f172a;text-align:center;font-size:9.5px;"
          + "font-weight:700" + (tarihMetni ? "" : ";color:#94a3b8"),
        esc(tarihMetni || "—"), 16)
    );
  }
  y += SERIT_H;

  // ── 3) BAŞLIK: MARKASI · FORM ADI · KODU (tek satır) ──────────────────────
  par.push(
    diz(y, BASLIK_H, [
      [64, "lbl", "MARKASI"],
      [110, "val", esc(markasi)],
      [380, "bas", buyuk(formAdi)],
      [44, "lbl", "KODU"],
      [SAYFA_W - 64 - 110 - 380 - 44, "val", esc(kodu)],
    ])
  );
  y += BASLIK_H;

  // ── 4) FİRMA BİLGİLERİ (+ forma özel ek alanlar) ──────────────────────────
  par.push(
    diz(y, FB_H, [
      [138, "lbl", "FİRMA BİLGİLERİ"],
      [SAYFA_W - 138, "val", esc(firmaBilgisi || "—")],
    ])
  );
  y += FB_H;

  if (firmaEk.length > 0) {
    const tipler: Array<"etiket" | "deger" | "onay"> = ["etiket"];
    const minler: number[] = [104];
    for (const e of firmaEk) {
      tipler.push("etiket", "deger");
      minler.push(etiketMin(e?.etiket || ""), 66);
    }
    const w = dagit(minler, tipler);
    let x = 0;
    w.forEach((ww, i) => {
      if (tipler[i] === "etiket") {
        const et = i === 0 ? "EK BİLGİLER" : String(firmaEk[(i - 1) / 2]?.etiket || "");
        par.push(hucre(x, y, ww, FB_H, "lbl", i === 0 ? et : buyuk(et)));
      } else {
        const ek = firmaEk[i / 2 - 1];
        par.push(hucre(x, y, ww, FB_H, "val", esc(ek?.deger)));
      }
      x += ww;
    });
    y += FB_H;
  }

  // ── 5) KÜNYE (4 satır · etiket/değer çiftleri · sabit 718 dağıtımı) ───────
  for (const no of kunyeSatirNo) {
    const hucreler = satirlar.get(no) || [];
    const tipler: Array<"etiket" | "deger" | "onay"> = [];
    const minler: number[] = [];
    const alanSirasi: BakimFormuAlani[] = [];
    for (const a of hucreler) {
      if (String(a.tip || "") === "onay_ret") {
        tipler.push("onay");
        minler.push(56);
        alanSirasi.push(a);
      } else {
        tipler.push("etiket", "deger");
        minler.push(etiketMin(a.etiket), 66);
        alanSirasi.push(a, a);
      }
    }
    const w = dagit(minler, tipler);
    let x = 0;
    w.forEach((ww, i) => {
      const a = alanSirasi[i];
      if (tipler[i] === "etiket") {
        par.push(hucre(x, y, ww, KUNYE_H, "lbl", buyuk(a?.etiket)));
      } else if (tipler[i] === "deger") {
        par.push(hucre(x, y, ww, KUNYE_H, "val", esc(a ? kunyeDegeri(kunye, a) : "")));
      } else {
        // ONAY / RET kutusu: etiket sağa yaslı + 9×9 boş kutu (mutlak)
        par.push(hucre(x, y, ww, KUNYE_H, "", ""));
        par.push(
          kutu(x + 2, y, ww - 22, KUNYE_H,
            "text-align:right;font-size:7.5px;font-weight:700;letter-spacing:0.03em;color:#334155",
            buyuk(a?.etiket), KUNYE_H)
        );
        par.push(
          kutu(x + ww - 16, y + (KUNYE_H - 9) / 2, 9, 9,
            "border:1.2px solid #0f172a;background:#fff", "", 9)
        );
      }
      x += ww;
    });
    y += KUNYE_H;
  }

  // ── 6) MADDE BAŞLIĞI (GRUP | # | KONTROL MADDESİ | ONAY | RET) ────────────
  par.push(
    hucre(X_GRUP, y, GRUP_W, THEAD_H, "sh", "GRUP")
      + hucre(X_NO, y, NO_W, THEAD_H, "sh", "")
      + hucre(X_MADDE, y, MADDE_W, THEAD_H, "sh sol", "KONTROL MADDESİ")
      + hucre(X_ONAY, y, SEC_W, THEAD_H, "sh", "ONAY")
      + hucre(X_RET, y, SEC_W, THEAD_H, "sh", "RET")
  );
  y += THEAD_H;

  // ── 7) MADDELER ───────────────────────────────────────────────────────────
  //  GRUP: grup başına TEK uzun hücre (satırlar arasında çizgi yok).
  //  Her satırda NO / MADDE / ONAY / RET hücreleri x konumları SABİT:
  //  X_NO=54 · X_MADDE=76 · X_ONAY=516 · X_RET=617 (kolon kayması imkânsız).
  for (const g of gruplar) {
    const gy = y;
    const gh = g.items.reduce((t, m) => t + (maddeNotu(m) ? NOTLU_H : ITEM_H), 0);
    par.push(hucre(X_GRUP, gy, GRUP_W, gh, "grup", ""));
    par.push(grupSvg(g.ad, X_GRUP, gy, GRUP_W, gh));

    g.items.forEach((m, i) => {
      const notu = maddeNotu(m);
      const h = notu ? NOTLU_H : ITEM_H;
      const onay = onayMi(m?.sonuc);
      const ret = retMi(m?.sonuc);

      // numara (sağa yaslı, küçük)
      par.push(hucre(X_NO, y, NO_W, h, "num rgt", `${i + 1}.`));

      if (!notu) {
        par.push(hucre(X_MADDE, y, MADDE_W, h, "", esc(m?.madde)));
      } else {
        // NOTLU SATIR: madde metni üstte 16px, not altta 12px (italik)
        par.push(hucre(X_MADDE, y, MADDE_W, h, "", ""));
        par.push(
          kutu(X_MADDE + 7, y + 3, MADDE_W - 14, 16,
            "font-size:10.5px;color:#0f172a", esc(m?.madde), 16)
        );
        par.push(
          kutu(X_MADDE + 7, y + 18.5, MADDE_W - 14, 12,
            "font-size:9.5px;font-style:italic;color:#334155", esc(notu), 12)
        );
      }

      // ONAY / RET hücre çerçeveleri (ikon yoksa boş kalır)
      par.push(hucre(X_ONAY, y, SEC_W, h, "", ""));
      par.push(hucre(X_RET, y, SEC_W, h, "", ""));

      // ✓ / ✕ — hücrenin TAM ortası (çerçevelerden SONRA → üstte kalır)
      const ikonUst = notu ? 5.5 : (h - IKON) / 2;
      if (onay) par.push(ikonKutu(X_ONAY + (SEC_W - IKON) / 2, y + ikonUst, ikonOnay()));
      if (ret) par.push(ikonKutu(X_RET + (SEC_W - IKON) / 2, y + ikonUst, ikonRet()));

      y += h;
    });
  }

  // ── 8) NOT KUTUSU (serbest metin — tek/çok satır) ─────────────────────────
  {
    const satirAdet = notlar ? notSatirSayisi(notlar) : 1;
    const h = satirAdet <= 1 ? NOT_MIN_H : NOT_MIN_H + (satirAdet - 1) * 11.5;
    const metinH = satirAdet * 11.5;
    par.push(hucre(0, y, GRUP_W, h, "notc ctr lbl", "NOT"));
    par.push(hucre(GRUP_W, y, SAYFA_W - GRUP_W, h, "", ""));
    par.push(
      kutu(GRUP_W + 9, y + (h - metinH) / 2, SAYFA_W - GRUP_W - 18, metinH,
        `font-size:9.5px;line-height:${px(11.5)};white-space:pre-wrap;word-break:normal;`
          + `overflow:visible` + (notlar ? "" : ";color:#94a3b8"),
        esc(notlar || "—"), 11.5)
    );
    y += h;
  }

  // ── 9) İMZA BLOKLARI (iki eşit kutu · mutlak) ────────────────────────────
  y += ARALIK;
  {
    const KUTU_W = 355;
    const IMZA_BAS_H = 18;
    const IMZA_AD_H = 22;
    const IMZA_ALAN_H = IMZA_H - 2 - IMZA_BAS_H - IMZA_AD_H; // 36
    const etiketler: Array<[string, string | undefined, string | undefined]> = [
      ["KONTROLLERİ YAPAN", veri.kontrolEdenAd, veri.kontrolEdenImza],
      ["FİRMA GÖREVLİSİ", veri.firmaGorevlisiAd, veri.firmaGorevlisiImza],
    ];
    etiketler.forEach(([bas, ad, imza], idx) => {
      const x = idx * (KUTU_W + 8); // 0 · 363
      par.push(`<div class="imza" style="left:${px(x)};top:${px(y)};width:${KUTU_W}px;height:${IMZA_H}px"></div>`);
      par.push(hucre(x + 1, y + 1, KUTU_W - 2, IMZA_BAS_H, "imzab nob ctr", bas, IMZA_BAS_H));
      par.push(hucre(x + 1, y + 1 + IMZA_BAS_H, 78, IMZA_AD_H, "lbl", "AD / SOYAD"));
      par.push(hucre(x + 79, y + 1 + IMZA_BAS_H, KUTU_W - 80, IMZA_AD_H, "val nob", esc(ad)));
      par.push(hucre(x + 1, y + 1 + IMZA_BAS_H + IMZA_AD_H, 78, IMZA_ALAN_H, "lbl nob nbb", "İMZA"));
      par.push(hucre(x + 79, y + 1 + IMZA_BAS_H + IMZA_AD_H, KUTU_W - 80, IMZA_ALAN_H, "nob nbb", imzaBas(imza)));
    });
    y += IMZA_H;
  }

  // ── 10) SARI İLETİŞİM KUTUSU + SÜRÜM DAMGASI (V8) ────────────────────────
  y += ARALIK;
  {
    par.push(`<div class="ilet" style="left:0;top:${px(y)};width:${X_SON}px;height:${ILETISIM_H}px"></div>`);
    ILETISIM.forEach((satir, i) => {
      par.push(
        kutu(0, y + 2 + i * 11, SAYFA_W, 11,
          "text-align:center;padding:0 120px;font-size:8.5px;font-weight:700",
          esc(satir), 11)
      );
    });
    par.push(
      kutu(560, y + ILETISIM_H - 13, SAYFA_W - 560 - 6, 10,
        "text-align:right;font-size:6.5px;font-weight:700;letter-spacing:0.04em;color:#475569",
        `SÜRÜM: ${esc(SURUM)}`, 10)
    );
    y += ILETISIM_H;
  }

  const H = y;

  // ── DIŞ ÇERÇEVE: tek mutlak div (1.2px) — hücrelerin üstüne çizilir ──────
  par.push(
    `<div class="k" style="left:0;top:0;width:${X_SON}px;height:${H}px;`
      + `border:${KENAR}px solid #0f172a;box-sizing:border-box"></div>`
  );

  return `${BUILD_ISARETI}<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8">
<title>${esc(formAdi)}${seri ? " - " + esc(seri) : ""}</title><style>${css}</style></head>
<body><div class="sayfa" style="height:${px(H)}">
${par.join("\n")}
</div></body></html>`;
}
