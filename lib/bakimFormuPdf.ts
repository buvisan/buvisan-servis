// ----------------------------------------------------------------------------
// BUVİSAN — PERİYODİK BAKIM FORMU · VEKTÖREL PDF MOTORU (V9)
// ----------------------------------------------------------------------------
//  KÖK NEDEN (neden bu dosya var)
//    V8'e kadar PDF, HTML önizlemesinin html2canvas ile RASTER'ı alınarak
//    üretiliyordu. html2canvas metni hücre kutusunun TABAN çizgisine basıyor;
//    satır yüksekliği ile font metriği birebir tutmadığı için yazıların bir
//    kısmı çizgiye biniyor, klon penceresi daraldığında kolonlar kayıyordu.
//    Raster'da "düzeltme" turu (px, line-height, SVG ikon, min-width) sorunu
//    tamamen kapatamıyordu.
//
//  V9 ÇÖZÜMÜ — RASTER YOLU YOK
//    Form artık jsPDF ile VEKTÖREL üretiliyor:
//      • Her yazı gerçek PDF metni (seçilebilir, aranabilir).
//      • Konum mm cinsinden: `text(str, x+1.5, y + h/2, {baseline:'middle'})`
//        → dikey ortalama TAM, çizgiye binme imkânsız.
//      • Uzun metin `getTextWidth` ile ölçülür, gerekirse font küçültülür.
//      • ✓ / ✕ font glifi DEĞİL, ikişer çizgi (renk + çizgi kalınlığı sabit).
//      • Kolonlar sabit: GRUP 14 · NO 6 · MADDE 116 · ONAY 27 · RET 27 = 190 mm
//
//  SAYFA / ÖLÇÜ
//    A4 dikey · birim mm · kenar 10 mm · içerik 190 × 270 mm · TEK SAYFA.
//    Satır: normal 5.2 mm · notlu 9 mm (madde 5.2 + not alanı 3.8) · künye 6 mm.
//    Çizgi: iç 0.2 mm · dış çerçeve 0.4 mm · renk rgb(15,23,42).
//    Sığmazsa satır yükseklikleri kısaltılır; taşma/hata yok, sayfa bölünmez.
//
//  FONT
//    Roboto Regular + Bold (public/fonts/*.ttf, Apache-2.0). jsPDF'in standart
//    fontları Türkçe (ş ğ İ ı ç ö ü) basamaz → TTF addFileToVFS + addFont.
//
//  ⚠️ Bu formda TUTAR / KDV / PRİM / MALİYET YOKTUR (para kolonu basılmaz).
//  ⚠️ lib/bakimFormuHtml.ts (ekran önizlemesi) DEĞİŞMEZ; burada onun veri
//     sözleşmesi (`BakimFormuVeri`) tüketilir, HTML üretilmez.
// ----------------------------------------------------------------------------

import type { jsPDF } from "jspdf";
import type { BakimFormuAlani, BakimFormuMaddesi, BakimFormuVeri } from "@/lib/bakimFormuHtml";

// ─────────────────────────────────────────────────────────────────────────────
//  SABİTLER
// ─────────────────────────────────────────────────────────────────────────────

/** Yük platformu şablon kodu (yükseklik/künye varsayılanlarını seçer). */
const YUK_KODU = "yuk_platformu_periyodik";

/** jsPDF'e kaydedilen font ailesi adı. */
const FONT = "Roboto";
const FONT_DOSYA = { normal: "Roboto-Regular.ttf", bold: "Roboto-Bold.ttf" };

/** public/fonts altındaki TTF'ler (400 KB altı, Apache-2.0). */
const FONT_VARSAYILAN_TABAN = "";

/** Logo (public/) — oranı korunarak 38 mm genişlikte basılır. */
const LOGO_YOLU = "/bakim-form-logo.png";

/** Sürüm damgası — sarı alt kutunun sağ altına basılır. */
const SURUM = "2026-11-30-V9";

/** PDF meta anahtar kelimesi (hangi motorun ürettiği denetlenebilsin). */
const BUILD_ISARETI = "BAKIM-FORM-V9";

/** Sayfa geometrisi (mm). */
const KENAR = 10;
const SAYFA_W = 190;
const X_SOL = KENAR;
const X_SAG = KENAR + SAYFA_W; // 200
const ICERIK_H = 270; // 10..280 — içerik bu yüksekliğe SIĞDIRILIR (tek sayfa)

/**
 * KOLON ŞEMASI (mm) — SABİT. Veri ne olursa olsun değişmez.
 *   10        24    30            146       173       200
 *   ├─GRUP──┤─NO─┤──── MADDE ────┤── ONAY ─┤── RET ──┤
 *      14      6        116           27        27     = 190
 */
const K_GRUP = 14;
const K_NO = 6;
const K_MADDE = 116;
const K_ONAY = 27;
const K_RET = 27;
const X_GRUP = X_SOL; // 10
const X_NO = X_GRUP + K_GRUP; // 24
const X_MADDE = X_NO + K_NO; // 30
const X_ONAY = X_MADDE + K_MADDE; // 146
const X_RET = X_ONAY + K_ONAY; // 173

/** Yükseklikler (mm) — V9 ölçü tablosu. */
const H_UST = 11.0; // logo + firma künyesi
const H_SERIT = 7.4; // sarı marka şeridi + SERİ / KONTROL TARİHİ
const H_BASLIK = 6.2; // MARKASI · FORM ADI · KODU
const H_FIRMA = 5.6; // FİRMA BİLGİLERİ (+ EK BİLGİLER satırları)
const H_KUNYE = 6.0; // künye satırı (4 satır)
const H_THEAD = 5.6; // madde tablosu başlığı
const H_ITEM = 5.2; // normal madde satırı
const H_NOT_ALAN = 3.8; // notlu satırın not bölümü (madde üstte kalır → 5.2+3.8=9)
const H_NOT_MIN = 8.0; // NOT kutusu (tek satır)
const H_IMZA = 19.0; // imza bloğu (başlık + ad + imza alanı)
const H_ILETISIM = 13.2; // sarı iletişim kutusu
const ARALIK = 1.6; // imza / iletişim üstü boşluk

/** Renkler (rgb). */
const RENK: [number, number, number] = [15, 23, 42]; // slate-900
const RENK_ETIKET: [number, number, number] = [71, 85, 105]; // slate-600
const RENK_SOLUK: [number, number, number] = [100, 116, 139]; // slate-500
const RENK_IKINCIL: [number, number, number] = [51, 65, 85]; // slate-700
const RENK_YESIL: [number, number, number] = [21, 128, 61];
const RENK_KIRMIZI: [number, number, number] = [185, 28, 28];
const DOLGU_YESIL: [number, number, number] = [245, 197, 24]; // marka sarısı #F5C518
const DOLGU_TABLO: [number, number, number] = [248, 250, 252]; // slate-50
const DOLGU_GRUP: [number, number, number] = [241, 245, 249]; // slate-100

/** Marka / iletişim metinleri (HTML şablonuyla birebir). */
const SERIT_METNI = "BUVİSAN BİR ZM METAL MAK. İML. SAN. VE TİC. LTD. ŞTİ. MARKASIDIR";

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

/** VİNÇ — künye satırları (lib/bakimFormuHtml.ts ile aynı sıra). */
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

/** YÜK PLATFORMU — künye satırları (lib/bakimFormuHtml.ts ile aynı sıra). */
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
//  DIŞA AÇIK TİPLER
// ─────────────────────────────────────────────────────────────────────────────

export type BakimPdfSecenek = {
  /** Dosya adı (verilmezse `bakim-formu-YYYYAAGG-xxxx`). */
  dosyaAdi?: string;
  /** Kayıt kimliği (dosya adının son parçası için; ilk 6 karakter). */
  kimlik?: string | null;
  /** Font tabanı ('' → /fonts/...; test/Node için mutlak adres verilebilir). */
  fontTaban?: string;
  /** Logo tabanı ('' → /bakim-form-logo.png). */
  logoTaban?: string;
  /** Hazır logo: dataURL veya mutlak adres (fetch atlanır). */
  logo?: string;
  /** Hata mesajı yakalayıcı (varsayılan: console.warn). */
  hataYaz?: (mesaj: string) => void;
};

/** PDF'e gömülecek resim (logo / imza). */
type Resim = { dataUrl: string; tur: "PNG" | "JPEG"; w: number; h: number };

// ─────────────────────────────────────────────────────────────────────────────
//  KÜÇÜK VERİ YARDIMCILARI (lib/bakimFormuHtml.ts ile aynı davranış)
// ─────────────────────────────────────────────────────────────────────────────

/** Türkçe büyük harf (İ/ı doğru). */
function buyuk(v: unknown): string {
  return String(v ?? "").toLocaleUpperCase("tr-TR");
}

/** ISO ('2026-11-27') veya serbest metin → '27.11.2026'. */
function tarih(v: unknown): string {
  const s = String(v ?? "").trim();
  if (!s) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const p = s.slice(0, 10).split("-");
    return `${p[2]}.${p[1]}.${p[0]}`;
  }
  return s;
}

/** jsonb → nesne (string gelirse de çözülür). */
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

function metin(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "object") return "";
  return String(v).trim();
}

function onayMi(sonuc: unknown): boolean {
  const s = String(sonuc ?? "").trim().toLowerCase();
  return s === "onay" || s === "ok" || s === "✓";
}

function retMi(sonuc: unknown): boolean {
  const s = String(sonuc ?? "").trim().toLowerCase();
  return s === "ret" || s === "red" || s === "✕";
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

/** Künye: etiket → değer (jsonb veya düz nesne). */
function kunyeDegeri(kunye: Record<string, unknown>, alan: BakimFormuAlani): string {
  const ham =
    kunye[alan.etiket] !== undefined && kunye[alan.etiket] !== null ? kunye[alan.etiket] : alan.deger;
  return metin(ham);
}

// ─────────────────────────────────────────────────────────────────────────────
//  FONT / GÖRSEL YÜKLEME (tarayıcı + Node — FileReader/DOM YOK)
// ─────────────────────────────────────────────────────────────────────────────

/** Uint8Array → base64 (chunk'lı; büyük dosyada stack taşması yok). */
function b64(u8: Uint8Array): string {
  let s = "";
  const parca = 0x8000;
  for (let i = 0; i < u8.length; i += parca) {
    s += String.fromCharCode.apply(null, Array.from(u8.subarray(i, i + parca)));
  }
  return btoa(s);
}

/** base64 → Uint8Array. */
function b64Coz(s: string): Uint8Array | null {
  try {
    const bin = atob(s);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  } catch {
    return null;
  }
}

/** PNG boyutu (IHDR: 16..24) — dosya imzası doğrulanır. */
function pngBoyut(u: Uint8Array): { w: number; h: number } | null {
  if (u.length < 24) return null;
  if (!(u[0] === 0x89 && u[1] === 0x50 && u[2] === 0x4e && u[3] === 0x47)) return null;
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
  const w = dv.getUint32(16);
  const h = dv.getUint32(20);
  return w > 0 && h > 0 ? { w, h } : null;
}

/** JPEG boyutu (SOF0/1/2 segmentinden). */
function jpgBoyut(u: Uint8Array): { w: number; h: number } | null {
  if (u.length < 4 || u[0] !== 0xff || u[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < u.length) {
    if (u[i] !== 0xff) return null;
    const isaret = u[i + 1];
    const uzun = (u[i + 2] << 8) + u[i + 3];
    if (isaret >= 0xc0 && isaret <= 0xc3) {
      const h = (u[i + 5] << 8) + u[i + 6];
      const w = (u[i + 7] << 8) + u[i + 8];
      return w > 0 && h > 0 ? { w, h } : null;
    }
    i += 2 + uzun;
  }
  return null;
}

/** dataURL → Resim (boyut okunamazsa null). */
function resimBilgi(dataUrl: unknown): Resim | null {
  const s = metin(dataUrl);
  if (!/^data:image\//i.test(s)) return null;
  const tur: "PNG" | "JPEG" = /^data:image\/jpe?g/i.test(s) ? "JPEG" : "PNG";
  const virgul = s.indexOf(",");
  if (virgul < 0) return null;
  const u = b64Coz(s.slice(virgul + 1));
  if (!u) return null;
  const boyut = tur === "PNG" ? pngBoyut(u) : jpgBoyut(u);
  if (!boyut) return null;
  return { dataUrl: s, tur, w: boyut.w, h: boyut.h };
}

/**
 * Adresten resim indir (PNG/JPEG). Tarayıcıda göreli yol (`/logo.png`),
 * Node'da mutlak adres (`http://127.0.0.1:PORT/logo.png`) verilir.
 */
async function resimIndir(adres: string): Promise<Resim | null> {
  try {
    const r = await fetch(adres, { cache: "force-cache" });
    if (!r.ok) return null;
    const u = new Uint8Array(await r.arrayBuffer());
    const boyut = pngBoyut(u) ?? jpgBoyut(u);
    if (!boyut) return null;
    const tur: "PNG" | "JPEG" = u[0] === 0x89 && u[1] === 0x50 ? "PNG" : "JPEG";
    return {
      dataUrl: `data:image/${tur === "PNG" ? "png" : "jpeg"};base64,${b64(u)}`,
      tur,
      w: boyut.w,
      h: boyut.h,
    };
  } catch {
    return null;
  }
}

/** Font base64 önbelleği (aynı sayfada ikinci PDF indirmede yeniden indirilmez). */
const fontOnbellek = new Map<string, Promise<{ normal: string; bold: string }>>();

async function fontlarGetir(taban: string): Promise<{ normal: string; bold: string }> {
  const anahtar = taban || FONT_VARSAYILAN_TABAN;
  const varOlan = fontOnbellek.get(anahtar);
  if (varOlan) return varOlan;

  const is = (async () => {
    const al = async (ad: string) => {
      const adres = `${taban}/fonts/${ad}`;
      const r = await fetch(adres, { cache: "force-cache" });
      if (!r.ok) throw new Error(`Font indirilemedi (${r.status}): ${adres}`);
      const u = new Uint8Array(await r.arrayBuffer());
      if (u.length < 4096) throw new Error(`Font dosyası geçersiz: ${adres}`);
      return b64(u);
    };
    const [normal, bold] = await Promise.all([al(FONT_DOSYA.normal), al(FONT_DOSYA.bold)]);
    return { normal, bold };
  })();

  fontOnbellek.set(anahtar, is);
  try {
    return await is;
  } catch (e) {
    fontOnbellek.delete(anahtar); // başarısız indirme önbellekte kalmasın
    throw e;
  }
}

/** Logo: hazır dataURL → fetch (logoTaban) → varsayılan yol. */
async function logoGetir(secenek: BakimPdfSecenek): Promise<Resim | null> {
  const hazir = resimBilgi(secenek.logo);
  if (hazir) return hazir;
  if (secenek.logo && !/^data:/i.test(secenek.logo)) {
    const r = await resimIndir(secenek.logo);
    if (r) return r;
  }
  const taban = String(secenek.logoTaban ?? "").replace(/\/+$/, "");
  return resimIndir(`${taban}${LOGO_YOLU}`);
}

// ─────────────────────────────────────────────────────────────────────────────
//  ÇİZİM YARDIMCILARI (mm)
// ─────────────────────────────────────────────────────────────────────────────

type Hiza = "left" | "center" | "right";

/**
 * Metni hücrenin DİKEY ORTASINA basar. `maksW` verilirse yazı sığana kadar
 * font küçültülür (asla taşmaz). Dönen değer kullanılan punto.
 */
function yaz(
  doc: jsPDF,
  m: string,
  x: number,
  y: number,
  o: {
    pt: number;
    bold?: boolean;
    align?: Hiza;
    renk?: [number, number, number];
    maksW?: number;
    altPt?: number;
    angle?: number;
  }
): number {
  const s = String(m ?? "");
  doc.setFont(FONT, o.bold ? "bold" : "normal");
  let pt = o.pt;
  doc.setFontSize(pt);
  const maksW = o.maksW ?? 0;
  if (maksW > 0 && s) {
    const alt = o.altPt ?? Math.max(3.8, pt * 0.55);
    let guvenlik = 0;
    while (pt > alt && doc.getTextWidth(s) > maksW && guvenlik < 200) {
      pt = Math.round((pt - 0.1) * 10) / 10;
      doc.setFontSize(pt);
      guvenlik++;
    }
  }
  doc.setTextColor(o.renk ? o.renk[0] : RENK[0], o.renk ? o.renk[1] : RENK[1], o.renk ? o.renk[2] : RENK[2]);
  const secenek: { baseline: "middle"; align: Hiza; angle?: number } = {
    baseline: "middle",
    align: o.align ?? "left",
  };
  if (o.angle) secenek.angle = o.angle;
  // jsPDF `baseline:'middle'` kaydırması font kutusunun merkezine göre 0.02 em
  // aşağı düşüyor (ölçüldü) → üst/alt boşluk eşitlensin diye 0.02 em yukarı.
  doc.text(s, x, y - 0.02 * (pt / 2.8346), secenek);
  return pt;
}

/** Metnin verilen puntodaki genişliği (mm) — yerleşim hesabı için. */
function genislik(doc: jsPDF, m: string, pt: number, bold = false): number {
  doc.setFont(FONT, bold ? "bold" : "normal");
  doc.setFontSize(pt);
  return doc.getTextWidth(String(m ?? ""));
}

/** Hücre çerçevesi: 0.2 mm, rgb(15,23,42); istenirse dolgu. */
function kutu(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  dolgu?: [number, number, number]
): void {
  doc.setDrawColor(RENK[0], RENK[1], RENK[2]);
  doc.setLineWidth(0.2);
  if (dolgu) {
    doc.setFillColor(dolgu[0], dolgu[1], dolgu[2]);
    doc.rect(x, y, w, h, "FD");
  } else {
    doc.rect(x, y, w, h);
  }
}

/**
 * Genişlik dağıtıcı: verilen minimumların toplamı `toplam`a tamamlanır.
 * Artan yer `oncelik` hücrelerine eşit gider, eksikse önce onlar kırpılır.
 */
function dagit(minler: number[], oncelik: number[], toplam: number): number[] {
  const w = minler.map((v) => Math.max(6, Math.round(v * 100) / 100));
  let fark = Math.round((toplam - w.reduce((a, b) => a + b, 0)) * 100) / 100;
  const hedef = oncelik.length > 0 ? oncelik : w.map((_, i) => i);

  if (Math.abs(fark) < 0.005) return w;

  if (fark > 0) {
    const ek = Math.floor((fark / hedef.length) * 100) / 100;
    let kalan = Math.round((fark - ek * hedef.length) * 100) / 100;
    for (const i of hedef) {
      w[i] = Math.round((w[i] + ek) * 100) / 100;
      if (kalan > 0.004) {
        w[i] = Math.round((w[i] + 0.01) * 100) / 100;
        kalan = Math.round((kalan - 0.01) * 100) / 100;
      }
    }
  } else {
    let kirp = -fark;
    const sira = [...hedef, ...w.map((_, i) => i).filter((i) => !hedef.includes(i))];
    for (const i of sira) {
      if (kirp <= 0.004) break;
      const alt = 10;
      const al = Math.min(kirp, Math.max(0, w[i] - alt));
      w[i] = Math.round((w[i] - al) * 100) / 100;
      kirp = Math.round((kirp - al) * 100) / 100;
    }
  }
  // Kalan kuruş farkını son hücreye yaz (toplam TAM 190 kalsın)
  const son = Math.round((toplam - w.reduce((a, b) => a + b, 0)) * 100) / 100;
  w[w.length - 1] = Math.round((w[w.length - 1] + son) * 100) / 100;
  return w;
}

/** ✓ (yeşil) — hücre merkezinde ~3.2 mm, iki çizgi. */
function onayIkon(doc: jsPDF, cx: number, cy: number): void {
  doc.setDrawColor(RENK_YESIL[0], RENK_YESIL[1], RENK_YESIL[2]);
  doc.setLineWidth(0.55);
  doc.setLineCap("round");
  doc.line(cx - 1.45, cy + 0.05, cx - 0.35, cy + 1.15);
  doc.line(cx - 0.35, cy + 1.15, cx + 1.5, cy - 1.35);
  doc.setLineCap("butt");
}

/** ✕ (kırmızı) — hücre merkezinde ~3.2 mm, iki çizgi. */
function retIkon(doc: jsPDF, cx: number, cy: number): void {
  doc.setDrawColor(RENK_KIRMIZI[0], RENK_KIRMIZI[1], RENK_KIRMIZI[2]);
  doc.setLineWidth(0.55);
  doc.setLineCap("round");
  doc.line(cx - 1.6, cy - 1.6, cx + 1.6, cy + 1.6);
  doc.line(cx + 1.6, cy - 1.6, cx - 1.6, cy + 1.6);
  doc.setLineCap("butt");
}

// ─────────────────────────────────────────────────────────────────────────────
//  YERLEŞİM (sığdırma)
// ─────────────────────────────────────────────────────────────────────────────

type Yerlesim = {
  /** Genel ölçek (1 = tam boy; sıkışınca küçülür, fontlar da ölçeklenir). */
  s: number;
  satirH: number;
  notluH: number;
  /** Sabit bloklar (mm, ölçek uygulanmış). */
  ust: number;
  serit: number;
  baslik: number;
  firma: number;
  thead: number;
  notH: number;
  imzaH: number;
  iletisimH: number;
  aralik: number;
  /** Künye satır sayısı (1..4). */
  kunyeSatir: number;
  /** firmaEk satır sayısı. */
  firmaEk: number;
  /** NOT kutusu metin satırları (kırpılmış). */
  notSatirlari: string[];
};

/** Sıkıştırma gerektiğinde kullanılan KOMPAKT sabit bloklar (mm). */
const KOMPAKT = {
  ust: 10.8,
  baslik: 6.0,
  firma: 5.2,
  not: 7.2,
  aralik: 1.0,
  imza: 17.4,
  iletisim: 12.2,
};

/**
 * TEK SAYFA GARANTİSİ (hata fırlatmaz, ikinci sayfa açmaz).
 *   1) Doğal yükseklik ≤ 270 mm → ölçüler TAM (5.2 / 9 / 6 mm).
 *   2) Sığmıyorsa önce KOMPAKT sabit bloklar (imza/iletişim/NOT/aralık).
 *   3) Hâlâ sığmıyorsa TÜM form dikeyde oransal küçülür — satır yüksekliği
 *      (5.2 mm) ve font oranı KORUNUR: 7.6 pt font kutusu 3.89 mm olduğundan
 *      üst/alt boşluk (5.2−3.89)/2 = 0.65 mm; ölçekle birlikte değişmez.
 *   Satırlar ASLA tek başına kısaltılmaz; metin/çizgi ilişkisi bozulmaz.
 */
function yerlesimHesapla(
  maddeler: BakimFormuMaddesi[],
  kunyeSatir: number,
  firmaEkSayisi: number,
  notSatirlari: string[]
): Yerlesim {
  const n = Math.max(1, maddeler.length);
  const notlu = maddeler.filter((m) => maddeNotu(m)).length;

  // NOT kutusu yüksekliği (taban font 6.8 pt; s<1'de daha az satır gerekir)
  const notHesap = (satir: number) => Math.max(H_NOT_MIN, satir * 3.0 + 2.6);

  type Bloklar = {
    ust: number;
    serit: number;
    baslik: number;
    firma: number;
    thead: number;
    notH: number;
    imzaH: number;
    iletisimH: number;
    aralik: number;
    firmaH: number;
  };
  const sabit = (o: Bloklar) =>
    o.ust +
    o.serit +
    o.baslik +
    o.firma +
    kunyeSatir * H_KUNYE +
    o.thead +
    o.notH +
    o.aralik +
    o.imzaH +
    o.aralik +
    o.iletisimH +
    firmaEkSayisi * o.firmaH;

  const tam: Bloklar = {
    ust: H_UST,
    serit: H_SERIT,
    baslik: H_BASLIK,
    firma: H_FIRMA,
    thead: H_THEAD,
    notH: notHesap(notSatirlari.length),
    imzaH: H_IMZA,
    iletisimH: H_ILETISIM,
    aralik: ARALIK,
    firmaH: H_FIRMA,
  };
  const kompakt: Bloklar = {
    ...tam,
    ust: KOMPAKT.ust,
    baslik: KOMPAKT.baslik,
    firma: KOMPAKT.firma,
    notH: Math.max(KOMPAKT.not, Math.min(tam.notH, KOMPAKT.not + 3.0 * Math.max(0, notSatirlari.length - 1))),
    imzaH: KOMPAKT.imza,
    iletisimH: KOMPAKT.iletisim,
    aralik: KOMPAKT.aralik,
    firmaH: KOMPAKT.firma,
  };

  const maddeToplam = n * H_ITEM + notlu * H_NOT_ALAN;

  let b = tam;
  let sabitToplam = sabit(b);
  if (sabitToplam + maddeToplam > ICERIK_H) {
    b = kompakt;
    sabitToplam = sabit(b);
  }

  // ── 3) tüm formu oransal küçült (satır/font oranı korunur) ───────────────
  const toplam = sabitToplam + maddeToplam;
  const s = toplam > ICERIK_H ? Math.max(0.6, ICERIK_H / toplam) : 1;
  const y = (v: number) => Math.round(v * s * 1000) / 1000;

  return {
    s: Math.round(s * 1000) / 1000,
    satirH: y(H_ITEM),
    notluH: y(H_ITEM + H_NOT_ALAN),
    ust: y(b.ust),
    serit: y(b.serit),
    baslik: y(b.baslik),
    firma: y(b.firma),
    thead: y(b.thead),
    notH: y(b.notH),
    imzaH: y(b.imzaH),
    iletisimH: y(b.iletisimH),
    aralik: y(b.aralik),
    kunyeSatir,
    firmaEk: firmaEkSayisi,
    notSatirlari,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
//  ANA BELGE ÜRETİCİ
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Bakım formu → jsPDF belgesi (VEKTÖREL, A4 dikey, tek sayfa).
 * Tarayıcıda `doc.save(...)` için, Node'da `doc.output("arraybuffer")` için.
 */
export async function bakimFormuPdfBelgesi(
  veri: BakimFormuVeri = {},
  secenek: BakimPdfSecenek = {}
): Promise<jsPDF> {
  const { jsPDF: JsPDF } = await import("jspdf");
  const doc = new JsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  }) as jsPDF;

  // ── fontlar (Türkçe şart: jsPDF standart fontu ş/ğ/İ/ı basamaz) ───────────
  const fontlar = await fontlarGetir(String(secenek.fontTaban ?? ""));
  doc.addFileToVFS(FONT_DOSYA.normal, fontlar.normal);
  doc.addFileToVFS(FONT_DOSYA.bold, fontlar.bold);
  doc.addFont(FONT_DOSYA.normal, FONT, "normal");
  doc.addFont(FONT_DOSYA.bold, FONT, "bold");
  doc.setFont(FONT, "normal");
  doc.setFontSize(7.6);

  // ── veri ─────────────────────────────────────────────────────────────────
  const yuk = String(veri.sablonKod || "") === YUK_KODU;
  const formAdi =
    metin(veri.formAdi) || (yuk ? "YÜK PLATFORMU PERİYODİK BAKIM FORMU" : "VİNÇ PERİYODİK BAKIM FORMU");
  const alanlar =
    Array.isArray(veri.alanlar) && veri.alanlar.length > 0
      ? veri.alanlar
      : yuk
        ? YUK_ALANLARI
        : VINC_ALANLARI;
  const kunye = jsonObj(veri.kunye);

  const kunyeSatirlari = new Map<number, BakimFormuAlani[]>();
  for (const a of alanlar) {
    const no = Math.max(1, Number(a?.satir) || 1);
    const liste = kunyeSatirlari.get(no) ?? [];
    liste.push(a);
    kunyeSatirlari.set(no, liste);
  }
  const kunyeSatirNo = Array.from(kunyeSatirlari.keys()).sort((a, b) => a - b);

  const maddeler = Array.isArray(veri.maddeler) ? veri.maddeler : [];
  const gruplar = maddeGruplari(maddeler);
  const firmaEk = Array.isArray(veri.firmaEk) ? veri.firmaEk : [];

  const firmaBilgisi =
    metin(veri.firmaBilgileri) || [metin(veri.musteri), metin(veri.musteriTelefon)].filter(Boolean).join(" · ");
  const seri = metin(veri.seri);
  const tarihMetni = [tarih(veri.kontrolTarihi), metin(veri.kontrolSaati)].filter(Boolean).join(" ");
  const tarihEtiketi = metin(veri.tarihEtiketi) || "KONTROL TARİHİ";
  const markasi = metin(veri.markasi);
  const kodu = metin(veri.kodu);
  const notlar = metin(veri.notlar);

  // ── görseller ────────────────────────────────────────────────────────────
  const logo = await logoGetir(secenek);
  const imzalar: Array<Resim | null> = [
    resimBilgi(veri.kontrolEdenImza),
    resimBilgi(veri.firmaGorevlisiImza),
  ];
  const imzaYazilari = [metin(veri.kontrolEdenImza), metin(veri.firmaGorevlisiImza)];

  // ── NOT metni satırları (kutu yüksekliği bunu izler; en çok 6 satır) ──────
  doc.setFont(FONT, "normal");
  doc.setFontSize(6.8);
  const notHam: string[] = notlar ? (doc.splitTextToSize(notlar, 171) as string[]) : [];
  const notSatirlari = notHam.slice(0, 6);
  const notKirpik = notHam.length > 6;
  if (notKirpik && notSatirlari.length > 0) {
    const son = notSatirlari[notSatirlari.length - 1];
    notSatirlari[notSatirlari.length - 1] = `${son.slice(0, Math.max(0, son.length - 1))}…`;
  }

  // ── yerleşim (tek sayfa garantisi) ───────────────────────────────────────
  const p = yerlesimHesapla(maddeler, kunyeSatirNo.length, firmaEk.length, notSatirlari);
  const s = p.s;
  /** punto ölçeği — s<1 ise fontlar da küçülür (orantı korunur). */
  const F = (pt: number) => Math.round(pt * s * 10) / 10;

  let y = KENAR;

  // ═══ 1) ÜST: logo + firma künyesi ═══════════════════════════════════════
  {
    const h = p.ust;
    // logo: genişlik 38 mm, oran KORUNUR (1600×400 → 38×9.5), şeridin üstünde
    if (logo) {
      const oran = logo.w / logo.h;
      const lw = Math.min(38, 60);
      const lh = lw / (oran || 4);
      const ly = y + Math.max(0.4, (h - lh) / 2 - 0.4);
      try {
        doc.addImage(logo.dataUrl, logo.tur, X_SOL + 1, ly, lw, Math.min(lh, h - 1), undefined, "SLOW");
      } catch {
        /* logo basılamazsa form yine üretilir */
      }
    }
    // firma künyesi: sağa yaslı 3 satır
    const sagX = X_SAG - 2;
    const satirlar3: Array<{ pt: number; bold: boolean }> = [
      { pt: 7.4, bold: true },
      { pt: 6.0, bold: false },
      { pt: 6.0, bold: false },
    ];
    const bas = y + h / 2 - 3.2 * s;
    satirlar3.forEach((t, i) => {
      yaz(doc, FIRMA_KUNYESI[i] ?? "", sagX, bas + i * 3.2 * s, {
        pt: F(t.pt),
        bold: t.bold,
        align: "right",
        renk: i === 0 ? RENK : RENK_IKINCIL,
        maksW: 120 * s,
      });
    });
    // bölücü çizgiler (logo | künye + alt çizgi)
    doc.setDrawColor(RENK[0], RENK[1], RENK[2]);
    doc.setLineWidth(0.2);
    doc.line(X_SOL + 56.6, y, X_SOL + 56.6, y + h);
    y += h;
  }

  // ═══ 2) SARI MARKA ŞERİDİ + SERİ / KONTROL TARİHİ ═══════════════════════
  {
    const h = p.serit;
    doc.setFillColor(DOLGU_YESIL[0], DOLGU_YESIL[1], DOLGU_YESIL[2]);
    doc.setDrawColor(RENK[0], RENK[1], RENK[2]);
    doc.setLineWidth(0.2);
    doc.rect(X_SOL, y, SAYFA_W, h, "F");

    // sağ blok: [SERİ] [kutu] [KONTROL TARİHİ] [kutu] — önce sağdan yerleşir
    const kutuH = Math.min(5.0 * s, h - 1.6 * s);
    const kutuY = y + (h - kutuH) / 2;
    const tarihKutuW = 33.5;
    const tarihKutuX = X_SAG - 2 - tarihKutuW;
    const tarihEtiketW = genislik(doc, buyuk(tarihEtiketi), F(5.4), true);
    const tarihEtiketX = tarihKutuX - 2;
    const seriKutuW = 25;
    const seriKutuX = tarihEtiketX - tarihEtiketW - 2.6 - seriKutuW;
    const seriEtiketW = genislik(doc, "SERİ", F(5.4), true);

    // SERİ
    yaz(doc, "SERİ", seriKutuX - 2, y + h / 2, {
      pt: F(5.4),
      bold: true,
      align: "right",
      renk: RENK,
    });
    doc.setFillColor(255, 255, 255);
    doc.setLineWidth(0.3);
    doc.rect(seriKutuX, kutuY, seriKutuW, kutuH, "FD");
    yaz(doc, seri || "—", seriKutuX + seriKutuW / 2, y + h / 2, {
      pt: F(7.0),
      bold: true,
      align: "center",
      maksW: seriKutuW - 2,
      renk: seri ? RENK : RENK_SOLUK,
    });

    // KONTROL TARİHİ
    yaz(doc, buyuk(tarihEtiketi), tarihEtiketX, y + h / 2, {
      pt: F(5.4),
      bold: true,
      align: "right",
      renk: RENK,
    });
    doc.setFillColor(255, 255, 255);
    doc.setLineWidth(0.3);
    doc.rect(tarihKutuX, kutuY, tarihKutuW, kutuH, "FD");
    yaz(doc, tarihMetni || "—", tarihKutuX + tarihKutuW / 2, y + h / 2, {
      pt: F(7.0),
      bold: true,
      align: "center",
      maksW: tarihKutuW - 2,
      renk: tarihMetni ? RENK : RENK_SOLUK,
    });

    // marka metni (kalan alan; sığmazsa küçülür)
    const markaW = seriKutuX - 2 - (X_SOL + 2);
    yaz(doc, SERIT_METNI, X_SOL + 2, y + h / 2, {
      pt: F(6.0),
      bold: true,
      maksW: markaW,
      altPt: F(4.4),
      renk: RENK,
    });

    // şerit alt çizgisi + üst (başlık) çizgisi
    doc.setLineWidth(0.2);
    doc.line(X_SOL, y, X_SAG, y);
    doc.line(X_SOL, y + h, X_SAG, y + h);
    y += h;
  }

  // ═══ 3) BAŞLIK: MARKASI · FORM ADI · KODU ═══════════════════════════════
  {
    const h = p.baslik;
    //  5 hücre: [MARKASI etiketi] [marka DEĞERİ] [FORM ADI] [KODU etiketi] [kod DEĞERİ]
    //  ⚠️ Etiket ve değer AYRI hücrelerde: etiket hücresine değer yazılmaz.
    const gen = [17, 31, 95, 11, 36]; // = 190
    let x = X_SOL;
    const basliklar = ["MARKASI", "", "", "KODU", ""];
    const degerler = ["", markasi, "", "", kodu];
    for (let i = 0; i < gen.length; i++) {
      kutu(doc, x, y, gen[i], h);
      const ic = x + 1.5;
      const icW = gen[i] - 3;
      if (i === 2) {
        yaz(doc, buyuk(formAdi), x + gen[i] / 2, y + h / 2, {
          pt: F(8.5),
          bold: true,
          align: "center",
          maksW: icW,
          altPt: F(5.6),
        });
      } else if (basliklar[i]) {
        yaz(doc, basliklar[i], ic, y + h / 2, { pt: F(6.2), bold: true, renk: RENK_ETIKET, maksW: icW });
      } else if (degerler[i]) {
        yaz(doc, degerler[i] ?? "", ic, y + h / 2, { pt: F(7.4), bold: true, maksW: icW });
      }
      x += gen[i];
    }
    y += h;
  }

  // ═══ 4) FİRMA BİLGİLERİ (+ EK BİLGİLER satırları) ═══════════════════════
  {
    const h = p.firma;
    const etiketW = 28;
    kutu(doc, X_SOL, y, etiketW, h);
    yaz(doc, "FİRMA BİLGİLERİ", X_SOL + 1.5, y + h / 2, {
      pt: F(6.0),
      bold: true,
      renk: RENK_ETIKET,
      maksW: etiketW - 3,
    });
    kutu(doc, X_SOL + etiketW, y, SAYFA_W - etiketW, h);
    yaz(doc, firmaBilgisi || "—", X_SOL + etiketW + 1.5, y + h / 2, {
      pt: F(7.2),
      bold: true,
      maksW: SAYFA_W - etiketW - 3,
      renk: firmaBilgisi ? RENK : RENK_SOLUK,
    });
    y += h;
  }

  // firmaEk: etiket + değer (çoğunlukla tek satır: MAKİNE)
  for (const ek of firmaEk) {
    const h = p.firma;
    const etiketW = 28;
    kutu(doc, X_SOL, y, etiketW, h);
    yaz(doc, buyuk(ek?.etiket), X_SOL + 1.5, y + h / 2, {
      pt: F(6.0),
      bold: true,
      renk: RENK_ETIKET,
      maksW: etiketW - 3,
    });
    kutu(doc, X_SOL + etiketW, y, SAYFA_W - etiketW, h);
    yaz(doc, metin(ek?.deger), X_SOL + etiketW + 1.5, y + h / 2, {
      pt: F(7.2),
      bold: true,
      maksW: SAYFA_W - etiketW - 3,
    });
    y += h;
  }

  // ═══ 5) KÜNYE (4 satır · etiket/değer çiftleri · ONAY/RET kutuları) ══════
  for (const no of kunyeSatirNo) {
    const h = H_KUNYE * s; // künye satırı 6 mm (sabit)
    const hucreler = kunyeSatirlari.get(no) ?? [];

    type Parca = { tip: "etiket" | "deger" | "onay"; a: BakimFormuAlani };
    const parcalar: Parca[] = [];
    const minler: number[] = [];
    for (const a of hucreler) {
      if (String(a.tip || "") === "onay_ret") {
        parcalar.push({ tip: "onay", a });
        minler.push(26);
      } else {
        parcalar.push({ tip: "etiket", a });
        minler.push(Math.min(44, Math.max(16, genislik(doc, buyuk(a.etiket), F(5.4), true) + 3.2)));
        parcalar.push({ tip: "deger", a });
        minler.push(14);
      }
    }
    const oncelik = parcalar.map((q, i) => (q.tip === "deger" ? i : -1)).filter((i) => i >= 0);
    const genislikler = dagit(minler, oncelik, SAYFA_W);

    let x = X_SOL;
    for (let i = 0; i < parcalar.length; i++) {
      const q = parcalar[i];
      const w = genislikler[i];
      if (q.tip === "onay") {
        kutu(doc, x, y, w, h);
        const kb = 4.4; // onay kutusu kenarı
        const kx = x + w - 1.6 - kb;
        yaz(doc, buyuk(q.a.etiket), kx - 1.2, y + h / 2, {
          pt: F(5.4),
          bold: true,
          align: "right",
          renk: RENK_IKINCIL,
          maksW: w - kb - 3,
        });
        doc.setFillColor(255, 255, 255);
        doc.setLineWidth(0.3);
        doc.rect(kx, y + (h - kb) / 2, kb, kb, "FD");
      } else if (q.tip === "etiket") {
        kutu(doc, x, y, w, h);
        yaz(doc, buyuk(q.a.etiket), x + 1.5, y + h / 2, {
          pt: F(5.4),
          bold: true,
          renk: RENK_ETIKET,
          maksW: w - 3,
        });
      } else {
        kutu(doc, x, y, w, h);
        const d = kunyeDegeri(kunye, q.a);
        yaz(doc, d, x + 1.5, y + h / 2, {
          pt: F(7.2),
          bold: true,
          maksW: w - 3,
          renk: d ? RENK : RENK_SOLUK,
        });
      }
      x += w;
    }
    y += h;
  }

  // ═══ 6) MADDE TABLOSU BAŞLIĞI ═══════════════════════════════════════════
  {
    const h = p.thead;
    kutu(doc, X_GRUP, y, K_GRUP, h, DOLGU_TABLO);
    kutu(doc, X_NO, y, K_NO, h, DOLGU_TABLO);
    kutu(doc, X_MADDE, y, K_MADDE, h, DOLGU_TABLO);
    kutu(doc, X_ONAY, y, K_ONAY, h, DOLGU_TABLO);
    kutu(doc, X_RET, y, K_RET, h, DOLGU_TABLO);
    const et = { pt: F(5.8), bold: true, renk: RENK_IKINCIL } as const;
    yaz(doc, "GRUP", X_GRUP + K_GRUP / 2, y + h / 2, { ...et, align: "center", maksW: K_GRUP - 2 });
    yaz(doc, "KONTROL MADDESİ", X_MADDE + 1.5, y + h / 2, { ...et, maksW: K_MADDE - 3 });
    yaz(doc, "ONAY", X_ONAY + K_ONAY / 2, y + h / 2, { ...et, align: "center", maksW: K_ONAY - 2 });
    yaz(doc, "RET", X_RET + K_RET / 2, y + h / 2, { ...et, align: "center", maksW: K_RET - 2 });
    y += h;
  }

  // ═══ 7) MADDELER ═══════════════════════════════════════════════════════
  //  GRUP: grup başına TEK uzun hücre (satırlar arasında çizgi yok).
  //  Her satırda NO / MADDE / ONAY / RET hücrelerinin x konumu SABİT:
  //  X_NO=24 · X_MADDE=30 · X_ONAY=146 · X_RET=173 → kolon kayması imkânsız.
  for (const g of gruplar) {
    const gy = y;
    let gh = 0;
    const satirHlari: number[] = [];
    for (const m of g.items) {
      const hh = maddeNotu(m) ? p.notluH : p.satirH;
      satirHlari.push(hh);
      gh += hh;
    }

    kutu(doc, X_GRUP, gy, K_GRUP, gh, DOLGU_GRUP);
    // DİKEY GRUP ETİKETİ (alttan üste okunur).
    //  jsPDF döndürmeyi ANCHOR noktası etrafında yapar; `align`/`baseline`
    //  kaydırmalarını ise DÖNMEMİŞ eksende uygular → ink kutusu anchor'ın
    //  soluna/üstüne kayar. Katsayılar ampirik kalibrasyonla sabitlendi
    //  (3 punto × 4 etiket, PyMuPDF ölçümü: sapma 0.00 mm):
    //    ink sağ kenarı = ax + 0.0957·pt · ink üst kenarı = ay + 0.1241·pt
    //    ink bbox yüksekliği = 0.4655·pt (⇒ ax = cx + 0.1371·pt)
    {
      doc.setFont(FONT, "bold");
      let pt = F(5.8);
      doc.setFontSize(pt);
      let w = doc.getTextWidth(g.ad);
      const sinir = Math.max(5, gh - 3);
      while (w > sinir && pt > 3.4) {
        pt = Math.round((pt - 0.1) * 10) / 10;
        doc.setFontSize(pt);
        w = doc.getTextWidth(g.ad);
      }
      const ax = X_GRUP + K_GRUP / 2 + 0.1371 * pt;
      const ay = gy + gh / 2 + w / 2 - 0.1241 * pt;
      doc.setTextColor(RENK_IKINCIL[0], RENK_IKINCIL[1], RENK_IKINCIL[2]);
      doc.text(g.ad, ax, ay, { align: "left", baseline: "middle", angle: 90 });
    }

    for (let i = 0; i < g.items.length; i++) {
      const m = g.items[i];
      const h = satirHlari[i];
      const notu = maddeNotu(m);
      const onay = onayMi(m?.sonuc);
      const ret = retMi(m?.sonuc);
      const maddeH = h - (notu ? H_NOT_ALAN * s : 0);

      // NO
      kutu(doc, X_NO, y, K_NO, h);
      yaz(doc, `${i + 1}.`, X_NO + K_NO - 1.2, y + h / 2, {
        pt: F(6.2),
        bold: true,
        align: "right",
        renk: RENK_SOLUK,
        maksW: K_NO - 2,
      });

      // MADDE (+ not)
      kutu(doc, X_MADDE, y, K_MADDE, h);
      yaz(doc, metin(m?.madde), X_MADDE + 1.5, y + maddeH / 2, {
        pt: F(7.6),
        maksW: K_MADDE - 3,
        altPt: F(5.0),
        renk: RENK,
      });
      if (notu) {
        yaz(doc, notu, X_MADDE + 1.5, y + maddeH + (h - maddeH) / 2, {
          pt: F(6.0),
          maksW: K_MADDE - 3,
          altPt: F(4.6),
          renk: RENK_IKINCIL,
        });
      }

      // ONAY / RET hücreleri
      kutu(doc, X_ONAY, y, K_ONAY, h);
      kutu(doc, X_RET, y, K_RET, h);
      // ✓ / ✕ — HÜCRENİN TAM ORTASI (çizgi ikon, font değil)
      if (onay) onayIkon(doc, X_ONAY + K_ONAY / 2, y + h / 2);
      if (ret) retIkon(doc, X_RET + K_RET / 2, y + h / 2);

      y += h;
    }
  }

  // ═══ 8) NOT KUTUSU (serbest metin) ══════════════════════════════════════
  {
    const h = p.notH;
    kutu(doc, X_SOL, y, K_GRUP, h, DOLGU_TABLO);
    yaz(doc, "NOT", X_SOL + K_GRUP / 2, y + h / 2, {
      pt: F(5.8),
      bold: true,
      align: "center",
      renk: RENK_ETIKET,
      maksW: K_GRUP - 2,
    });
    kutu(doc, X_SOL + K_GRUP, y, SAYFA_W - K_GRUP, h);
    const satirlar = notSatirlari.length > 0 ? notSatirlari : ["—"];
    const satirYuk = 3.0 * s;
    const blokH = satirlar.length * satirYuk;
    const bas = y + (h - blokH) / 2;
    satirlar.forEach((satir, i) => {
      yaz(doc, satir, X_SOL + K_GRUP + 2, bas + i * satirYuk + satirYuk / 2, {
        pt: F(6.8),
        maksW: SAYFA_W - K_GRUP - 4,
        renk: notlar ? RENK : RENK_SOLUK,
      });
    });
    y += h;
  }

  // ═══ 9) İMZA BLOKLARI ═══════════════════════════════════════════════════
  y += p.aralik;
  {
    const h = p.imzaH;
    const gen = (SAYFA_W - 2) / 2; // 94
    const etiketler: Array<[string, string, Resim | null, string]> = [
      ["KONTROLLERİ YAPAN", metin(veri.kontrolEdenAd), imzalar[0], imzaYazilari[0]],
      ["FİRMA GÖREVLİSİ", metin(veri.firmaGorevlisiAd), imzalar[1], imzaYazilari[1]],
    ];

    etiketler.forEach(([bas, ad, imza, imzaYazi], idx) => {
      const x = X_SOL + idx * (gen + 2);
      // dış kutu
      doc.setDrawColor(RENK[0], RENK[1], RENK[2]);
      doc.setLineWidth(0.2);
      doc.rect(x, y, gen, h);

      const basH = Math.min(4.2 * s, h * 0.24);
      // başlık bandı
      doc.setFillColor(DOLGU_GRUP[0], DOLGU_GRUP[1], DOLGU_GRUP[2]);
      doc.rect(x + 0.4, y + 0.4, gen - 0.8, basH - 0.4, "F");
      yaz(doc, bas, x + gen / 2, y + 0.4 + (basH - 0.4) / 2, {
        pt: F(5.6),
        bold: true,
        align: "center",
        maksW: gen - 3,
        renk: RENK_IKINCIL,
      });
      doc.setLineWidth(0.2);
      doc.line(x + 0.4, y + basH, x + gen - 0.4, y + basH);

      // AD / SOYAD
      const adH = Math.min(4.6 * s, h * 0.26);
      const adY = y + basH;
      doc.line(x + 21, adY, x + 21, adY + adH);
      doc.line(x + 0.4, adY + adH, x + gen - 0.4, adY + adH);
      yaz(doc, "AD / SOYAD", x + 1.5, adY + adH / 2, {
        pt: F(5.0),
        bold: true,
        renk: RENK_ETIKET,
        maksW: 19,
      });
      yaz(doc, ad, x + 22.5, adY + adH / 2, {
        pt: F(7.2),
        bold: true,
        maksW: gen - 24,
      });

      // İMZA alanı
      const imY = adY + adH;
      const imH = h - (imY - y) - 0.4;
      doc.line(x + 21, imY, x + 21, imY + imH);
      yaz(doc, "İMZA", x + 1.5, imY + imH / 2, {
        pt: F(5.0),
        bold: true,
        renk: RENK_ETIKET,
        maksW: 19,
      });
      const alanX = x + 22;
      const alanW = gen - 23;
      if (imza) {
        // oranı korunarak sığdır (üst sınır 42 × 11 mm)
        const maksW = Math.min(42, alanW - 1);
        const maksH = Math.min(11, imH - 1.0);
        const oran = Math.min(maksW / imza.w, maksH / imza.h);
        const cw = imza.w * oran;
        const ch = imza.h * oran;
        try {
          doc.addImage(
            imza.dataUrl,
            imza.tur,
            alanX + (alanW - cw) / 2,
            imY + (imH - ch) / 2,
            cw,
            ch,
            undefined,
            "SLOW"
          );
        } catch {
          /* imza basılamazsa kesikli çizgi */
          doc.setLineDashPattern([1.2, 0.9], 0);
          doc.setLineWidth(0.25);
          doc.setDrawColor(148, 163, 184);
          doc.line(alanX + 1, imY + imH - 2.4 * s, alanX + Math.min(42, alanW - 1), imY + imH - 2.4 * s);
          doc.setLineDashPattern([], 0);
        }
      } else if (imzaYazi) {
        yaz(doc, imzaYazi, alanX + alanW / 2, imY + imH / 2, {
          pt: F(7.4),
          bold: true,
          align: "center",
          maksW: alanW - 2,
        });
      } else {
        // kesikli imza çizgisi
        doc.setLineDashPattern([1.2, 0.9], 0);
        doc.setLineWidth(0.25);
        doc.setDrawColor(148, 163, 184);
        doc.line(alanX + 1, imY + imH - 2.4 * s, alanX + Math.min(42, alanW - 1), imY + imH - 2.4 * s);
        doc.setLineDashPattern([], 0);
      }
    });
    y += h;
  }

  // ═══ 10) SARI İLETİŞİM KUTUSU + SÜRÜM DAMGASI ══════════════════════════
  y += p.aralik;
  {
    const h = p.iletisimH;
    doc.setFillColor(DOLGU_YESIL[0], DOLGU_YESIL[1], DOLGU_YESIL[2]);
    doc.setDrawColor(RENK[0], RENK[1], RENK[2]);
    doc.setLineWidth(0.4);
    doc.rect(X_SOL, y, SAYFA_W, h, "FD");

    const satirYuk = (h - 2.4 * s) / 4;
    ILETISIM.forEach((satir, i) => {
      yaz(doc, satir, X_SOL + SAYFA_W / 2, y + 1.2 * s + satirYuk * (i + 0.5), {
        pt: F(6.6),
        bold: true,
        align: "center",
        maksW: SAYFA_W - 8,
        renk: [0, 0, 0],
      });
    });
    // sürüm damgası — sağ alt
    yaz(doc, `SÜRÜM: ${SURUM}`, X_SAG - 2.5, y + h - 1.5 * s, {
      pt: F(5.4),
      bold: true,
      align: "right",
      renk: RENK_ETIKET,
      maksW: 40,
    });
    y += h;
  }

  // ═══ DIŞ ÇERÇEVE (en son: hücre çizgilerinin üstüne) ════════════════════
  const toplam = y - KENAR;
  doc.setDrawColor(RENK[0], RENK[1], RENK[2]);
  doc.setLineWidth(0.4);
  doc.rect(X_SOL, KENAR, SAYFA_W, toplam);

  // ═══ META ═══════════════════════════════════════════════════════════════
  doc.setProperties({
    title: `Periyodik Bakım Formu · ${formAdi}${seri ? ` · ${seri}` : ""}`,
    subject: "BUVİSAN periyodik bakım formu (vektörel PDF)",
    author: "BUVİSAN",
    creator: `BUVİSAN · lib/bakimFormuPdf.ts · ${SURUM}`,
    keywords: BUILD_ISARETI,
  });

  return doc;
}

// ─────────────────────────────────────────────────────────────────────────────
//  DOSYA ADI + İNDİRME
// ─────────────────────────────────────────────────────────────────────────────

/** 'bakim-formu-YYYYAAGG-xxxx.pdf' (mevcut desen korunur). */
export function bakimFormuDosyaAdi(veri: BakimFormuVeri = {}, secenek: BakimPdfSecenek = {}): string {
  if (secenek.dosyaAdi) {
    const hazir = String(secenek.dosyaAdi).replace(/\.pdf$/i, "");
    return `${hazir}.pdf`;
  }
  const gun =
    String(veri.kontrolTarihi || "").replace(/[^0-9]/g, "").slice(0, 8) ||
    new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const kimlik = String(secenek.kimlik ?? veri.seri ?? "")
    .replace(/[^0-9A-Za-z]/g, "")
    .toLowerCase()
    .slice(0, 6);
  return ["bakim-formu", gun, kimlik].filter(Boolean).join("-") + ".pdf";
}

/**
 * Bakım formunu VEKTÖREL PDF olarak indirir (A4 dikey, TEK sayfa).
 *
 * Raster (html2canvas) yolu YOKTUR. `veri` şekli `bakimFormuHtml(veri)` ile
 * aynıdır (`BakimFormuVeri`); eksik alan hata vermez, boş basılır.
 *
 * Hata durumunda: `secenek.hataYaz` (varsayılan console.warn) çağrılır ve
 * hata YENİDEN FIRLATILIR — çağıran taraf `try/catch` ile kullanıcıya
 * bildirim gösterebilir. Başarıda dönen değer yoktur.
 */
export async function bakimFormuPdfIndir(
  veri: BakimFormuVeri = {},
  secenek: BakimPdfSecenek = {}
): Promise<void> {
  try {
    const doc = await bakimFormuPdfBelgesi(veri, secenek);
    doc.save(bakimFormuDosyaAdi(veri, secenek));
  } catch (e) {
    const mesaj = e instanceof Error ? e.message : String(e);
    (secenek.hataYaz ?? ((m: string) => console.warn("Bakım formu PDF hatası:", m)))(mesaj);
    throw e;
  }
}
