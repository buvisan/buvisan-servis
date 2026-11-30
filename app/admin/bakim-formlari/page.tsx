"use client";

// ----------------------------------------------------------------------------
// BUVISAN - BAKIM FORMLARI LİSTESİ 📋 (A + C)
//   A) Tüm formları listeler, tipe göre filtreler
//   C) Formu görüntüler + PDF/PRINT indirir
// Kaynak: bakim_formlari_liste()
// ----------------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useState } from "react";
import { gorulduIsaretle } from "@/lib/bildirimler";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import { yazdirVeyaPaylas } from "@/lib/yazdirPaylas";
import { bakimFormuHtml } from "@/lib/formHtml";
import { bakimFormHtmlVerisi, bakimFormuHtmlMetni } from "@/lib/bakimFormuVeri";
import { bakimFormuPdfIndir } from "@/lib/bakimFormuPdf";
import { motion, AnimatePresence } from "framer-motion";
import {
  ClipboardList, Loader2, RefreshCw, ArrowLeft, X, Printer,
  Check, AlertTriangle, Star, PenLine, PauseCircle, CheckCircle2,
  FileDown, CalendarClock, Search,
} from "lucide-react";

const TIP_AD: Record<string, string> = { vinc: "🏗️ VİNÇ", asansor: "🏢 ASANSÖR" };
const TIP_RENK: Record<string, string> = {
  vinc: "bg-teal-100 text-teal-700 border-teal-200",
  asansor: "bg-cyan-100 text-cyan-700 border-cyan-200",
};

export default function BakimFormlariSayfasi() {
  const [liste, setListe] = useState<any[]>([]);
  useEffect(() => { gorulduIsaretle('bakim'); }, []);
  const [filtre, setFiltre] = useState<"hepsi" | "vinc" | "asansor">("hepsi");
  // 🆕 212 periyodik bakım formları sekmesi (klasik 130 listesi bozulmadan durur)
  const [gorunum, setGorunum] = useState<"klasik" | "periyodik">("klasik");
  const [yukleniyor, setYukleniyor] = useState(true);
  const [detay, setDetay] = useState<any>(null);
  const [detayYuk, setDetayYuk] = useState(false);
  const [hata, setHata] = useState("");

  const getir = useCallback(async () => {
    setYukleniyor(true);
    setHata("");
    try {
      const { data, error } = await supabase.rpc("bakim_formlari_liste", {
        p_tip: filtre === "hepsi" ? null : filtre,
        p_limit: 100,
      });
      if (error) { setHata(error.message); return; }
      setListe(data || []);
    } finally { setYukleniyor(false); }
  }, [filtre]);

  useEffect(() => { getir(); }, [getir]);

  const detayAc = async (id: string) => {
    setDetayYuk(true);
    try {
      const { data } = await supabase.from("bakim_formlari").select("*").eq("id", id).maybeSingle();
      setDetay(data);
    } finally { setDetayYuk(false); }
  };

  const yazdir = async () => {
    if (!detay) { alert("Form bulunamadi."); return; }
    const html = bakimFormuHtml(detay);
    await yazdirVeyaPaylas(html, {
      baslik: "Bakim Formu - " + (detay?.musteri || ""),
      dosyaAdi: "bakim-formu-" + String(detay?.id || "").slice(0,6),
      cokSayfali: true,
    });
  };;;;

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-16">
      {/* BAŞLIK */}
      <div className="bg-slate-900 text-white p-4 shadow-lg sticky top-0 z-40">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="bg-slate-800 hover:bg-slate-700 border border-slate-700 p-2.5 rounded-xl transition">
              <ArrowLeft size={16} />
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="bg-white/10 p-2 rounded-xl"><ClipboardList size={18} /></div>
              <div>
                <h1 className="font-black text-sm leading-none">BAKIM FORMLARI</h1>
                <p className="text-[10px] text-slate-400 font-bold mt-1">
                  {gorunum === "klasik"
                    ? `${liste.length} form · klasik bakım kayıtları`
                    : "periyodik bakım formları · personel + PDF"}
                </p>
              </div>
            </div>
          </div>
          <button onClick={getir} disabled={yukleniyor} className="bg-slate-800 hover:bg-slate-700 border border-slate-700 p-2.5 rounded-xl transition">
            <RefreshCw size={16} className={yukleniyor ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto p-4 space-y-4">
        {/* SEKMELER — klasik formlar (130) · periyodik formlar (212) */}
        <div className="flex gap-2 bg-white border border-slate-200 rounded-2xl p-1.5">
          {([
            ["klasik", "KLASİK FORMLAR"],
            ["periyodik", "PERİYODİK FORMLAR"],
          ] as const).map(([k, a]) => (
            <button key={k} onClick={() => setGorunum(k)}
              className={`flex-1 px-3 py-2.5 rounded-xl text-[11px] font-black transition ${
                gorunum === k ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:bg-slate-50"}`}>
              {a}
            </button>
          ))}
        </div>

        {gorunum === "klasik" ? (
          <>
        {hata && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
            ⚠️ {hata}
            <p className="text-[10px] font-medium mt-1">→ SQL 130 çalıştırıldı mı?</p>
          </div>
        )}

        {/* FİLTRE */}
        <div className="flex gap-2 flex-wrap">
          {([["hepsi", "Tümü"], ["vinc", "🏗️ Vinç"], ["asansor", "🏢 Asansör"]] as const).map(([k, a]) => (
            <button key={k} onClick={() => setFiltre(k as any)}
              className={`px-4 py-2.5 rounded-xl text-xs font-black transition ${
                filtre === k ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
              {a}
            </button>
          ))}
        </div>

        {/* LİSTE */}
        {yukleniyor ? (
          <div className="py-16 text-center"><Loader2 className="w-8 h-8 animate-spin text-slate-400 mx-auto" /></div>
        ) : liste.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
            <ClipboardList className="w-12 h-12 text-slate-200 mx-auto mb-3" />
            <p className="text-sm font-black text-slate-500">Henüz bakım formu yok</p>
            <p className="text-[11px] text-slate-400 font-medium mt-1">
              Personel ekranından "VİNÇ BAKIM" veya "ASANSÖR BAKIM" butonuyla form doldurulunca burada görünür.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {liste.map((f) => (
              <button key={f.id} onClick={() => detayAc(f.id)}
                className="w-full bg-white border border-slate-200 rounded-2xl p-3 flex items-center gap-3 hover:border-teal-300 hover:shadow-md transition text-left">
                <div className={`px-2.5 py-1.5 rounded-lg text-[9px] font-black border shrink-0 ${TIP_RENK[f.form_tipi] || "bg-slate-100 text-slate-600"}`}>
                  {TIP_AD[f.form_tipi] || f.form_tipi}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-black text-slate-800 truncate">{f.musteri || "—"}</p>
                  <p className="text-[10px] font-bold text-slate-400">
                    {f.seri_no} · {f.kontrol_tarihi} · {f.personel || "—"}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="flex items-center gap-1.5 justify-end">
                    <span className="text-[10px] font-black text-emerald-600">✅ {f.onay_sayisi}</span>
                    {f.ret_sayisi > 0 && <span className="text-[10px] font-black text-rose-600">⚠️ {f.ret_sayisi}</span>}
                  </div>
                  {f.is_durumu === "devam_ediyor" ? (
                    <span className="text-[9px] font-black text-amber-600 flex items-center gap-1 justify-end mt-0.5">
                      <PauseCircle size={10} /> DEVAM EDİYOR
                    </span>
                  ) : (
                    <span className="text-[9px] font-black text-emerald-600 flex items-center gap-1 justify-end mt-0.5">
                      <CheckCircle2 size={10} /> TAMAM
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
          </>
        ) : (
          <PeriyodikFormlar />
        )}
      </div>

      {/* DETAY MODAL */}
      <AnimatePresence>
        {(detay || detayYuk) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-[999] flex items-center justify-center p-2 md:p-4 overflow-y-auto">
            <motion.div initial={{ scale: 0.96 }} animate={{ scale: 1 }}
              className="bg-white rounded-3xl w-full max-w-3xl overflow-hidden max-h-[95vh] flex flex-col">
              <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between shrink-0 no-print">
                <div>
                  <h3 className="font-black text-sm">{detay?.seri_no || "YÜKLENİYOR..."}</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {detay ? `${TIP_AD[detay.form_tipi] || detay.form_tipi} · ${detay.musteri || ""}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={yazdir} disabled={!detay}
                    className="bg-teal-600 hover:bg-teal-700 disabled:bg-slate-700 px-3 py-2 rounded-xl text-[10px] font-black flex items-center gap-1.5 transition">
                    <Printer size={13} /> PDF / YAZDIR
                  </button>
                  <button onClick={() => setDetay(null)} className="bg-slate-800 hover:bg-red-500 p-2 rounded-xl transition">
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div className="p-5 overflow-y-auto flex-1">
                {detayYuk && !detay ? (
                  <div className="py-12 text-center"><Loader2 className="w-7 h-7 animate-spin text-slate-400 mx-auto" /></div>
                ) : detay ? (
                  <div id="form-yazdir" className="space-y-4">
                    {/* BAŞLIK */}
                    <div className="text-center border-b-2 border-slate-800 pb-3">
                      <h1 className="text-lg font-black text-slate-900">
                        {detay.form_tipi === "asansor" ? "YÜK PLATFORMU PERİYODİK BAKIM FORMU" : "VİNÇ PERİYODİK BAKIM FORMU"}
                      </h1>
                      <p className="text-[11px] font-bold text-slate-500 mt-1">BUVİSAN VİNÇ SERVİS</p>
                    </div>

                    {/* BİLGİLER */}
                    <table className="w-full text-[10px] border-collapse">
                      <tbody>
                        <tr>
                          <td className="border border-slate-300 p-1.5 font-bold bg-slate-50 w-32">Seri No</td>
                          <td className="border border-slate-300 p-1.5">{detay.seri_no}</td>
                          <td className="border border-slate-300 p-1.5 font-bold bg-slate-50 w-32">Kontrol Tarihi</td>
                          <td className="border border-slate-300 p-1.5">
                            {detay.kontrol_tarihi ? new Date(detay.kontrol_tarihi).toLocaleDateString("tr-TR") : "—"}
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 p-1.5 font-bold bg-slate-50">Müşteri</td>
                          <td className="border border-slate-300 p-1.5">{detay.musteri || "—"}</td>
                          <td className="border border-slate-300 p-1.5 font-bold bg-slate-50">Yetkili</td>
                          <td className="border border-slate-300 p-1.5">{detay.yetkili || "—"}</td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 p-1.5 font-bold bg-slate-50">Personel</td>
                          <td className="border border-slate-300 p-1.5">{detay.personel || "—"}</td>
                          <td className="border border-slate-300 p-1.5 font-bold bg-slate-50">Adres</td>
                          <td className="border border-slate-300 p-1.5">{detay.adres || "—"}</td>
                        </tr>
                        {detay.makine_bilgileri && Object.keys(detay.makine_bilgileri).length > 0 && (
                          <tr>
                            <td className="border border-slate-300 p-1.5 font-bold bg-slate-50 align-top">Makine</td>
                            <td className="border border-slate-300 p-1.5" colSpan={3}>
                              {Object.entries(detay.makine_bilgileri).filter(([, v]) => v).map(([k, v]) => (
                                <span key={k} className="inline-block mr-3">{k}: <b>{String(v)}</b></span>
                              ))}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>

                    {/* ÖZET */}
                    <div className="flex gap-3 flex-wrap text-[10px] font-black">
                      <span className="px-2 py-1 rounded bg-emerald-100 text-emerald-700">✅ ONAY: {detay.onay_sayisi}</span>
                      <span className="px-2 py-1 rounded bg-rose-100 text-rose-700">⚠️ RET: {detay.ret_sayisi}</span>
                      {detay.musteri_puani ? (
                        <span className="px-2 py-1 rounded bg-amber-100 text-amber-700">⭐ {detay.musteri_puani}/5</span>
                      ) : null}
                      <span className={`px-2 py-1 rounded ${detay.is_durumu === "devam_ediyor" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>
                        {detay.is_durumu === "devam_ediyor" ? "⏸️ DEVAM EDİYOR" : "✅ TAMAMLANDI"}
                      </span>
                    </div>

                    {/* MADDELER — GRUP GRUP */}
                    {(() => {
                      const maddeler = Array.isArray(detay.maddeler) ? detay.maddeler : [];
                      const gruplar: Record<string, any[]> = {};
                      maddeler.forEach((m: any) => {
                        const g = m.grup || "DİĞER";
                        if (!gruplar[g]) gruplar[g] = [];
                        gruplar[g].push(m);
                      });
                      return Object.entries(gruplar).map(([grup, items]) => (
                        <div key={grup}>
                          <h2 className="text-[11px] font-black text-slate-700 bg-slate-100 px-2 py-1.5 border-l-4 border-teal-600">
                            {grup}
                          </h2>
                          <table className="w-full border-collapse text-[10px]">
                            <thead>
                              <tr>
                                <th className="border border-slate-300 p-1 text-left bg-slate-50">Kontrol Maddesi</th>
                                <th className="border border-slate-300 p-1 bg-slate-50 w-16">RET</th>
                                <th className="border border-slate-300 p-1 bg-slate-50 w-16">ONAY</th>
                              </tr>
                            </thead>
                            <tbody>
                              {items.map((m: any, i: number) => (
                                <tr key={i}>
                                  <td className="border border-slate-300 p-1">{m.madde}</td>
                                  <td className="border border-slate-300 p-1 text-center font-black text-rose-600">
                                    {m.sonuc === "ret" ? "✔" : ""}
                                  </td>
                                  <td className="border border-slate-300 p-1 text-center font-black text-emerald-600">
                                    {m.sonuc === "onay" ? "✔" : ""}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ));
                    })()}

                    {/* NOT */}
                    {detay.notlar && (
                      <div>
                        <p className="text-[10px] font-black text-slate-600 bg-slate-100 px-2 py-1">NOT</p>
                        <p className="border border-slate-300 p-2 text-[10px] min-h-[40px]">{detay.notlar}</p>
                      </div>
                    )}

                    {/* MEMNUNİYET + YORUM */}
                    {detay.musteri_yorumu && (
                      <div>
                        <p className="text-[10px] font-black text-slate-600 bg-slate-100 px-2 py-1">MÜŞTERİ YORUMU</p>
                        <p className="border border-slate-300 p-2 text-[10px] italic">"{detay.musteri_yorumu}"</p>
                      </div>
                    )}

                    {/* İMZALAR */}
                    <div className="grid grid-cols-2 gap-6 pt-4">
                      <div className="text-center">
                        <p className="text-[9px] font-black text-slate-500 mb-1">KONTROLÜ YAPAN</p>
                        <p className="text-[10px] font-bold mb-1">{detay.personel || "—"}</p>
                        {detay.personel_imza ? (
                          <img src={detay.personel_imza} alt="imza" className="h-14 mx-auto object-contain" />
                        ) : <div className="h-14" />}
                        <div className="border-t border-slate-800 pt-1 text-[9px] font-bold">İMZA</div>
                      </div>
                      <div className="text-center">
                        <p className="text-[9px] font-black text-slate-500 mb-1">FİRMA GÖREVLİSİ</p>
                        <p className="text-[10px] font-bold mb-1">{detay.musteri_adi || detay.musteri || "—"}</p>
                        {detay.musteri_imza ? (
                          <img src={detay.musteri_imza} alt="imza" className="h-14 mx-auto object-contain" />
                        ) : <div className="h-14" />}
                        <div className="border-t border-slate-800 pt-1 text-[9px] font-bold">İMZA</div>
                      </div>
                    </div>

                    <p className="text-[8px] text-slate-400 text-center pt-3 border-t border-slate-200">
                      BELGE NO: {detay.seri_no} · Oluşturma: {new Date(detay.created_at).toLocaleString("tr-TR")}
                    </p>
                  </div>
                ) : null}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ----------------------------------------------------------------------------
// PERİYODİK FORMLAR (SQL 212) — bakim_form · bakim_form_madde · bakim_form_sablon
// Listeler: tarih · müşteri · makine/seri · personel · durum (TASLAK rozeti)
// Butonlar: AÇ (A4 önizleme) · PDF (vektörel jsPDF — bakimFormuPdfIndir)
// ⚠️ Bu formlarda TUTAR / KDV / prim YOK — kolon da yok.
// ----------------------------------------------------------------------------
function PeriyodikFormlar() {
  const [liste, setListe] = useState<any[]>([]);
  const [sablonlar, setSablonlar] = useState<Record<string, any>>({});
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hata, setHata] = useState("");
  const [arama, setArama] = useState("");
  const [acik, setAcik] = useState<{ form: any; sablon: any; maddeler: any[] } | null>(null);
  const [acikYuk, setAcikYuk] = useState(false);
  const [pdfYuk, setPdfYuk] = useState<string | null>(null);
  const [pdfHata, setPdfHata] = useState("");

  const getir = useCallback(async () => {
    setYukleniyor(true);
    setHata("");
    try {
      const [f, s] = await Promise.all([
        supabase
          .from("bakim_form")
          .select("*")
          .order("kontrol_tarihi", { ascending: false, nullsFirst: false })
          .order("created_at", { ascending: false })
          .limit(200),
        supabase.from("bakim_form_sablon").select("id, kod, ad, versiyon, alanlar"),
      ]);
      if (f.error) setHata(f.error.message);
      const harita: Record<string, any> = {};
      ((s.data || []) as any[]).forEach((x) => { harita[x.id] = x; });
      setSablonlar(harita);
      setListe((f.data || []) as any[]);
    } finally { setYukleniyor(false); }
  }, []);

  useEffect(() => { getir(); }, [getir]);

  /** AÇ — formu maddeleriyle yükle (A4 önizleme) */
  const ac = async (f: any) => {
    setAcik({ form: f, sablon: sablonlar[f.sablon_id] || null, maddeler: [] });
    setAcikYuk(true);
    try {
      const { data } = await supabase
        .from("bakim_form_madde").select("*").eq("form_id", f.id).order("sira", { ascending: true });
      setAcik({ form: f, sablon: sablonlar[f.sablon_id] || null, maddeler: (data || []) as any[] });
    } finally { setAcikYuk(false); }
  };

  /** PDF — form + maddeler → VEKTÖREL A4 PDF (tek sayfa; taslak formlar da indirilebilir) */
  const pdf = async (f: any, hazirSablon?: any) => {
    if (pdfYuk) return;                       // çift tıklama koruması
    setPdfYuk(f.id);
    setPdfHata("");
    try {
      let maddeler: any[] | null = acik && acik.form?.id === f.id ? acik.maddeler : null;
      if (!maddeler || maddeler.length === 0) {
        const { data } = await supabase
          .from("bakim_form_madde").select("*").eq("form_id", f.id).order("sira", { ascending: true });
        maddeler = (data || []) as any[];
      }
      const sablon = hazirSablon || sablonlar[f.sablon_id] || null;
      await bakimFormuPdfIndir(bakimFormHtmlVerisi({ ...f, maddeler }, sablon), { kimlik: f.id });
    } catch {
      setPdfHata("⚠️ PDF oluşturulamadı. Lütfen tekrar deneyin.");
    } finally { setPdfYuk(null); }
  };

  const tarihYaz = (v: any) => {
    const s = String(v || "");
    const n = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return n ? `${n[3]}.${n[2]}.${n[1]}` : (s || "—");
  };

  const suzulmus = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase("tr-TR");
    if (!q) return liste;
    return liste.filter((f: any) => {
      const metin = `${f.musteri || ""} ${f.makine || ""} ${f.seri || ""} ${f.personel || ""} ${f.kontrol_tarihi || ""}`
        .toLocaleLowerCase("tr-TR");
      return metin.includes(q);
    });
  }, [liste, arama]);

  const taslakSayisi = liste.filter((f: any) => f.durum !== "tamamlandi").length;

  const onizlemeHtml = useMemo(() => {
    if (!acik) return "";
    return bakimFormuHtmlMetni({ ...acik.form, maddeler: acik.maddeler }, acik.sablon);
  }, [acik]);

  return (
    <>
      {hata && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
          ⚠️ {hata}
          <p className="text-[10px] font-medium mt-1">→ SQL 212 (periyodik-bakim-formlari.sql) çalıştırıldı mı?</p>
        </div>
      )}

      {pdfHata && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-[11px] font-bold text-rose-700">
          {pdfHata}
        </div>
      )}

      {/* ÖZET + ARAMA */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex flex-col sm:flex-row gap-2 sm:items-center">
        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-[10px] font-black text-slate-600">
            {liste.length} FORM
          </span>
          {taslakSayisi > 0 && (
            <span className="px-2.5 py-1.5 rounded-lg bg-amber-100 text-[10px] font-black text-amber-700">
              {taslakSayisi} TASLAK
            </span>
          )}
        </div>
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={arama}
            onChange={(e) => setArama(e.target.value)}
            placeholder="Müşteri, makine, seri veya personel ara..."
            className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white focus:border-teal-500"
          />
        </div>
        <button onClick={getir} disabled={yukleniyor}
          className="shrink-0 px-3 py-2.5 rounded-xl bg-slate-900 text-white text-[10px] font-black flex items-center justify-center gap-1.5 disabled:opacity-60">
          <RefreshCw size={13} className={yukleniyor ? "animate-spin" : ""} /> YENİLE
        </button>
      </div>

      {/* LİSTE */}
      {yukleniyor ? (
        <div className="py-16 text-center"><Loader2 className="w-8 h-8 animate-spin text-slate-400 mx-auto" /></div>
      ) : suzulmus.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
          <CalendarClock className="w-12 h-12 text-slate-200 mx-auto mb-3" />
          <p className="text-sm font-black text-slate-500">
            {liste.length === 0 ? "Henüz periyodik bakım formu yok" : "Aramaya uygun form yok"}
          </p>
          <p className="text-[11px] text-slate-400 font-medium mt-1">
            Personel ekranındaki "VİNÇ BAKIM" veya "YÜK PLATFORMU" butonuyla doldurulunca burada görünür.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {suzulmus.map((f: any) => {
            const tamam = f.durum === "tamamlandi";
            const sab = sablonlar[f.sablon_id];
            const turKisa = String(sab?.ad || "").replace(/PERİYODİK\s+BAKIM\s+FORMU/gi, "").trim();
            return (
              <div key={f.id}
                className="w-full bg-white border border-slate-200 rounded-2xl p-3 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-100 grid place-items-center shrink-0">
                  <CalendarClock size={16} className="text-slate-500" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-[13px] font-black text-slate-800 truncate">{f.musteri || "—"}</p>
                    <span className={`text-[8px] font-black px-1.5 py-0.5 rounded border ${
                      tamam
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-amber-50 text-amber-700 border-amber-200"}`}>
                      {tamam ? "TAMAM" : "TASLAK"}
                    </span>
                    {turKisa && (
                      <span className="text-[8px] font-black px-1.5 py-0.5 rounded border bg-slate-50 text-slate-600 border-slate-200">
                        {turKisa}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] font-bold text-slate-400 truncate">
                    {tarihYaz(f.kontrol_tarihi)}
                    {f.kontrol_saati ? " " + f.kontrol_saati : ""}
                    {" · "}{f.makine || "—"}{f.seri ? " · " + f.seri : ""}
                    {" · "}{f.personel || "—"}
                  </p>
                </div>

                <div className="flex gap-1.5 shrink-0">
                  <button onClick={() => ac(f)}
                    className="px-2.5 py-2 rounded-xl bg-slate-900 text-white text-[9px] font-black active:scale-95 transition">
                    AÇ
                  </button>
                  <button onClick={() => pdf(f)} disabled={!!pdfYuk}
                    className="px-2.5 py-2 rounded-xl bg-teal-600 text-white text-[9px] font-black flex items-center gap-1 active:scale-95 transition disabled:opacity-60">
                    {pdfYuk === f.id
                      ? <><Loader2 size={11} className="animate-spin" /> PDF HAZIRLANIYOR…</>
                      : <><FileDown size={11} /> PDF</>}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* A4 ÖNİZLEME MODALI — AÇ */}
      <AnimatePresence>
        {acik && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-[999] flex items-center justify-center p-2 md:p-4">
            <motion.div initial={{ scale: 0.96 }} animate={{ scale: 1 }}
              className="bg-white rounded-3xl w-full max-w-3xl overflow-hidden max-h-[95vh] flex flex-col">
              <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
                <div className="min-w-0">
                  <h3 className="font-black text-[12px] truncate">{acik.form?.musteri || "PERİYODİK BAKIM FORMU"}</h3>
                  <p className="text-[10px] text-slate-400 truncate">
                    {tarihYaz(acik.form?.kontrol_tarihi)} · {acik.form?.seri || "—"} ·{" "}
                    {acik.form?.durum === "tamamlandi" ? "TAMAM" : "TASLAK"}
                  </p>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button onClick={() => pdf(acik.form, acik.sablon)} disabled={!!pdfYuk}
                    className="bg-teal-600 hover:bg-teal-700 disabled:opacity-60 px-3 py-2 rounded-xl text-[10px] font-black flex items-center gap-1.5 transition">
                    {pdfYuk
                      ? <><Loader2 size={13} className="animate-spin" /> PDF HAZIRLANIYOR…</>
                      : <><FileDown size={13} /> PDF</>}
                  </button>
                  <button onClick={() => setAcik(null)} className="bg-slate-800 hover:bg-red-500 p-2 rounded-xl transition">
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-auto bg-slate-100 p-2">
                {acikYuk && acik.maddeler.length === 0 ? (
                  <div className="py-16 text-center"><Loader2 className="w-7 h-7 animate-spin text-slate-400 mx-auto" /></div>
                ) : (
                  <iframe
                    title="Periyodik bakım formu önizleme"
                    srcDoc={onizlemeHtml}
                    className="w-full bg-white rounded-lg border border-slate-200"
                    style={{ height: "78vh" }}
                  />
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
