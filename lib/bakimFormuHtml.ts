// ----------------------------------------------------------------------------
// BUVİSAN — PERİYODİK BAKIM FORMU (A4 DİKEY) 📋
// ----------------------------------------------------------------------------
//  KAYNAK (tek doğruluk kaynağı): docs/periyodik-bakim-formlari.md
//    • VİNÇ PERİYODİK BAKIM FORMU              (4 grup / 32 madde)
//    • YÜK PLATFORMU PERİYODİK BAKIM FORMU     (6 grup / 32 madde)
//
//  NE BASAR?
//    1) Üst     : solda buvisan wordmark · sağda ZM amblemi · firma künyesi (3 satır)
//    2) Şerit   : sarı (#F5C518) marka şeridi + SERİ / KONTROL TARİHİ kutuları
//    3) Başlık  : form adı + MARKASI / KODU
//    4) FİRMA BİLGİLERİ (geniş satır; forma özel ek alanlar: ÜRETİCİ FİRMA / İMALAT YILI)
//    5) Künye   : 4 satır (şablonun `alanlar` tanımı) — 4. satırda ONAY / RET kutuları
//    6) Maddeler: GRUP (dikey, rowspan) | KONTROL MADDESİ | ONAY | RET
//                 + maddenin altında personel notu (madde_notu, italik)
//    7) NOT     : geniş serbest metin kutusu
//    8) İmzalar : KONTROLLERİ YAPAN · FİRMA GÖREVLİSİ (AD/SOYAD + İMZA)
//                 imza dataURL ise <img> (max 52px), yoksa kesikli boş satır
//    9) Alt     : sarı iletişim kutusu (4 satır)
//
//  ⚠️ Bu formda HİÇ TUTAR / ÜCRET gösterilmez (para kolonu yok).
//  ⚠️ Saf HTML + CSS — Tailwind YOK; html2canvas + jsPDF ile uyumludur.
//  ⚠️ Tek sayfa: 734px (≈194mm) içerik genişliği, @page A4 portrait 8mm kenar.
//  ⚠️ Eksik alan hata vermez: boş basılır (elle doldurulacak kutu olarak kalır).
// ----------------------------------------------------------------------------

const YUK_KODU = "yuk_platformu_periyodik";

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
  "muhasebe@zmmetal.com.tr / nailtaylak@buvisan.com",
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

const css = `
  * { box-sizing: border-box; margin: 0; padding: 0; }

  @page { size: A4 portrait; margin: 8mm; }

  html, body { background: #fff; }
  body {
    font-family: Arial, Helvetica, 'Segoe UI', sans-serif;
    color: #111; font-size: 9px; line-height: 1.25; background: #fff;
    -webkit-print-color-adjust: exact; print-color-adjust: exact;
  }
  .sayfa { width: 734px; margin: 0 auto; padding: 0; background: #fff; }

  /* ───── ÜST: LOGO · ZM · FİRMA KÜNYESİ ───── */
  /* /buvisan-logo.webp BİRLEŞİK kilittir (solda buvisan + sağda ZM amblemi).
     Bu yüzden sol wordmark kırpılır; ZM sağda ayrı kutuda basılır (mükerrer olmasın). */
  .ust {
    display: flex; align-items: center; justify-content: space-between;
    gap: 10px; padding: 0 0 5px; border-bottom: 2.5px solid #111;
  }
  .logo-alan {
    flex: 0 0 auto; width: 72px; height: 46px;
    background-image: url("/buvisan-logo.webp");
    background-repeat: no-repeat;
    background-size: auto 100%;
    background-position: left center;
  }
  .zm-alan { flex: 0 0 auto; display: flex; align-items: center; gap: 5px; }
  .zm-kutu {
    width: 42px; height: 42px; border: 2.5px solid #111; background: #fff;
    display: flex; align-items: center; justify-content: center;
    font-size: 22px; font-weight: 900; letter-spacing: -1px; line-height: 1;
  }
  .f-kunye {
    flex: 1; text-align: right; font-size: 7.3px; font-weight: 600;
    line-height: 1.45; color: #111;
  }
  .f-kunye .f-ad { font-size: 8.2px; font-weight: 900; letter-spacing: 0.2px; }

  /* ───── SARI MARKA ŞERİDİ ───── */
  .serit {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    background: #F5C518; color: #111; border: 1px solid #111; border-top: 0;
    padding: 4px 6px;
  }
  .serit-metin { font-size: 8.3px; font-weight: 900; letter-spacing: 0.1px; }
  .serit-alanlar { display: flex; align-items: center; gap: 7px; flex: 0 0 auto; }
  .s-alan { display: flex; align-items: center; gap: 3px; }
  .s-et { font-size: 6.5px; font-weight: 900; letter-spacing: 0.2px; white-space: nowrap; }
  .s-kutu {
    background: #fff; border: 1px solid #111; min-width: 86px; height: 16px;
    padding: 0 4px; font-size: 7.4px; font-weight: 800; line-height: 14px;
    white-space: nowrap; overflow: hidden;
  }

  /* ───── BAŞLIK SATIRI: MARKASI · FORM ADI · KODU ───── */
  .baslik { display: flex; align-items: stretch; border: 1px solid #111; border-top: 0; }
  .b-alan { display: flex; align-items: center; gap: 4px; padding: 3px 5px; border-right: 1px solid #111; flex: 0 0 200px; }
  .b-alan.sag { border-right: 0; }
  .b-et { font-size: 6.6px; font-weight: 900; letter-spacing: 0.2px; white-space: nowrap; }
  .b-deger {
    flex: 1; min-width: 0; background: #fff; border-bottom: 1px solid #111; height: 14px;
    font-size: 7.6px; font-weight: 800; line-height: 13px; padding: 0 3px;
    white-space: nowrap; overflow: hidden;
  }
  .b-ad {
    flex: 1; display: flex; align-items: center; justify-content: center;
    text-align: center; padding: 4px 6px; border-right: 1px solid #111;
    font-size: 12px; font-weight: 900; letter-spacing: 0.5px; text-transform: uppercase;
  }

  /* ───── FİRMA BİLGİLERİ (geniş satır) ───── */
  .fb { width: 100%; border-collapse: collapse; table-layout: fixed; }
  .fb td { border: 1px solid #111; padding: 3px 6px; height: 21px; vertical-align: middle; }
  .fb td.fb-et { width: 104px; font-size: 6.8px; font-weight: 900; letter-spacing: 0.2px; }
  .fb td.fb-deger { font-size: 8.6px; font-weight: 800; }
  /* Forma özel ek alanlar (ÜRETİCİ FİRMA / İMALAT YILI) — ayrı satır, çift çizgi yok */
  .fb.fb-alt { margin-top: -1px; }
  .fb td.fb-ek { width: auto; font-size: 6.6px; font-weight: 900; white-space: nowrap; }
  .fb td.fb-ek-deger { width: auto; font-size: 7.8px; font-weight: 800; white-space: nowrap; }

  /* ───── KÜNYE TABLOSU (4 satır) ───── */
  .kunye { border: 1px solid #111; border-top: 0; }
  .k-satir { width: 100%; border-collapse: collapse; table-layout: fixed; }
  .k-satir td {
    border-bottom: 1px solid #111; border-right: 1px solid #111;
    height: 20px; padding: 2px 5px; vertical-align: middle;
  }
  .k-satir td:last-child { border-right: 0; }
  .k-satir:last-child td { border-bottom: 0; }
  .k-et { font-size: 6.6px; font-weight: 900; letter-spacing: 0; white-space: nowrap; }
  .k-deger { font-size: 8.4px; font-weight: 800; }
  .k-onay { text-align: center; padding: 2px 1px; }
  .k-onay-et { font-size: 6px; font-weight: 900; line-height: 1.1; white-space: nowrap; }
  .k-kutu { width: 11px; height: 11px; border: 1.2px solid #111; margin: 2px auto 0; }

  /* ───── MADDE TABLOSU ───── */
  .madde-tablo { width: 100%; border-collapse: collapse; table-layout: fixed; }
  .madde-tablo col.c-grup { width: 25px; }
  .madde-tablo col.c-sec { width: 44px; }
  .madde-tablo thead { display: table-header-group; }
  .madde-tablo thead th {
    border: 1px solid #111; background: #fff; padding: 3px 4px;
    font-size: 6.9px; font-weight: 900; letter-spacing: 0.4px; text-align: center;
  }
  .madde-tablo thead th.m-sol { text-align: left; }
  .madde-tablo thead th.th-grup { padding: 3px 1px; font-size: 6.3px; letter-spacing: 0.1px; }
  .madde-tablo tbody td {
    border: 1px solid #111; padding: 3px 4px; vertical-align: middle;
    page-break-inside: avoid;
  }
  .madde-tablo td.grup {
    background: #e5e7eb; text-align: center; padding: 0;
    vertical-align: middle; page-break-inside: avoid;
  }
  /* GRUP etiketi dikey yazı: harfler 90° döndürülmüş, alttan üste okunur.
     html2canvas writing-mode/transform'u uygulamadığı için (PDF bu yolla
     üretiliyor) etiket SVG <text rotate(-90)> ile basılır — tarayıcıda da
     PDF'te de BİREBİR aynı görünür. */
  .grup-svg { display: inline-block; vertical-align: middle; }
  .m-madde { font-size: 8.6px; font-weight: 600; line-height: 1.2; }
  .m-no { font-weight: 900; }
  .m-not { font-size: 7.2px; font-style: italic; font-weight: 600; color: #333; margin-top: 1px; }
  .m-onay, .m-ret { text-align: center; padding: 0; font-size: 10px; font-weight: 900; line-height: 1; }
  .m-im { display: inline-block; line-height: 1; }

  /* ───── NOT KUTUSU ───── */
  .not-kutu { display: flex; align-items: stretch; border: 1px solid #111; border-top: 0; }
  .not-et {
    width: 48px; flex: 0 0 48px; border-right: 1px solid #111;
    display: flex; align-items: center; justify-content: center;
    font-size: 7.4px; font-weight: 900; letter-spacing: 0.3px;
  }
  .not-metin {
    flex: 1; min-height: 44px; padding: 4px 6px; font-size: 8.2px;
    font-weight: 600; line-height: 1.35; white-space: pre-wrap;
  }

  /* ───── İMZA BLOKLARI ───── */
  .imzalar { width: 100%; border-collapse: collapse; margin-top: 6px; }
  .imzalar > tbody > tr > td { width: 50%; vertical-align: top; padding: 0; }
  .imzalar > tbody > tr > td:first-child { padding-right: 8px; }
  .imza-k { border: 1px solid #111; }
  .imza-bas {
    border-bottom: 1px solid #111; padding: 3px 6px; text-align: center;
    font-size: 7.4px; font-weight: 900; letter-spacing: 0.4px;
  }
  .imza-satir {
    display: flex; align-items: center; gap: 5px;
    padding: 3px 6px; min-height: 20px; border-bottom: 1px solid #111;
  }
  .imza-satir:last-child { border-bottom: 0; min-height: 46px; }
  .imza-et { font-size: 6.4px; font-weight: 900; letter-spacing: 0.3px; white-space: nowrap; }
  .imza-deger { font-size: 8.4px; font-weight: 800; }
  .imza-imza { flex: 1; min-width: 0; }
  /* ✍️ İmza görseli (dataURL PNG) — html2canvas dataURL'i doğrudan basar */
  .imza-img { max-height: 52px; max-width: 100%; display: block; margin: 0 auto; }
  /* İmza yoksa: orijinaldeki gibi boş alan + kesikli yazı çizgisi */
  .imza-bos { display: block; width: 100%; height: 30px; border-bottom: 1px dashed #9ca3af; }

  /* ───── SARI İLETİŞİM KUTUSU (4 satır) ───── */
  .iletisim { width: 100%; border-collapse: collapse; margin-top: 6px; }
  .iletisim td {
    background: #F5C518; border: 1px solid #111; padding: 4px 8px;
    text-align: center; font-size: 7.5px; font-weight: 800; line-height: 1.45;
    color: #111;
  }
  .il-satir { display: block; }

  @media print {
    @page { size: A4 portrait; margin: 8mm; }
    body { background: #fff; }
    .sayfa { width: 100%; }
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
 */
function grupEtiketi(ad: string): string {
  const yazi = String(ad || "");
  const yukseklik = Math.max(36, Math.round(yazi.length * 4.9 + 10));
  const orta = yukseklik / 2;
  return `<svg class="grup-svg" width="20" height="${yukseklik}" viewBox="0 0 20 ${yukseklik}" xmlns="http://www.w3.org/2000/svg">`
    + `<text x="10" y="${orta}" text-anchor="middle" dominant-baseline="central" `
    + `transform="rotate(-90 10 ${orta})" font-family="Arial, Helvetica, sans-serif" `
    + `font-size="6.5" font-weight="900" fill="#111">${esc(yazi)}</text></svg>`;
}

/**
 * Periyodik bakım formu — A4 dikey, birebir orijinal tablo düzeni.
 * @param veri  bakim_form + bakim_form_madde kayıtları
 */
export function bakimFormuHtml(veri: BakimFormuVeri = {}): string {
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
  // Künye hücre genişlikleri — etiket metnine göre hesaplanır (tablo: fixed).
  // Sabit oran kullanılsaydı "KÖPRÜ YÜRÜTME GRUBU" gibi uzun etiketler değer
  // hücresine taşardı; genişlik doğrudan etiket uzunluğundan türetilir.
  const KUNYE_IC = 732;       // .sayfa 734px - 2px çerçeve
  const K_ONAY_GENIS = 46;    // ONAY / RET kutusu
  const etiketGenisligi = (etiket: string) =>
    Math.min(190, Math.max(56, String(etiket).length * 4.7 + 12));
  const kunyeSatirlari = Array.from(satirlar.keys())
    .sort((a, b) => a - b)
    .map((no) => {
      const hucreler = satirlar.get(no) || [];
      const etiketler = hucreler.filter((a) => String(a.tip || "") !== "onay_ret");
      const onayAdet = hucreler.length - etiketler.length;
      const etiketToplam = etiketler.reduce((t, a) => t + etiketGenisligi(a.etiket), 0);
      const kalan = KUNYE_IC - etiketToplam - onayAdet * K_ONAY_GENIS;
      const degerGenis = etiketler.length > 0 ? Math.max(64, kalan / etiketler.length) : 0;
      const yuzde = (px: number) => `${((px / KUNYE_IC) * 100).toFixed(2)}%`;
      const icerik = hucreler
        .map((a) => {
          if (String(a.tip || "") === "onay_ret") {
            return `<td class="k-onay" style="width:${yuzde(K_ONAY_GENIS)}">`
              + `<div class="k-onay-et">${esc(a.etiket)}</div>`
              + `<div class="k-kutu"></div></td>`;
          }
          return `<td class="k-et" style="width:${yuzde(etiketGenisligi(a.etiket))}">${esc(a.etiket)}</td>`
            + `<td class="k-deger" style="width:${yuzde(degerGenis)}">${esc(kunyeDegeri(kunye, a))}</td>`;
        })
        .join("");
      return `<table class="k-satir"><tr>${icerik}</tr></table>`;
    })
    .join("");

  const maddeler = Array.isArray(veri.maddeler) ? veri.maddeler : [];
  const gruplar = maddeGruplari(maddeler);

  const maddeSatirlari = gruplar
    .map((g) => {
      return g.items
        .map((m, i) => {
          const notu = String(m?.notu ?? m?.madde_notu ?? "").trim();
          const onay = onayMi(m?.sonuc);
          const ret = retMi(m?.sonuc);
          const grupHucresi =
            i === 0
              ? `<td class="grup" rowspan="${g.items.length}">${grupEtiketi(g.ad)}</td>`
              : "";
          return `<tr>${grupHucresi}`
            + `<td class="m-madde"><span class="m-no">${i + 1}.</span> ${esc(m?.madde)}`
            + (notu ? `<div class="m-not">${esc(notu)}</div>` : "")
            + "</td>"
            + `<td class="m-onay">${onay ? '<span class="m-im">✓</span>' : ""}</td>`
            + `<td class="m-ret">${ret ? '<span class="m-im">✕</span>' : ""}</td>`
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

  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8">
<title>${esc(formAdi)}${seri ? " - " + esc(seri) : ""}</title><style>${css}</style></head>
<body><div class="sayfa">

  <!-- ÜST: buvisan wordmark · ZM amblemi · firma künyesi -->
  <div class="ust">
    <div class="logo-alan" role="img" aria-label="BUVİSAN"></div>
    <div class="zm-alan"><div class="zm-kutu">ZM</div></div>
    <div class="f-kunye">
      <div class="f-ad">${esc(FIRMA_KUNYESI[0])}</div>
      <div>${esc(FIRMA_KUNYESI[1])}</div>
      <div>${esc(FIRMA_KUNYESI[2])}</div>
    </div>
  </div>

  <!-- SARI MARKA ŞERİDİ + SERİ / KONTROL TARİHİ -->
  <div class="serit">
    <div class="serit-metin">${esc(SERIT_METNI)}</div>
    <div class="serit-alanlar">
      <div class="s-alan"><span class="s-et">SERİ</span><span class="s-kutu">${esc(seri)}</span></div>
      <div class="s-alan"><span class="s-et">${esc(tarihEtiketi)}</span><span class="s-kutu">${esc(tarihMetni)}</span></div>
    </div>
  </div>

  <!-- BAŞLIK: MARKASI · FORM ADI · KODU -->
  <div class="baslik">
    <div class="b-alan"><span class="b-et">MARKASI</span><span class="b-deger">${esc(markasi)}</span></div>
    <div class="b-ad">${esc(formAdi)}</div>
    <div class="b-alan sag"><span class="b-et">KODU</span><span class="b-deger">${esc(kodu)}</span></div>
  </div>

  <!-- FİRMA BİLGİLERİ (geniş satır) + forma özel ek alanlar -->
  <table class="fb"><tr>
    <td class="fb-et">FİRMA BİLGİLERİ</td>
    <td class="fb-deger">${esc(firmaBilgisi)}</td>
  </tr></table>
  ${firmaEk.length > 0 ? `<table class="fb fb-alt"><tr>${firmaEkHucreleri}</tr></table>` : ""}

  <!-- KÜNYE (4 satır) -->
  <div class="kunye">${kunyeSatirlari}</div>

  <!-- KONTROL MADDELERİ -->
  <table class="madde-tablo">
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
  <div class="not-kutu">
    <div class="not-et">NOT:</div>
    <div class="not-metin">${esc(notlar)}</div>
  </div>

  <!-- İMZA BLOKLARI -->
  <table class="imzalar"><tr>
    <td>
      <div class="imza-k">
        <div class="imza-bas">KONTROLLERİ YAPAN</div>
        <div class="imza-satir">
          <span class="imza-et">AD / SOYAD</span>
          <span class="imza-deger">${esc(veri.kontrolEdenAd)}</span>
        </div>
        <div class="imza-satir">
          <span class="imza-et">İMZA</span>
          <span class="imza-imza">${imzaBas(veri.kontrolEdenImza)}</span>
        </div>
      </div>
    </td>
    <td>
      <div class="imza-k">
        <div class="imza-bas">FİRMA GÖREVLİSİ</div>
        <div class="imza-satir">
          <span class="imza-et">AD / SOYAD</span>
          <span class="imza-deger">${esc(veri.firmaGorevlisiAd)}</span>
        </div>
        <div class="imza-satir">
          <span class="imza-et">İMZA</span>
          <span class="imza-imza">${imzaBas(veri.firmaGorevlisiImza)}</span>
        </div>
      </div>
    </td>
  </tr></table>

  <!-- SARI İLETİŞİM KUTUSU (4 satır) -->
  <table class="iletisim"><tr><td>
    ${ILETISIM.map((s) => `<span class="il-satir">${esc(s)}</span>`).join("")}
  </td></tr></table>

</div></body></html>`;
}
