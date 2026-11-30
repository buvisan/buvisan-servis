// ----------------------------------------------------------------------------
// BUVİSAN - PDF + YAZDIR 📄 (V7 — sabit genişlik + nowrap raster)
// Girdi: TAM HTML dokümanı (kendi <style>'ı var, Tailwind yok)
// Çıktı: gerçek PDF indir; olmazsa yazdırma penceresi
// V7: yüksek kalite yolunda iframe 800×1200, html2canvas windowWidth=718
//     (form gövdesi) ve windowHeight=ÖLÇÜLEN içerik. Böylece dar viewport'ta
//     (mobil 300-360px) tablo 300px'e sıkışmıyor; raster her cihazda aynı.
// V5: bakım formu künye + maddeleri satır layout'una geçti; burada raster
//     sonrası ÖLÇÜLEN yükseklik > A4 ise oransal küçültme yapılır.
// ----------------------------------------------------------------------------

export type PdfSecenek = {
  baslik?: string;
  dosyaAdi?: string;
  cokSayfali?: boolean;   // true = kucultmeden sayfalara bol
  /** true = bakim formu: scale 3 PNG raster, A4'e TAM SAYFA (kenar bosluğu 0) */
  yuksekKalite?: boolean;
};

/** iframe içindeki <img>'lerin yüklenmesini bekle (logo / imza). */
async function gorselleriBekle(kok: HTMLElement): Promise<void> {
  const gorseller = Array.from(kok.querySelectorAll("img")) as HTMLImageElement[];
  await Promise.all(
    gorseller.map(
      (g) =>
        new Promise<void>((coz) => {
          if (g.complete) return coz();
          const bitir = () => coz();
          g.addEventListener("load", bitir, { once: true });
          g.addEventListener("error", bitir, { once: true });
          setTimeout(bitir, 3000);
        })
    )
  );
}

/** Yüksek kalite (bakım formu) sabitleri — V7 dar viewport collapse fix. */
const FORM_W = 718;        // form gövdesi (≈190mm @96dpi)
const FORM_IFRAME_W = 800; // 718 + 2×41px pay (dar viewport'ta bile tablo sığar)
const FORM_IFRAME_H = 1200;

/** Tam HTML'i gizli iframe'e yaz */
function iframeKur(html: string, yuksekKalite = false): { iframe: HTMLIFrameElement; kok: HTMLElement } {
  const iframe = document.createElement("iframe");
  // ⭐ V7: yüksek kalite yolunda iframe AÇIKÇA geniş (800×1200) açılır.
  //    html2canvas klonu windowWidth/windowHeight ile kurulur; dar bir
  //    pencerede (ör. mobil 300-360px) tablo hücreleri alt satıra kayıyordu.
  //    Sabit 800px iframe + form tarafındaki min-width:718px çift güvence.
  iframe.style.cssText = yuksekKalite
    ? `position:fixed;left:-10000px;top:0;width:${FORM_IFRAME_W}px;height:${FORM_IFRAME_H}px;border:0;background:#fff;`
    : "position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0;background:#fff;";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  if (!doc) throw new Error("iframe dokumani olusturulamadi");

  doc.open();
  // ⭐ PDF icin tek sayfa garantisi: min-height'i kaldir
  //    (yüksek kalite modunda ek dolgu EKLENMEZ — raster tam sayfaya oturur)
  const pdfHtml = yuksekKalite
    ? html
    : html.replace(
        "</style>",
        ".sayfa{min-height:auto !important;padding-bottom:28px !important}"
        + "@media print{.sayfa{min-height:auto !important}}"
        + "</style>"
      );
  doc.write(pdfHtml);
  doc.close();

  // ⭐ RASTER FONT HAZIRLIĞI (yüksek kalite): iframe içeriğine font-family
  //    AÇIKÇA yazılır. Dış sayfadan miras alınan font (Segoe UI vb.) iframe'de
  //    yüklü olmayınca html2canvas metni ÖLÇÜLENDEN farklı metrikle çiziyor;
  //    satır kutuları küçülüp yazı satır çizgisine biniyor. Arial sistemde
  //    garantili → deterministik metrik (hem Chrome print hem raster aynı).
  if (yuksekKalite) {
    const stil = doc.createElement("style");
    stil.id = "buv-raster-font";
    stil.textContent =
      "html, body, .sayfa, table, thead, tbody, tr, td, th, div, span, p, b, strong, i, em, svg, svg text {"
      + " font-family: Arial, Helvetica, sans-serif !important; }";
    (doc.head || doc.documentElement).appendChild(stil);

    // ⭐ V7: html2canvas clone penceresi dar olsa bile yerleşim 718px'te
    //    kalsın (min-width çivisi; form CSS'ine ek olarak burada da zorlanır).
    doc.documentElement.style.minWidth = `${FORM_W}px`;
    doc.documentElement.style.width = `${FORM_W}px`;
    doc.body.style.minWidth = `${FORM_W}px`;
  }

  const kok = (doc.querySelector(".sayfa") || doc.body) as HTMLElement;
  if (!kok) throw new Error("icerik bulunamadi");

  return { iframe, kok };
}

/** Gerçek PDF üret + indir */
export async function pdfIndir(
  html: string,
  secenek: PdfSecenek = {}
): Promise<"basarili" | "hata"> {
  const dosyaAdi = (secenek.dosyaAdi || "buvisan-form").replace(/[^a-zA-Z0-9-_]/g, "-");
  const yuksekKalite = !!secenek.yuksekKalite;
  let iframe: HTMLIFrameElement | null = null;

  try {
    const kurulum = iframeKur(html, yuksekKalite);
    iframe = kurulum.iframe;
    const kok = kurulum.kok;

    // gorseller/fontlar yuklensin
    await new Promise((r) => setTimeout(r, 800));
    if (yuksekKalite) await gorselleriBekle(kok);

    // ⭐ Raster öncesi FONT HAZIRLIĞI (yüksek kalite): iframe'in font seti
    //    otursun, ardından iki kare bekle → html2canvas kopyalarken font
    //    değişimi/ölçüm kayması olmasın (yazı çizgiye binmesinin bir nedeni).
    if (yuksekKalite) {
      try {
        const idoc = iframe.contentDocument;
        if (idoc && idoc.fonts) await idoc.fonts.ready;
      } catch { /* yoksay */ }
      await new Promise<void>((r) =>
        requestAnimationFrame(() => requestAnimationFrame(() => r()))
      );
    }

    // ⭐ RASTER ÖNCESİ vertical-align GÜVENCESİ (yüksek kalite):
    //    html2canvas tablo hücrelerinde `vertical-align`ı uygulamıyor (metni
    //    hücre tepesine yapıştırıyor). V7 tablo layout'unda hücre içeriği
    //    padding ile konumlanır; yine de iframe'de miras kalan bir değer
    //    kalmasın diye TÜM td/th'lere `top` AÇIKÇA yazılır.
    //    Dönüşüm html2canvas'tan ÖNCE.
    if (yuksekKalite) {
      try {
        const idoc = iframe.contentDocument;
        if (idoc) {
          const hucreler = idoc.querySelectorAll("td, th");
          for (let i = 0; i < hucreler.length; i++) {
            (hucreler[i] as HTMLElement).style.verticalAlign = "top";
          }
        }
      } catch { /* yoksay */ }
    }

    // html2canvas icin gorunur yap
    iframe.style.left = "0";
    iframe.style.top = "0";
    iframe.style.opacity = "0.01";
    iframe.style.zIndex = "-1";

    const html2canvas = (await import("html2canvas")).default;
    // ⭐ YÜKSEK KALİTE (bakım formu): scale 3 → ~300 dpi raster, PNG çıktı.
    //    V7: windowWidth SABİT 718 (form gövdesi), windowHeight ÖLÇÜLEN içerik.
    //    Böylece html2canvas klonu hangi cihaz/viewport'ta olursa olsun aynı
    //    718px yerleşimi kurar; tablo daralmaz, hücreler alt satıra kaymaz.
    const olculenIcerikYuk = Math.ceil(kok.getBoundingClientRect().height || 0) + 2;
    const rasterYuk = Math.max(FORM_IFRAME_H, olculenIcerikYuk);
    const kanvas = yuksekKalite
      ? await html2canvas(kok, {
          scale: 3,
          backgroundColor: "#ffffff",
          useCORS: true,
          logging: false,
          imageTimeout: 0,
          windowWidth: FORM_W,
          windowHeight: rasterYuk,
          scrollX: 0,
          scrollY: 0,
        })
      : await html2canvas(kok, {
          scale: 2,
          backgroundColor: "#ffffff",
          useCORS: true,
          logging: false,
          width: 794,
          windowWidth: 794,
        });

    // ⭐ ÖLÇÜLEN İÇERİK YÜKSEKLİĞİ (CSS px): .sayfa'nın gerçek kutusu.
    //    html2canvas tuvali (scale 3) ile birlikte alınır; A4'ten büyükse
    //    aşağıda oransal küçültme yapılır (damga/alt çizgi kesilmesin).
    const olculenYuk = yuksekKalite
      ? Math.max(kok.getBoundingClientRect().height || 0, kanvas.height / 3)
      : 0;

    const { jsPDF } = await import("jspdf");
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

    if (yuksekKalite) {
      // ⭐ TAM SAYFA: raster PNG, A4 oranındaki beyaz tuvale oturtulup sayfaya
      //    kenar boşluğu 0 ile yerleştirilir (210x297mm). Formun kendi
      //    tasarım boşluğu (190mm govde -> 10mm kenar) korunur; yazıcıda
      //    dış çizgiler kesilmez, ölçek bozulmaz (oran korunur).
      const A4_W = (210 * 96) / 25.4;   // 793.7 CSS px
      const A4_H = (297 * 96) / 25.4;   // 1122.5 CSS px
      const olcek = 3;                  // html2canvas scale
      const tuval = document.createElement("canvas");
      tuval.width = Math.round(A4_W * olcek);
      tuval.height = Math.round(A4_H * olcek);
      const ctx = tuval.getContext("2d");
      if (!ctx) throw new Error("kanvas baglami alinamadi");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, tuval.width, tuval.height);
      // 10mm GÜVENLİ KENAR: yazıcıların basamadığı alan. Yalnızca KÜÇÜLTÜR
      // (asla büyütmez) → normal içerik 1:1 basılır, form uzarsa (notlar)
      // tek sayfaya sığar ve alt/üst çizgiler kağıt kenarından kesilmez.
      const KENAR_PX = ((10 * 96) / 25.4) * olcek;
      const kullanilabilirW = tuval.width - KENAR_PX * 2;
      const kullanilabilirH = tuval.height - KENAR_PX * 2;
      // ⭐ ÖLÇÜLEN YÜKSEKLİK GÜVENCESİ: içerik A4 yüksekliğini (1122.5px)
      //    aşıyorsa oransal küçült — ASLA büyütme (Math.min(1, ...)).
      //    Böylece uzun içerikte damga ve alt çizgiler sayfa kenarından
      //    kesilmez, form tek sayfada kalır.
      const a4Sinir = olculenYuk > A4_H ? A4_H / olculenYuk : 1;
      // içerik A4'ten büyükse oranı koruyarak küçült (tek sayfa garantisi)
      const kucult = Math.min(
        1,
        a4Sinir,
        kullanilabilirW / kanvas.width,
        kullanilabilirH / kanvas.height
      );
      const w = Math.round(kanvas.width * kucult);
      const h = Math.round(kanvas.height * kucult);
      const x = Math.round((tuval.width - w) / 2);
      const y = Math.round((tuval.height - h) / 2);
      ctx.drawImage(kanvas, x, y, w, h);
      // "SLOW" = kayıpsız Flate sıkıştırma (PNG 19MB -> ~0.6MB)
      pdf.addImage(tuval.toDataURL("image/png"), "PNG", 0, 0, 210, 297, undefined, "SLOW");
    } else {
      const kenar = 6;
      const g = 210 - kenar * 2;
      const maxY = 297 - kenar * 2;
      const resim = kanvas.toDataURL("image/jpeg", 0.95);

      if (secenek.cokSayfali) {
        // ⭐ AKILLI KESİM: beyaz satır bul, içeriği bölme
        const oran = g / kanvas.width;
        const maxYPx = Math.floor(maxY / oran);          // sayfa basina piksel
        const ctx2 = kanvas.getContext("2d");
        const veri = ctx2 ? ctx2.getImageData(0, 0, kanvas.width, kanvas.height).data : null;

        // Bir satirin neredeyse tamamen beyaz olup olmadigi
        const bosSatir = (y: number): boolean => {
          if (!veri) return true;
          const gen = kanvas.width;
          let koyu = 0;
          for (let x = 0; x < gen; x += 4) {
            const i = (y * gen + x) * 4;
            const r = veri[i], gg = veri[i + 1], b = veri[i + 2];
            if (r < 240 || gg < 240 || b < 240) koyu++;
          }
          return koyu <= 2;
        };

        const kesimler: number[] = [];
        let imlec = 0;
        let guvenlik = 0;

        while (imlec < kanvas.height && guvenlik < 30) {
          guvenlik++;
          const hedef = Math.min(imlec + maxYPx, kanvas.height);
          if (hedef >= kanvas.height) { kesimler.push(kanvas.height); break; }

          // Hedefin ±90px araliginda en yakin bos satiri bul
          let kesim = hedef;
          let bulundu = false;
          for (let fark = 0; fark <= 90; fark++) {
            const alt = hedef + fark;
            const ust = hedef - fark;
            if (alt < kanvas.height && bosSatir(alt)) { kesim = alt; bulundu = true; break; }
            if (ust > imlec + 80 && bosSatir(ust)) { kesim = ust; bulundu = true; break; }
          }

          kesimler.push(kesim);
          imlec = kesim;
        }
        if (kesimler.length === 0) kesimler.push(kanvas.height);

        // Dilimleri olustur
        let onceki = 0;
        for (let i = 0; i < kesimler.length; i++) {
          if (i > 0) pdf.addPage();
          const dilimY = kesimler[i] - onceki;
          if (dilimY <= 0) continue;

          const dilim = document.createElement("canvas");
          dilim.width = kanvas.width;
          dilim.height = dilimY;
          dilim.getContext("2d")!.drawImage(kanvas, 0, -onceki);

          const h = (dilimY * g) / kanvas.width;
          pdf.addImage(dilim.toDataURL("image/jpeg", 0.95), "JPEG", kenar, kenar, g, h);
          onceki = kesimler[i];
        }
      } else {
        // TEK SAYFA: küçült
        const oranG = g / kanvas.width;
        const oranY = maxY / kanvas.height;
        const oran = Math.min(oranG, oranY);
        const w = kanvas.width * oran;
        const h = kanvas.height * oran;
        const x = kenar + (g - w) / 2;
        pdf.addImage(resim, "JPEG", x, kenar, w, h);
      }
    }

    pdf.save(`${dosyaAdi}.pdf`);
    return "basarili";
  } catch (e: any) {
    console.warn("PDF hatasi:", e && e.message);
    return "hata";
  } finally {
    try {
      if (iframe && iframe.parentNode) iframe.parentNode.removeChild(iframe);
    } catch { /* yoksay */ }
  }
}

/** Yazdırma penceresi aç (PDF olarak kaydet seçeneği ile) */
export function yazdirPencereAc(html: string, secenek: PdfSecenek = {}): boolean {
  try {
    const p = window.open("", "_blank");
    if (!p) {
      alert("Pop-up engellendi. Tarayici adres cubugundaki engelleyiciyi kapatin.");
      return false;
    }

    const bar =
      '<div id="buv-bar" style="position:sticky;top:0;z-index:9999;background:#0f172a;color:#fff;padding:12px;display:flex;gap:8px;align-items:center;justify-content:space-between;font-family:Arial">' +
        '<span style="font-size:13px;font-weight:800">' + (secenek.baslik || "BUVISAN Form") + '</span>' +
        '<span style="display:flex;gap:6px">' +
          '<button onclick="window.print()" style="background:#10b981;color:#fff;border:0;border-radius:8px;padding:10px 16px;font-weight:800;font-size:13px">YAZDIR / PDF</button>' +
          '<button onclick="window.close()" style="background:#475569;color:#fff;border:0;border-radius:8px;padding:10px 16px;font-weight:800;font-size:13px">KAPAT</button>' +
        '</span>' +
      '</div>';

    const stil =
      '<style>' +
        '@media print { #buv-bar { display:none !important; } .sayfa { transform:none !important; } }' +
        '@page { size: A4 portrait; margin: 0; }' +
        'body { background:#e5e7eb; }' +
      '</style>';

    const olcek =
      '<scr' + 'ipt>' +
      '(function(){' +
      'function olcekle(){' +
      'var g=document.documentElement.clientWidth||window.innerWidth;' +
      'var s=Math.min(1,(g-20)/794); if(s<0.15)s=0.15;' +
      'var el=document.querySelector(".sayfa");' +
      'if(el){el.style.transformOrigin="top left";el.style.transform="scale("+s+")";' +
      // V7: form CSS'i html/body'ye min-width:718px koyar; önizleme küçültmesi
      // için bu çivi geçici olarak kaldırılır (yoksa mobilde yatay kaydırma).
      'document.documentElement.style.minWidth="0";' +
      'document.body.style.minWidth="0";' +
      'document.body.style.width=(794*s+20)+"px";document.body.style.margin="0 auto";' +
      'document.body.style.overflowX="hidden";}' +
      '}' +
      'olcekle(); window.addEventListener("resize",olcekle); setTimeout(olcekle,300);' +
      '})();' +
      '</scr' + 'ipt>';

    const tam = html
      .replace("<body>", "<body>" + bar + stil)
      .replace("</body>", olcek + "</body>");

    p.document.open();
    p.document.write(tam);
    p.document.close();
    return true;
  } catch {
    return false;
  }
}

/** Ana giriş: PDF dene → olmazsa yazdır */
export async function yazdirVeyaPaylas(
  html: string,
  secenek: PdfSecenek = {}
): Promise<"pdf" | "yazdir" | "hata"> {
  const r = await pdfIndir(html, secenek);
  if (r === "basarili") return "pdf";

  if (yazdirPencereAc(html, secenek)) return "yazdir";
  return "hata";
}
