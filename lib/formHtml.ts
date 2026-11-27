// ----------------------------------------------------------------------------
// BUVİSAN - PROFESYONEL A4 FORM ŞABLONLARI 📄
// Saf CSS · Tailwind YOK · html2canvas uyumlu
// ----------------------------------------------------------------------------

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');

  * { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
    background: #fff;
    color: #111827;
    font-size: 12px;
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .sayfa {
    width: 794px;
    min-height: 0;
    padding: 40px 44px 32px;
    background: #fff;
    margin: 0 auto;
    display: block;
  }

  /* ─────────── ÜST BLOK ─────────── */
  .ust { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; }

  .marka { display: flex; flex-direction: column; gap: 8px; }
  .logo {
    background: linear-gradient(135deg, #facc15 0%, #eab308 100%);
    border-radius: 6px;
    padding: 10px 20px;
    display: inline-block;
    box-shadow: 0 1px 2px rgba(0,0,0,0.08);
  }
  .logo b {
    font-size: 24px;
    font-weight: 900;
    letter-spacing: 0.5px;
    color: #0f172a;
  }
  .marka-alt {
    font-size: 8.5px;
    font-weight: 700;
    letter-spacing: 1.1px;
    color: #64748b;
    text-transform: uppercase;
  }

  .iletisim { text-align: right; font-size: 9.5px; line-height: 1.75; color: #64748b; font-weight: 500; }
  .iletisim b {
    display: block;
    font-size: 10px;
    font-weight: 800;
    color: #0f172a;
    letter-spacing: 0.2px;
    margin-bottom: 3px;
    max-width: 300px;
  }

  .serit {
    height: 3px;
    background: linear-gradient(90deg, #0f172a 0%, #334155 55%, #facc15 55%, #facc15 100%);
    margin: 20px 0 26px;
    border-radius: 2px;
  }

  /* ─────────── BAŞLIK ─────────── */
  .baslik { text-align: center; margin-bottom: 26px; }
  .baslik h1 {
    font-size: 19px;
    font-weight: 900;
    letter-spacing: 2.2px;
    color: #0f172a;
    text-transform: uppercase;
  }
  .baslik .alt {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-top: 8px;
    font-size: 10px;
    font-weight: 600;
    color: #64748b;
  }
  .baslik .alt b { color: #dc2626; font-weight: 900; letter-spacing: 0.5px; }

  /* ─────────── BİLGİ KUTUSU ─────────── */
  .bilgi-kutu {
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    background: #f8fafc;
    overflow: hidden;
    margin-bottom: 20px;
  }
  .bilgi-kutu table { width: 100%; border-collapse: collapse; }
  .bilgi-kutu td {
    padding: 8px 14px;
    font-size: 11px;
    border-bottom: 1px solid #e2e8f0;
    vertical-align: top;
  }
  .bilgi-kutu tr:last-child td { border-bottom: 0; }
  .bilgi-kutu td.e {
    width: 132px;
    font-weight: 800;
    color: #475569;
    font-size: 9.5px;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    background: #f1f5f9;
    white-space: nowrap;
  }
  .bilgi-kutu td.d { font-weight: 600; color: #0f172a; }

  /* ─────────── BÖLÜM ─────────── */
  .bolum { margin-bottom: 16px; }
  .bolum-baslik {
    font-size: 9.5px;
    font-weight: 900;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: #0f172a;
    padding: 0 0 6px;
    border-bottom: 1.5px solid #0f172a;
    margin-bottom: 8px;
  }
  .bolum-icerik {
    font-size: 11.5px;
    line-height: 1.75;
    color: #334155;
    white-space: pre-wrap;
    padding: 2px 0;
  }

  /* ─────────── TABLO ─────────── */
  table.tbl { width: 100%; border-collapse: collapse; }
  table.tbl th {
    background: #0f172a;
    color: #fff;
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.9px;
    text-transform: uppercase;
    padding: 9px 12px;
    text-align: left;
    border: 0;
  }
  table.tbl th:first-child { border-radius: 6px 0 0 0; }
  table.tbl th:last-child { border-radius: 0 6px 0 0; }
  table.tbl td {
    padding: 9px 12px;
    font-size: 11px;
    color: #1e293b;
    border-bottom: 1px solid #e2e8f0;
    font-weight: 500;
  }
  table.tbl tbody tr:nth-child(even) td { background: #f8fafc; }
  table.tbl td.sag { text-align: right; font-variant-numeric: tabular-nums; }
  table.tbl td.orta { text-align: center; font-variant-numeric: tabular-nums; }

  table.tbl tr.toplam td {
    background: #f8fafc !important;
    border-top: 2px solid #0f172a;
    border-bottom: 0;
    font-size: 12.5px;
    font-weight: 900;
    color: #0f172a;
    padding: 12px;
  }

  .tbl-cerceve {
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    overflow: hidden;
    margin-bottom: 16px;
  }

  /* ─────────── MEMNUNİYET ─────────── */
  .memnuniyet {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border: 1px solid #a7f3d0;
    background: #f0fdf4;
    border-radius: 8px;
    padding: 11px 16px;
    margin: 4px 0 18px;
  }
  .memnuniyet .et {
    font-size: 9px;
    font-weight: 900;
    letter-spacing: 0.9px;
    text-transform: uppercase;
    color: #065f46;
  }
  .memnuniyet .yildiz {
    font-size: 14px;
    letter-spacing: 2.5px;
    color: #0f172a;
  }
  .memnuniyet .yildiz span { color: #d1d5db; }

  /* ─────────── İMZA ─────────── */
  .imza-alan {
    display: flex;
    gap: 14px;
    margin-top: 24px;
    padding-top: 0;
  }
  .imza-kutu {
    flex: 1;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 10px 12px;
    min-height: 118px;
    display: flex;
    flex-direction: column;
    background: #fff;
  }
  .imza-kutu .et {
    font-size: 8px;
    font-weight: 900;
    letter-spacing: 0.9px;
    text-transform: uppercase;
    color: #94a3b8;
  }
  .imza-kutu .ad {
    font-size: 11px;
    font-weight: 800;
    color: #0f172a;
    margin-top: 4px;
    line-height: 1.35;
  }
  .imza-kutu img {
    max-height: 46px;
    max-width: 100%;
    margin-top: auto;
    align-self: flex-start;
    object-fit: contain;
  }
  .imza-cizgi {
    margin-top: auto;
    border-bottom: 1px dashed #cbd5e1;
    height: 34px;
  }

  /* ─────────── ALT ─────────── */
  .alt {
    margin-top: 18px;
    padding-top: 10px;
    border-top: 1px solid #e2e8f0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 8px;
    font-weight: 600;
    letter-spacing: 0.4px;
    color: #94a3b8;
  }

  @media print {
    @page { size: A4 portrait; margin: 0; }
    body { background: #fff; }
    .sayfa { width: 100%; min-height: auto; padding: 12mm; }
    table.tbl tbody tr { page-break-inside: avoid; }
  }
`;

const ustBlok = `
  <div class="ust">
    <div class="marka">
      <div class="logo"><b>BUVİSAN</b></div>
      <div class="marka-alt">Vinç &amp; Asansör Servis</div>
    </div>
    <div class="iletisim">
      <b>ZM METAL MAKİNA İMALAT SANAYİ VE TİCARET LİMİTED ŞİRKETİ</b>
      info@zmmetal.com.tr &nbsp;·&nbsp; servis@buvisan.com<br>
      Demirci Mah. / Nilüfer / BURSA<br>
      Tel: 0224 374 00 01
    </div>
  </div>
  <div class="serit"></div>
`;

const altBlok = `
  <div class="alt">
    <span>BUVİSAN Vinç Servis · servis@buvisan.com · www.buvisan.com</span>
    <span>0224 374 00 01</span>
  </div>
`;

function esc(s: any): string {
  if (s === null || s === undefined) return "";
  return String(s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function tarih(s: any): string {
  if (!s) return "—";
  const d = String(s).slice(0, 10).split("-");
  if (d.length === 3 && d[0].length === 4) return `${d[2]}.${d[1]}.${d[0]}`;
  try { return new Date(s).toLocaleDateString("tr-TR"); } catch { return String(s); }
}

function para(n: any): string {
  const v = Number(n) || 0;
  return v.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ₺";
}

function jsonDizi(v: any): any[] {
  try {
    if (!v) return [];
    if (Array.isArray(v)) return v;
    if (typeof v === "string") { const j = JSON.parse(v); return Array.isArray(j) ? j : []; }
    return [];
  } catch { return []; }
}

// ═══════════════════════════════════════════════════════════
// SERVİS RAPORU
// ═══════════════════════════════════════════════════════════
export function servisRaporuHtml(r: any): string {
  const parcalar = jsonDizi(r?.degisen_parcalar);
  const puan = Math.max(0, Math.min(5, Number(r?.musteri_puani) || 0));
  const no = String(r?.id || "").slice(0, 6).toUpperCase();

  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8">
<title>Servis Raporu ${esc(no)}</title><style>${css}</style></head>
<body><div class="sayfa">
  ${ustBlok}

  <div class="baslik">
    <h1>Servis Raporu</h1>
    <div class="alt">Rapor No: <b>${esc(no)}</b> &nbsp;·&nbsp; ${tarih(r?.created_at)}</div>
  </div>

  <div class="bilgi-kutu"><table>
    <tr><td class="e">Firma Adı</td><td class="d">${esc(r?.firma_adi || "—")}</td></tr>
    <tr><td class="e">Firma Adresi</td><td class="d">${esc(r?.firma_adresi || "—")}</td></tr>
    <tr><td class="e">İşyerine Varış</td><td class="d">${esc(r?.isyerine_varis_tarih_saat || "—")}</td></tr>
    <tr><td class="e">İşyerinden Ayrılış</td><td class="d">${esc(r?.isyerinden_ayrilis_tarih_saat || "—")}</td></tr>
    <tr><td class="e">Toplam Süre</td><td class="d">${r?.sure_dakika ? esc(r.sure_dakika) + " dakika" : "—"}</td></tr>
  </table></div>

  <div class="tbl-cerceve"><table class="tbl">
    <thead><tr>
      <th>Vinç Modeli</th><th>Seri No</th><th>İşlem Türü</th><th>Personel</th>
    </tr></thead>
    <tbody><tr>
      <td>${esc(r?.vinc_modeli || "—")}</td>
      <td>${esc(r?.vinc_seri_no || "—")}</td>
      <td>${esc(String(r?.islem_turu || "Servis").toUpperCase())}</td>
      <td><b>${esc(String(r?.personel_adi || "—").toUpperCase())}</b></td>
    </tr></tbody>
  </table></div>

  <div class="bolum">
    <div class="bolum-baslik">Arızanın Cinsi</div>
    <div class="bolum-icerik">${esc(r?.arizanin_cinsi || "—")}</div>
  </div>

  <div class="bolum">
    <div class="bolum-baslik">Yapılan İşler</div>
    <div class="bolum-icerik">${esc(r?.yapilan_isler || "—")}</div>
  </div>

  <div class="bolum">
    <div class="bolum-baslik">Değişen Parçalar</div>
    <div class="tbl-cerceve" style="margin-bottom:0"><table class="tbl">
      <thead><tr>
        <th style="width:100px">Parça No</th><th>Parça Adı</th><th style="width:70px;text-align:center">Adet</th>
      </tr></thead>
      <tbody>
        ${parcalar.length > 0
          ? parcalar.map((p: any) => `<tr>
              <td>${esc(p?.parca_no || p?.no || "—")}</td>
              <td>${esc(p?.ad || p?.parca_adi || p?.name || "—")}</td>
              <td class="orta"><b>${esc(p?.adet ?? p?.qty ?? 1)}</b></td>
            </tr>`).join("")
          : `<tr><td colspan="3" style="text-align:center;color:#94a3b8;padding:14px">Parça değişimi yapılmadı</td></tr>`}
      </tbody>
    </table></div>
  </div>

  ${puan > 0 ? `<div class="memnuniyet">
    <span class="et">★ Müşteri Memnuniyeti</span>
    <span class="yildiz">${"★".repeat(puan)}<span>${"★".repeat(5 - puan)}</span> &nbsp; <b>${puan}/5</b></span>
  </div>` : ""}

  <div class="imza-alan">
    <div class="imza-kutu">
      <div class="et">Servis Yetkilisi</div>
      <div class="ad">${esc(String(r?.personel_adi || "—").toUpperCase())}</div>
      <div class="imza-cizgi"></div>
    </div>
    <div class="imza-kutu">
      <div class="et">Müşteri Yetkilisi</div>
      <div class="ad">${esc(String(r?.imza_atan || "—").toUpperCase())}</div>
      ${r?.imza_url ? `<img src="${esc(r.imza_url)}" alt="imza">` : `<div class="imza-cizgi"></div>`}
    </div>
    <div class="imza-kutu">
      <div class="et">Rapor Tarihi</div>
      <div class="ad">${tarih(r?.created_at)}</div>
      <div class="imza-cizgi"></div>
    </div>
  </div>

  ${altBlok}
</div></body></html>`;
}

// ═══════════════════════════════════════════════════════════
// BAKIM FORMU
// ═══════════════════════════════════════════════════════════
export function bakimFormuHtml(b: any): string {
  const maddeler = jsonDizi(b?.maddeler);
  const makine = (() => {
    try {
      const m = b?.makine_bilgileri;
      if (!m) return {} as any;
      if (typeof m === "object") return m;
      return JSON.parse(String(m));
    } catch { return {} as any; }
  })();
  const puan = Math.max(0, Math.min(5, Number(b?.musteri_puani) || 0));
  const tip = b?.form_tipi === "asansor" ? "ASANSÖR" : "VİNÇ";

  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8">
<title>Bakım Formu ${esc(b?.seri_no)}</title><style>${css}</style></head>
<body><div class="sayfa">
  ${ustBlok}

  <div class="baslik">
    <h1>${tip} Periyodik Bakım Formu</h1>
    <div class="alt">Form No: <b>${esc(b?.seri_no || "—")}</b> &nbsp;·&nbsp; ${tarih(b?.kontrol_tarihi)}</div>
  </div>

  <div class="bilgi-kutu"><table>
    <tr><td class="e">Müşteri</td><td class="d">${esc(b?.musteri || "—")}</td></tr>
    <tr><td class="e">Yetkili</td><td class="d">${esc(b?.yetkili || "—")}</td></tr>
    <tr><td class="e">Telefon</td><td class="d">${esc(b?.telefon || "—")}</td></tr>
    <tr><td class="e">Adres</td><td class="d">${esc(b?.adres || "—")}</td></tr>
    <tr><td class="e">Bakım Personeli</td><td class="d"><b>${esc(String(b?.personel || "—").toUpperCase())}</b></td></tr>
    <tr><td class="e">Kontrol Tarihi</td><td class="d">${tarih(b?.kontrol_tarihi)} ${esc(b?.kontrol_saati || "")}</td></tr>
  </table></div>

  ${Object.keys(makine).length > 0 ? `
  <div class="bolum">
    <div class="bolum-baslik">Makine Bilgileri</div>
    <div class="tbl-cerceve" style="margin-bottom:0"><table class="tbl">
      <tbody>
        ${Object.entries(makine).filter(([, v]) => v).map(([k, v]) =>
          `<tr><td style="width:150px;font-weight:800;background:#f8fafc;font-size:9.5px;letter-spacing:0.5px;text-transform:uppercase;color:#475569">${esc(k.replace(/_/g, " "))}</td><td><b>${esc(v)}</b></td></tr>`
        ).join("")}
      </tbody>
    </table></div>
  </div>` : ""}

  <div class="tbl-cerceve"><table class="tbl">
    <thead><tr>
      <th style="text-align:center">Onay</th>
      <th style="text-align:center">Ret</th>
      <th style="text-align:center">Memnuniyet</th>
      <th style="text-align:center">Durum</th>
    </tr></thead>
    <tbody><tr>
      <td class="orta" style="font-weight:900;color:#059669;font-size:16px">${esc(b?.onay_sayisi ?? 0)}</td>
      <td class="orta" style="font-weight:900;color:#dc2626;font-size:16px">${esc(b?.ret_sayisi ?? 0)}</td>
      <td class="orta">${puan > 0 ? "★".repeat(puan) + ` <b>${puan}/5</b>` : "—"}</td>
      <td class="orta" style="font-weight:900;font-size:10px;letter-spacing:0.5px">${b?.is_durumu === "devam_ediyor" ? "DEVAM EDİYOR" : "TAMAMLANDI"}</td>
    </tr></tbody>
  </table></div>

  ${maddeler.length > 0 ? (() => {
    // ⭐ GRUPLARA AYIR (KALDIRMA GRUBU, ARA VİNÇ / KÖPRÜ GRUBU, ...)
    const gruplar: { ad: string; items: any[] }[] = [];
    for (const m of maddeler) {
      const g = String(m?.grup || m?.grup_adi || "KONTROL MADDELERİ").trim();
      let mevcut = gruplar.find((x) => x.ad === g);
      if (!mevcut) { mevcut = { ad: g, items: [] }; gruplar.push(mevcut); }
      mevcut.items.push(m);
    }

    return gruplar.map((g) => {
      // Her grup icinde 2 sutun
      const satirlar: string[] = [];
      const hucre = (m: any) => {
        if (!m) return '<td style="border:0"></td><td style="border:0;width:26px"></td><td style="border:0;width:26px"></td>';
        const ret = String(m?.sonuc || "").toLowerCase() === "ret" || m?.ret === true;
        return '<td>' + esc(m?.madde || "-") + '</td>'
          + '<td class="orta" style="color:#dc2626;font-weight:900;width:26px">' + (ret ? "✕" : "") + '</td>'
          + '<td class="orta" style="color:#059669;font-weight:900;width:26px">' + (ret ? "" : "✓") + '</td>';
      };
      for (let i = 0; i < g.items.length; i += 2) {
        satirlar.push('<tr>' + hucre(g.items[i]) + hucre(g.items[i + 1]) + '</tr>');
      }

      const grupRet = g.items.filter((m: any) => String(m?.sonuc||"").toLowerCase() === "ret").length;
      const grupOnay = g.items.length - grupRet;

      return '<div class="bolum">'
        + '<div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:5px;border-bottom:1.5px solid #0f172a;margin-bottom:6px">'
        + '<span style="font-size:9.5px;font-weight:900;letter-spacing:1.1px;text-transform:uppercase;color:#0f172a">' + esc(g.ad) + '</span>'
        + '<span style="font-size:8.5px;font-weight:800;color:#64748b">' + grupOnay + ' ONAY'
        + (grupRet > 0 ? ' · <span style="color:#dc2626">' + grupRet + ' RET</span>' : '') + '</span>'
        + '</div>'
        + '<table class="tbl" style="table-layout:fixed"><tbody>' + satirlar.join('') + '</tbody></table>'
        + '</div>';
    }).join('');
  })() : ''}

  ${b?.notlar ? `<div class="bolum">
    <div class="bolum-baslik">Notlar</div>
    <div class="bolum-icerik">${esc(b.notlar)}</div>
  </div>` : ""}

  <div class="imza-alan">
    <div class="imza-kutu">
      <div class="et">Bakım Personeli</div>
      <div class="ad">${esc(String(b?.personel || "—").toUpperCase())}</div>
      ${b?.personel_imza ? `<img src="${esc(b.personel_imza)}" alt="imza">` : `<div class="imza-cizgi"></div>`}
    </div>
    <div class="imza-kutu">
      <div class="et">Müşteri Yetkilisi</div>
      <div class="ad">${esc(String(b?.musteri_adi || b?.yetkili || "—").toUpperCase())}</div>
      ${b?.musteri_imza ? `<img src="${esc(b.musteri_imza)}" alt="imza">` : `<div class="imza-cizgi"></div>`}
    </div>
    <div class="imza-kutu">
      <div class="et">Kontrol Tarihi</div>
      <div class="ad">${tarih(b?.kontrol_tarihi)}</div>
      <div class="imza-cizgi"></div>
    </div>
  </div>

  ${altBlok}
</div></body></html>`;
}

// ═══════════════════════════════════════════════════════════
// FİYAT TEKLİFİ
// ═══════════════════════════════════════════════════════════
// ─── MÜŞTERİYE DÖNÜK METİN SADELEŞTİRME ───
// Teklif kayıtlarında (özellikle akıllı analiz / fiyat motoru) fiyat kaynağı,
// maliyet dökümü ve kâr marjı gibi İÇ notlar tutulur. Bunlar müşteriye giden
// PDF'e basılmaz; bu yardımcılar kayıttaki metni bozmadan yalnızca GÖRÜNÜMÜ
// sadeleştirir (eski kayıtlar da aynı şekilde temiz görünür).
const IC_NOT_SATIRI = /(maliyet\s+d[öo]k[üu]m[üu]|uygulanan\s+k[aâ]r\s+marj)/i;

/** "Notlar ve Şartlar" metninden maliyet dökümü / kâr marjı satırlarını ayıklar. */
function musteriNotlari(metin: any): string {
  const ham = metin === null || metin === undefined ? "" : String(metin);
  if (!ham) return "";
  const kalan = ham.split(/\r?\n/).filter((satir) => !IC_NOT_SATIRI.test(satir));
  // Sadece iç notlardan oluşuyorsa boş say (varsayılan metin devreye girer);
  // aksi halde metin BİREBİR korunur → eski kayıtların görünümü bozulmaz.
  return kalan.some((satir) => satir.trim()) ? kalan.join("\n") : "";
}

/** Kayıtlardan gelebilecek sayıları ("35", "35,5", 35.5) güvenle number'a çevirir. */
function sayiCevir(v: any): number {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (v === null || v === undefined) return 0;
  const s = String(v).trim();
  if (!s) return 0;
  const n = s.includes(",")
    ? Number(s.replace(/\./g, "").replace(",", "."))
    : Number(s);
  return Number.isFinite(n) ? n : 0;
}

/** Kuruş (2 ondalık) yuvarlama — 1.005 gibi kayan nokta sapmalarını da temizler. */
function kurusla(n: any): number {
  const v = Number(n) || 0;
  return Math.round(Number((v * 100).toFixed(6))) / 100;
}

// ─── YOL / ULAŞIM KALEMİ MÜŞTERİYE BASILMAZ ───
// Fiyat motoru bir dönem kalem listesine ayrı bir "Yol / Ulaşım" satırı yazıyordu.
// Mesafe ve km birim ücreti müşteriye dönük bilgi değildir: bu satırlar TABLOYA
// BASILMAZ, tutarları İŞÇİLİK satırına eklenir (işçilik satırı yoksa "İşçilik"
// adıyla tek satır oluşturulur). Birleştirme MALİYET (marj öncesi) seviyesinde
// yapılır → marj ve kuruş dağıtımı bozulmaz.
/** Kayıtlardan gelebilecek kalem nesnesinin bu şablonun kullandığı alanları. */
type KalemKaydi = { ad?: unknown; description?: unknown; malzeme?: unknown; detay?: unknown };

/** Kalem adını Türkçe'ye duyarlı biçimde sözcüklere ayırır (İ/I, ş/s, ğ/g…). */
function kalemJetonlari(ad: string): string[] {
  return String(ad ?? "")
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g")
    .replace(/ç/g, "c").replace(/ö/g, "o").replace(/ü/g, "u")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

/** Kalemin müşteriye basılan adı (kayıtlarda ad / description / malzeme). */
function kalemAdi(k: KalemKaydi | null | undefined): string {
  return String(k?.ad ?? k?.description ?? k?.malzeme ?? "").trim();
}

// Sözcük TAM eşleşmesi: "Yolcu asansörü" gibi malzemeler yanlışlıkla yol sayılmaz.
const YOL_JETONLARI = new Set(["yol", "yolu", "ulasim", "nakliye", "nakliyesi", "km"]);

function yolKalemiMi(k: KalemKaydi | null | undefined): boolean {
  return kalemJetonlari(kalemAdi(k)).some((j) => YOL_JETONLARI.has(j));
}

/** "İşçilik", "İşçiliği", "İŞÇİLİK BEDELİ" → işçilik satırı. */
function iscilikKalemiMi(k: KalemKaydi | null | undefined): boolean {
  return kalemJetonlari(kalemAdi(k)).some((j) => j.startsWith("iscili"));
}

// ─── MESAFE (km) İFADELERİ MÜŞTERİ NOTLARINDAN AYIKLANIR ───
// "240 km", "240,5 km mesafe", "(240 km)", ", 240 km mesafe" gibi ifadeler
// kapsamda / açıklamada / notlarda görünmez; bağlaç ve parantez artıkları da
// (",", "·", "-", boş parantez) temizlenir.
const KM_IFADESI = /\d+(?:[.,]\d+)?\s*km(?:\s*mesafe)?/gi;

function mesafeTemizle(metin: unknown): string {
  const ham = metin === null || metin === undefined ? "" : String(metin);
  if (!ham) return ham;
  return ham
    .split(/\r?\n/)
    .map((satir) => {
      const kirpilmis = satir.replace(KM_IFADESI, " ");
      // Mesafe ifadesi YOKSA metne dokunulmaz (madde işaretleri, tarihler,
      // "KDV hariç" gibi satırlar birebir korunur).
      if (kirpilmis === satir) return satir.trim();
      let s = kirpilmis;
      s = s.replace(/[([{]\s*[)\]}]\s*/g, " ");           // boş kalan parantezler
      for (let i = 0; i < 3; i++) {                        // "· - ;" → tek ayraç
        s = s.replace(/([·•|,;:–—-])\s*(?=[·•|,;:–—-])/g, "");
      }
      s = s.replace(/[·•|–—-]\s*([.])/g, "$1");            // "· ." → "."
      s = s.replace(/[,;:]+(?=\s*[.!?]|$)/g, "");          // "…, ." → "… ."
      s = s.replace(/\s+([.,;:!?])/g, "$1");               // " ." → "."
      s = s.replace(/^[\s·•|,;:–—-]+/, "");                // satır başı ayraç
      s = s.replace(/[\s·•|,;:–—-]+$/, "");                // satır sonu ayraç
      s = s.replace(/\s{2,}/g, " ");                       // çoklu boşluk
      return s.trim();
    })
    .join("\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

/** Kalem altı açıklamasını müşteriye dönük sade metne çevirir (tutarlar KDV hariç). */
function musteriDetay(detay: any): string {
  const ham = detay === null || detay === undefined ? "" : String(detay);
  const d = ham.trim();
  if (!d) return ham;

  // Malzeme satırı: fiyat kaynağı iç notu ("Fiyat kitabı — doğrulanmış fiyat…",
  // "Fiyat kitabına kaydedildi…", elle/web/tahmini kaynağı) gösterilmez.
  if (/^(elle girilen fiyat|fiyat kitab[ıi]|ücretsiz web fiyat|tahmin[iî] fiyat)/i.test(d)) {
    return "KDV hariç";
  }

  // İşçilik satırı: "2 teknisyen × 6 saat × 350,53 ₺/saat (KDV hariç)"
  // → "2 teknisyen × 6 saat (KDV hariç)"
  const iscilik = d.match(/^(\d+)\s*teknisyen\s*[×x]\s*([\d.,]+)\s*saat/i);
  if (iscilik) return `${iscilik[1]} teknisyen × ${iscilik[2]} saat (KDV hariç)`;

  // Yol satırı detayı: "120 km × 19,50 ₺/km (KDV hariç)" → "KDV hariç"
  // Mesafe/km bilgisi müşteriye BASILMAZ (kalem adı tanınmasa bile sızmasın).
  const yol = d.match(/^([\d.,]+)\s*km\s*[×x]/i);
  if (yol) return "KDV hariç";

  return ham; // kural tutmadı → eski kayıtlardaki metin aynen basılır
}

export function teklifHtml(t: any, kalemler: any[]): string {
  const liste = (kalemler || []).length > 0 ? kalemler : jsonDizi(t?.items);

  // ─── KÂR MARJI → KALEMLERE DAĞITIM ───
  // Fiyat motoru (akıllı analiz) kalemleri MALİYET (KDV hariç) olarak yazar,
  // GENEL TOPLAM ise satış fiyatıdır. Aradaki fark açıklamasız kalmasın diye marj
  // varsa HER KALEM satış fiyatıyla basılır:  satış = maliyet × (1 + marj/100).
  // Ham maliyet hiçbir yerde gösterilmez.
  // Marj alanı olmayan eski tekliflerde (teklifler ekranı) davranış aynıdır:
  // kalemler kayıttaki hâliyle basılır, GENEL TOPLAM tek satır olarak kalır.
  const marj = Math.max(0, sayiCevir(t?.kar_marji));
  const marjVar = marj > 0;
  const carpan = marjVar ? 1 + marj / 100 : 1;

  // Kayıttaki (maliyet) kalemler — yalnızca HESAP için, hiçbir yere basılmaz.
  const satirlar = liste.map((k: any) => {
    const adet = Number(k?.adet) || 1;
    const bf = Number(k?.birim_fiyat) || 0;
    const tt = Number(k?.toplam) || adet * bf;
    return { k, adet, bf, tt };
  });

  // ─── YOL / ULAŞIM → İŞÇİLİK (birleştirme MALİYET seviyesinde) ───
  // Yol satırları tabloya BASILMAZ; tutarları işçilik satırına eklenir. Birleştirme
  // marj UYGULANMADAN önce yapılır → marj dağıtımı tek (birleşik) satır üzerinden
  // doğru hesaplanır, kuruş dağıtımı da sonraki adımda bozulmadan çalışır.
  const kalanlar: { k: KalemKaydi; adet: number; bf: number; tt: number }[] = [];
  let yolMaliyet = 0;
  let yolIkonum = -1; // ilk yol satırının "kalanlar" içindeki sırası (yoksa -1)
  for (const s of satirlar) {
    if (yolKalemiMi(s.k)) {
      if (yolIkonum < 0) yolIkonum = kalanlar.length;
      yolMaliyet = kurusla(yolMaliyet + s.tt);
      continue;
    }
    kalanlar.push(s);
  }

  let birlesik = kalanlar;
  if (yolMaliyet > 0) {
    const isc = kalanlar.findIndex((s) => iscilikKalemiMi(s.k));
    if (isc >= 0) {
      // İşçilik TEK satır kalır; yol bedeli tutarına eklenir (miktar 1'e sabitlenir).
      const tt = kurusla(kalanlar[isc].tt + yolMaliyet);
      birlesik = kalanlar.slice();
      birlesik[isc] = { k: kalanlar[isc].k, adet: 1, bf: tt, tt };
    } else {
      // İşçilik satırı yok → "İşçilik" adıyla tek satır oluştur (tutar = yol bedeli).
      const yeni = { k: { ad: "İşçilik", detay: "" }, adet: 1, bf: yolMaliyet, tt: yolMaliyet };
      const yer = yolIkonum >= 0 ? yolIkonum : kalanlar.length;
      birlesik = [...kalanlar.slice(0, yer), yeni, ...kalanlar.slice(yer)];
    }
  }

  const maliyetToplam = kurusla(birlesik.reduce((top: number, s) => top + s.tt, 0));

  // Basılacak (satış) kalemler: marj yoksa değerler birebir korunur.
  // Birim fiyat ve tutar ayrı ayrı 2 ondalığa (kuruşa) yuvarlanır. Tutar, BASILAN
  // satış birim fiyatı × miktar olarak hesaplanır → müşteri satırda çarpınca tutar.
  // Birim fiyatı olmayan (kapalı tutar) satırda tutar doğrudan marjlanır.
  const basilan = birlesik.map((s) => {
    const bfSatis = marjVar ? kurusla(s.bf * carpan) : s.bf;
    const ttSatis = !marjVar ? s.tt
      : s.bf > 0 ? kurusla(bfSatis * s.adet)
      : kurusla(s.tt * carpan);
    return { ...s, bf: bfSatis, tt: ttSatis };
  });

  const kalemToplam = marjVar
    ? kurusla(basilan.reduce((top: number, s) => top + s.tt, 0))
    : maliyetToplam;

  // GENEL TOPLAM: kayıttaki satış fiyatı (KDV hariç); yoksa kalemlerin toplamı.
  const genelHam = sayiCevir(t?.total_price) || (marjVar ? kalemToplam : maliyetToplam);
  const genel = marjVar ? kurusla(genelHam) : genelHam;

  // Kuruş farkı dağıtımı: kalem tutarları 2 ondalığa yuvarlandıktan sonra
  // toplamları GENEL TOPLAM'a BİREBİR eşit olmalı. Fark çıkarsa standart
  // yuvarlama dağıtımıyla SON kaleme eklenir/çıkarılır → PDF'te kuruş farkı
  // görünmez. (Tek adetli satırda birim fiyat = tutar kalır.)
  if (marjVar && basilan.length > 0) {
    const fark = kurusla(genel - kalemToplam);
    if (fark !== 0) {
      const son = basilan[basilan.length - 1];
      son.tt = kurusla(son.tt + fark);
      if (son.adet === 1) son.bf = son.tt;
    }
  }

  // Notlar: maliyet dökümü ve "uygulanan kâr marjı" satırları müşteriye
  // gösterilmez. KDV ibaresi, geçerlilik tarihi ve kapsam satırları kalır.
  // Ek olarak mesafe (km) ifadeleri kapsam/açıklama/notlardan ayıklanır — eski
  // kayıtlarda "· 240 km mesafe" yazsa bile PDF'te mesafe görünmez.
  const notlar = mesafeTemizle(musteriNotlari(t?.description))
    || "Bu teklif 15 gün süreyle geçerlidir. Fiyatlara KDV dahil değildir.";

  const baslik =
    t?.template_type === "bakim" ? "PERİYODİK BAKIM SÖZLEŞMESİ"
    : t?.template_type === "siparis" ? "SİPARİŞ FORMU"
    : "FİYAT TEKLİF FORMU";

  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8">
<title>${baslik}</title><style>${css}</style></head>
<body><div class="sayfa">
  ${ustBlok}

  <div class="baslik">
    <h1>${baslik}</h1>
    <div class="alt">${t?.teklif_no ? `Teklif No: <b>${esc(t.teklif_no)}</b> &nbsp;·&nbsp; ` : ""}Teklif Tarihi: <b>${tarih(t?.offer_date || t?.created_at)}</b>${t?.valid_until ? ` &nbsp;·&nbsp; Geçerlilik: ${tarih(t.valid_until)}` : ""}</div>
  </div>

  <div class="bilgi-kutu"><table>
    <tr><td class="e">Sayın</td><td class="d">${esc(t?.customer_rep || t?.yetkili || "Yetkili")}</td></tr>
    <tr><td class="e">Firma</td><td class="d"><b>${esc(t?.customer_name || t?.musteri || "—")}</b></td></tr>
    <tr><td class="e">Adres</td><td class="d">${esc(t?.customer_address || t?.adres || "—")}</td></tr>
  </table></div>

  <div class="tbl-cerceve"><table class="tbl">
    <thead><tr>
      <th>Açıklama / Malzeme</th>
      <th style="width:64px;text-align:center">Miktar</th>
      <th style="width:118px;text-align:right">Birim Fiyat</th>
      <th style="width:118px;text-align:right">Tutar</th>
    </tr></thead>
    <tbody>
      ${basilan.length > 0
        ? basilan.map((s) => {
            // Alt açıklama da müşteriye dönük süzgeçten geçer: işçilikte yalnızca
            // "2 teknisyen × 32 saat (KDV hariç)" kalır; saat ücreti / km ücreti
            // ve yol satırı detayı basılmaz.
            const detay = musteriDetay(s.k?.detay);
            return `<tr>
              <td><b>${esc(kalemAdi(s.k) || "—")}</b>${detay ? `<div style="font-size:9.5px;color:#64748b;margin-top:3px;font-weight:500">${esc(detay)}</div>` : ""}</td>
              <td class="orta">${s.adet}</td>
              <td class="sag">${para(s.bf)}</td>
              <td class="sag"><b>${para(s.tt)}</b></td>
            </tr>`;
          }).join("")
        : `<tr><td colspan="4" style="text-align:center;color:#94a3b8;padding:16px">Kalem bulunmuyor</td></tr>`}
      <tr class="toplam">
        <td colspan="3" class="sag">GENEL TOPLAM</td>
        <td class="sag">${para(genel)}</td>
      </tr>
    </tbody>
  </table></div>

  <div style="margin:-6px 0 18px;text-align:right;font-size:9px;font-weight:800;color:#64748b;letter-spacing:0.4px;text-transform:uppercase">
    Tüm tutarlar KDV hariçtir
  </div>

  <div class="bolum">
    <div class="bolum-baslik">Notlar ve Şartlar</div>
    <div class="bolum-icerik">${esc(notlar)}</div>
  </div>

  <div class="imza-alan">
    <div class="imza-kutu">
      <div class="et">Müşteri Onayı</div>
      <div class="ad">İmza / Kaşe</div>
      <div class="imza-cizgi"></div>
    </div>
    <div class="imza-kutu">
      <div class="et">BUVİSAN Onayı</div>
      <div class="ad">İmza / Kaşe</div>
      <div class="imza-cizgi"></div>
    </div>
  </div>

  ${altBlok}
</div></body></html>`;
}

// ═══════════════════════════════════════════════════════════
// SATIŞ FORMU / İRSALİYE
// ═══════════════════════════════════════════════════════════
export function satisHtml(s: any): string {
  const kalemler = jsonDizi(s?.kalemler);
  const toplam = kalemler.reduce((t: number, k: any) => t + (Number(k?.toplam) || 0), 0);
  const ara = Number(s?.ara_toplam) || toplam;
  const iskonto = Number(s?.iskonto) || 0;
  const kdvOrani = Number(s?.kdv_orani) ?? 20;
  const kdv = Number(s?.kdv_tutar) || Math.round((ara - iskonto) * kdvOrani) / 100;
  const genel = Number(s?.genel_toplam) || (ara - iskonto + kdv);
  const irsaliye = s?.belge_tipi === "irsaliye";
  const baslik = irsaliye ? "SEVK İRSALİYESİ" : "SATIŞ FORMU";

  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8">
<title>${baslik} ${esc(s?.satis_no || "")}</title><style>${css}</style></head>
<body><div class="sayfa">
  ${ustBlok}

  <div class="baslik">
    <h1>${baslik}</h1>
    <div class="alt">
      Belge No: <b>${esc(s?.satis_no || "—")}</b>
      &nbsp;·&nbsp; Tarih: ${esc(s?.tarih_tr || tarih(s?.satis_tarihi))}
      ${s?.irsaliye_no ? ` &nbsp;·&nbsp; İrsaliye: ${esc(s.irsaliye_no)}` : ""}
    </div>
  </div>

  <div class="bilgi-kutu"><table>
    <tr><td class="e">Müşteri</td><td class="d"><b>${esc(s?.musteri || "—")}</b></td></tr>
    <tr><td class="e">Yetkili</td><td class="d">${esc(s?.yetkili || "—")}</td></tr>
    <tr><td class="e">Telefon</td><td class="d">${esc(s?.telefon || "—")}</td></tr>
    <tr><td class="e">Adres</td><td class="d">${esc(s?.adres || "—")}</td></tr>
    ${s?.odeme_tipi ? `<tr><td class="e">Ödeme</td><td class="d">${esc(String(s.odeme_tipi).toUpperCase())}</td></tr>` : ""}
  </table></div>

  <div class="tbl-cerceve"><table class="tbl">
    <thead><tr>
      <th style="width:44px;text-align:center">No</th>
      <th>Malzeme / Ürün</th>
      <th style="width:70px;text-align:center">Miktar</th>
      <th style="width:64px;text-align:center">Birim</th>
      <th style="width:112px;text-align:right">Birim Fiyat</th>
      <th style="width:112px;text-align:right">Tutar</th>
    </tr></thead>
    <tbody>
      ${kalemler.length > 0
        ? kalemler.map((k: any, i: number) => `<tr>
            <td class="orta">${i + 1}</td>
            <td><b>${esc(k?.parca_adi || "—")}</b>${k?.parca_kodu ? `<div style="font-size:9px;color:#64748b;margin-top:2px">${esc(k.parca_kodu)}</div>` : ""}</td>
            <td class="orta">${esc(k?.adet ?? 1)}</td>
            <td class="orta">${esc(k?.birim || "Adet")}</td>
            <td class="sag">${para(k?.birim_fiyat)}</td>
            <td class="sag"><b>${para(k?.toplam)}</b></td>
          </tr>`).join("")
        : `<tr><td colspan="6" style="text-align:center;color:#94a3b8;padding:16px">Kalem bulunmuyor</td></tr>`}
      <tr class="toplam">
        <td colspan="5" class="sag">ARA TOPLAM</td>
        <td class="sag">${para(ara)}</td>
      </tr>
      ${iskonto > 0 ? `<tr><td colspan="5" class="sag" style="font-weight:700">İSKONTO</td><td class="sag" style="color:#dc2626;font-weight:800">− ${para(iskonto)}</td></tr>` : ""}
      <tr>
        <td colspan="5" class="sag" style="font-weight:700;background:#f8fafc">KDV (%${esc(kdvOrani)})</td>
        <td class="sag" style="font-weight:800;background:#f8fafc">${para(kdv)}</td>
      </tr>
      <tr class="toplam">
        <td colspan="5" class="sag">GENEL TOPLAM</td>
        <td class="sag">${para(genel)}</td>
      </tr>
    </tbody>
  </table></div>

  ${s?.notlar ? `<div class="bolum">
    <div class="bolum-baslik">Notlar</div>
    <div class="bolum-icerik">${esc(s.notlar)}</div>
  </div>` : ""}

  ${irsaliye ? `
  <div class="bolum">
    <div class="bolum-baslik">Teslim Beyanı</div>
    <div class="bolum-icerik">Yukarıda belirtilen malzemeleri eksiksiz ve hasarsız olarak teslim aldım.</div>
  </div>` : ""}

  <div class="imza-alan">
    <div class="imza-kutu">
      <div class="et">Teslim Eden</div>
      <div class="ad">BUVİSAN</div>
      <div class="imza-cizgi"></div>
    </div>
    <div class="imza-kutu">
      <div class="et">Teslim Alan</div>
      <div class="ad">${esc(String(s?.yetkili || s?.musteri || "—").toUpperCase())}</div>
      <div class="imza-cizgi"></div>
    </div>
    <div class="imza-kutu">
      <div class="et">Tarih</div>
      <div class="ad">${esc(s?.tarih_tr || tarih(s?.satis_tarihi))}</div>
      <div class="imza-cizgi"></div>
    </div>
  </div>

  ${altBlok}
</div></body></html>`;
}
