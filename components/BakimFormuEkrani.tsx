"use client";

// ----------------------------------------------------------------------------
// BUVİSAN — PERİYODİK BAKIM FORMU DOLDURMA 📋 (personel, mobil öncelikli)
// ----------------------------------------------------------------------------
//  AKIŞ
//    1) Şablon seç (Vinç / Yük Platformu) → 32 kontrol maddesi otomatik gelir
//    2) Müşteri · makine/seri · tarih+saat · künye (şablonun `alanlar` jsonb'si)
//    3) Her madde: ONAY / RET + not
//    4) NOT + kontrol eden (oturumdan) + firma görevlisi
//    5) İMZALAR: iki canvas (parmak/fare) → dataURL (max 600×200) → DB text kolon
//    6) TASLAK KAYDET (durum='taslak') veya TAMAMLA (durum='tamamlandi')
//       TAMAMLA → kaydeder, A4 PDF'i otomatik indirir, personel ekranına döner
//       (imza yoksa ENGELLEMEZ — confirm ile sorar)
//
//  GİRİŞ PARAMETRELERİ (?)
//    • form=<uuid>   → kayıtlı formu aç (taslak devamı / tamamlanmışı görüntüle)
//    • sablon=<kod>  → yeni formda şablon ön seçimi (vinc_periyodik...)
//    • musteri, telefon, makine, seri, ticket → iş kartından ön doldurma
//
//  ⚠️ Bu ekranda TUTAR / PRİM / MALİYET GÖSTERİLMEZ (personel görmemeli).
//  ⚠️ Tablolar: bakim_form · bakim_form_madde · bakim_form_sablon (SQL 212)
// ----------------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { bakimFormHtmlVerisi, bakimSaat, bakimTarihIso } from "@/lib/bakimFormuVeri";
import { bakimFormuPdfIndir } from "@/lib/bakimFormuPdf";
import ImzaKanvasi from "@/components/ImzaKanvasi";
import { motion } from "framer-motion";
import {
  ArrowLeft, Loader2, Check, X, Save, FileDown, CheckCircle2,
  AlertTriangle, ClipboardList, Building2, User, PenLine,
} from "lucide-react";

type SablonAlani = { etiket: string; tip?: string; satir?: number };

type Sablon = {
  id: string;
  kod: string;
  ad: string;
  versiyon: number;
  alanlar: SablonAlani[];
};

type Madde = {
  sablon_madde_id: string | null;
  grup: string;
  sira: number;
  madde: string;
  sonuc: "onay" | "ret" | null;
  notu: string;
};

const bugunIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const simdiSaat = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

/** 'VİNÇ PERİYODİK BAKIM FORMU' → 'VİNÇ' (şablon butonu etiketi) */
const kisaSablonAd = (ad: string) => {
  const s = String(ad || "").replace(/PERİYODİK\s+BAKIM\s+FORMU/gi, "").trim();
  return s || "BAKIM FORMU";
};

/** jsonb künye → düz metin sözlüğü (input'lar için) */
const kunyeNesnesi = (v: unknown): Record<string, string> => {
  const o: Record<string, string> = {};
  if (v && typeof v === "object" && !Array.isArray(v)) {
    Object.entries(v as Record<string, unknown>).forEach(([k, x]) => {
      if (x !== null && x !== undefined && typeof x !== "object") o[k] = String(x);
    });
  }
  return o;
};

export default function BakimFormuEkrani() {
  const router = useRouter();
  const parametre = useSearchParams();

  const formParam = (parametre.get("form") || "").trim();
  const sablonParam = (parametre.get("sablon") || "").trim();
  const musteriParam = (parametre.get("musteri") || "").trim();
  const telefonParam = (parametre.get("telefon") || "").trim();
  const makineParam = (parametre.get("makine") || "").trim();
  const seriParam = (parametre.get("seri") || "").trim();
  const ticketParam = (parametre.get("ticket") || "").trim();
  // Sadece gerçek uuid kabul edilir (yanlış parametre kaydı bozmasın)
  const ticketId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ticketParam)
    ? ticketParam
    : null;

  const [sablonlar, setSablonlar] = useState<Sablon[]>([]);
  const [sablon, setSablon] = useState<Sablon | null>(null);
  const [maddeler, setMaddeler] = useState<Madde[]>([]);
  const [kunye, setKunye] = useState<Record<string, string>>({});

  const [musteri, setMusteri] = useState(musteriParam);
  const [telefon, setTelefon] = useState(telefonParam);
  const [makine, setMakine] = useState(makineParam);
  const [seri, setSeri] = useState(seriParam);
  const [tarih, setTarih] = useState(bugunIso);
  const [saat, setSaat] = useState(simdiSaat);
  const [notlar, setNotlar] = useState("");
  const [kontrolEden, setKontrolEden] = useState("");
  const [firmaGorevlisi, setFirmaGorevlisi] = useState("");
  // İmzalar: dataURL (image/png, max 600×200) — DB'de text kolon
  const [kontrolImza, setKontrolImza] = useState("");
  const [firmaImza, setFirmaImza] = useState("");

  const [formId, setFormId] = useState<string | null>(formParam || null);
  const [mevcutDurum, setMevcutDurum] = useState<"taslak" | "tamamlandi" | null>(null);
  const [oturumId, setOturumId] = useState<string | null>(null);

  const [yukleniyor, setYukleniyor] = useState(true);
  const [kaydediliyor, setKaydediliyor] = useState<null | "taslak" | "tamamlandi">(null);
  const [pdfBekliyor, setPdfBekliyor] = useState(false);
  const [hata, setHata] = useState("");
  const [bilgi, setBilgi] = useState("");
  const [tamamlandi, setTamamlandi] = useState(false);
  const [pdfUyarisi, setPdfUyarisi] = useState("");
  const [sonPdf, setSonPdf] = useState<{ kayit: any; sablon: any } | null>(null);

  /** Şablondan madde listesi çek */
  const maddeGetir = useCallback(async (sablonId: string): Promise<Madde[]> => {
    const { data } = await supabase
      .from("bakim_form_sablon_madde")
      .select("id, grup, sira, madde")
      .eq("sablon_id", sablonId)
      .order("sira", { ascending: true });
    return ((data || []) as any[]).map((m) => ({
      sablon_madde_id: m.id,
      grup: String(m.grup || ""),
      sira: Number(m.sira) || 0,
      madde: String(m.madde || ""),
      sonuc: null,
      notu: "",
    }));
  }, []);

  // ── AÇILIŞ: oturum + şablonlar + (varsa) mevcut form ──────────────────────
  useEffect(() => {
    let iptal = false;

    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) { router.replace("/login"); return; }
        setOturumId(session.user.id);

        const { data: profil } = await supabase
          .from("profiles").select("full_name").eq("id", session.user.id).maybeSingle();

        let kayitli: string | null = null;
        try { kayitli = window.localStorage.getItem("buvisan_personel_adi"); } catch { /* yoksay */ }
        const benimAd = String((profil as any)?.full_name || "").trim() || String(kayitli || "").trim();
        if (benimAd) setKontrolEden((o) => o || benimAd);

        const { data: sab, error: sabHata } = await supabase
          .from("bakim_form_sablon")
          .select("id, kod, ad, versiyon, alanlar")
          .eq("aktif", true)
          .order("kod", { ascending: true });

        if (sabHata) { setHata("Şablonlar okunamadı: " + sabHata.message); return; }

        const liste = ((sab || []) as unknown as Sablon[]).map((s) => ({
          ...s,
          alanlar: Array.isArray(s.alanlar) ? s.alanlar : [],
        }));
        if (iptal) return;
        setSablonlar(liste);

        if (liste.length === 0) {
          setHata("Bakım formu şablonu bulunamadı. SQL 212 çalıştırıldı mı?");
          return;
        }

        if (formParam) {
          // ── KAYITLI FORM (taslak devamı / tamamlanmışı görüntüle) ──
          const { data: f, error: fHata } = await supabase
            .from("bakim_form").select("*").eq("id", formParam).maybeSingle();

          if (fHata || !f) {
            setHata("Form bulunamadı. " + (fHata?.message || ""));
            return;
          }

          const kayit: any = f;
          const secili: Sablon =
            liste.find((x) => x.id === kayit.sablon_id) || {
              id: String(kayit.sablon_id || ""),
              kod: "",
              ad: "PERİYODİK BAKIM FORMU",
              versiyon: Number(kayit.sablon_versiyon) || 1,
              alanlar: [],
            };

          setSablon(secili);
          setMevcutDurum(kayit.durum === "tamamlandi" ? "tamamlandi" : "taslak");
          setMusteri(String(kayit.musteri || ""));
          setTelefon(String(kayit.musteri_telefon || ""));
          setMakine(String(kayit.makine || ""));
          setSeri(String(kayit.seri || ""));
          setTarih(bakimTarihIso(kayit.kontrol_tarihi) || bugunIso());
          setSaat(bakimSaat(kayit.kontrol_saati) || simdiSaat());
          setNotlar(String(kayit.notlar || ""));
          setKontrolEden(String(kayit.kontrol_eden_ad || benimAd));
          setFirmaGorevlisi(String(kayit.firma_gorevlisi_ad || ""));
          setKontrolImza(String(kayit.kontrol_eden_imza || ""));
          setFirmaImza(String(kayit.firma_gorevlisi_imza || ""));
          setKunye(kunyeNesnesi(kayit.kunye));

          const { data: md } = await supabase
            .from("bakim_form_madde").select("*").eq("form_id", formParam).order("sira", { ascending: true });

          const yazili = ((md || []) as any[]).map((m) => ({
            sablon_madde_id: m.sablon_madde_id || null,
            grup: String(m.grup || ""),
            sira: Number(m.sira) || 0,
            madde: String(m.madde || ""),
            sonuc: (m.sonuc === "onay" || m.sonuc === "ret" ? m.sonuc : null) as Madde["sonuc"],
            notu: String(m.notu || ""),
          }));

          setMaddeler(yazili.length > 0 ? yazili : await maddeGetir(secili.id));
        } else {
          // ── YENİ FORM ──
          const secili = liste.find((x) => x.kod === sablonParam) || liste[0];
          setSablon(secili);
          setMaddeler(await maddeGetir(secili.id));
        }
      } catch (e: any) {
        setHata("Form yüklenemedi: " + (e?.message || "bilinmeyen hata"));
      } finally {
        if (!iptal) setYukleniyor(false);
      }
    })();

    return () => { iptal = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Künye satırları — şablonun `alanlar` jsonb'sinden (ONAY/RET kutuları hariç) */
  const kunyeAlanlari = useMemo(
    () => (sablon?.alanlar || []).filter((a) => String(a?.tip || "text") !== "onay_ret" && String(a?.etiket || "").trim()),
    [sablon]
  );

  /** Maddeleri ARDIŞIK gruplara ayır (PDF ile birebir aynı başlıklar) */
  const gruplar = useMemo(() => {
    const g: { ad: string; items: { m: Madde; i: number }[] }[] = [];
    maddeler.forEach((m, i) => {
      const ad = (m.grup || "KONTROL MADDELERİ").trim();
      const son = g[g.length - 1];
      if (son && son.ad === ad) son.items.push({ m, i });
      else g.push({ ad, items: [{ m, i }] });
    });
    return g;
  }, [maddeler]);

  const isaretli = useMemo(() => maddeler.filter((m) => m.sonuc).length, [maddeler]);
  const retSayisi = useMemo(() => maddeler.filter((m) => m.sonuc === "ret").length, [maddeler]);

  const maddeGuncelle = (i: number, degisim: Partial<Madde>) => {
    setMaddeler((o) => o.map((m, x) => (x === i ? { ...m, ...degisim } : m)));
  };

  /** Şablon değiştir (işaretlenen madde varsa onay ister) */
  const sablonSec = async (s: Sablon) => {
    if (!s || s.id === sablon?.id) return;
    const dolu = maddeler.filter((m) => m.sonuc || (m.notu || "").trim()).length;
    if (dolu > 0 && !window.confirm("Şablon değiştirilirse işaretlediğin maddeler sıfırlanır. Devam edilsin mi?")) return;
    setHata("");
    setBilgi("");
    setYukleniyor(true);
    try {
      setSablon(s);
      setMaddeler(await maddeGetir(s.id));
      setKunye({});
      setFormId(null);
      setMevcutDurum(null);
    } finally {
      setYukleniyor(false);
    }
  };

  /** Kayıt gövdesi (DB kolonları) */
  const veriPaketi = () => ({
    sablon_id: sablon?.id || null,
    sablon_versiyon: Number(sablon?.versiyon) || 1,
    musteri: musteri.trim() || null,
    musteri_telefon: telefon.trim() || null,
    makine: makine.trim() || null,
    seri: seri.trim() || null,
    kontrol_tarihi: tarih || null,
    kontrol_saati: saat.trim() || null,
    kunye,
    notlar: notlar.trim() || null,
    kontrol_eden_ad: (kontrolEden || "").trim() || null,
    // ✍️ imza: dataURL varsa yazılır; yoksa null (kolon text, base64)
    kontrol_eden_imza: kontrolImza || null,
    firma_gorevlisi_ad: firmaGorevlisi.trim() || null,
    firma_gorevlisi_imza: firmaImza || null,
    personel: (kontrolEden || "").trim() || null,
    ticket_id: ticketId,
  });

  const maddeSatirlari = (id: string | null) =>
    maddeler.map((m) => ({
      form_id: id,
      sablon_madde_id: m.sablon_madde_id,
      grup: m.grup || null,
      sira: m.sira,
      madde: m.madde,
      sonuc: m.sonuc,
      notu: (m.notu || "").trim() || null,
    }));

  /** PDF verisi (kaydedilmiş satır + yazılan maddeler) */
  const pdfKaydi = (id: string | null, durum: "taslak" | "tamamlandi") => ({
    ...veriPaketi(),
    id,
    durum,
    maddeler,
  });

  /** TAMAMLA → vektörel PDF (tek sayfa). Hata fırlarsa ekran çökmez, uyarı gösterir. */
  const pdfIndir = async (kayit: any, hedefSablon: any) => {
    if (pdfBekliyor) return;                    // çift tıklama koruması
    setPdfBekliyor(true);
    setPdfUyarisi("");
    try {
      const veri = bakimFormHtmlVerisi(kayit, hedefSablon);
      await bakimFormuPdfIndir(veri, { kimlik: kayit?.id ?? null });
      return true;
    } catch {
      setPdfUyarisi("⚠️ PDF oluşturulamadı. Form kaydedildi; admin ekranından PDF alabilirsin.");
      return false;
    } finally {
      setPdfBekliyor(false);
    }
  };

  // ── KAYDET / TAMAMLA ──────────────────────────────────────────────────────
  const kaydet = async (hedef: "taslak" | "tamamlandi") => {
    if (!sablon || !oturumId || kaydediliyor) return;
    setHata("");
    setBilgi("");

    const ad = (kontrolEden || "").trim();
    if (!ad) { setHata("Kontrol eden ad / soyad zorunlu."); return; }
    if (hedef === "tamamlandi" && isaretli === 0) {
      setHata("Tamamlamak için en az bir maddeyi ONAY veya RET olarak işaretle.");
      return;
    }
    // ✍️ İmza eksikse ENGELLEME — personel telefonla imzalatamadığında devam edebilsin
    if (hedef === "tamamlandi" && (!kontrolImza || !firmaImza)) {
      const eksik = [!kontrolImza ? "kontrolü yapan" : "", !firmaImza ? "firma görevlisi" : ""]
        .filter(Boolean).join(" ve ");
      if (!window.confirm(`İmza eklenmedi, yine de tamamlanacak mı?\n\nEksik imza: ${eksik}`)) return;
    }

    setKaydediliyor(hedef);
    try {
      const govde: any = { ...veriPaketi(), durum: hedef };
      let id: string | null = formId;

      if (id) {
        const { error } = await supabase.from("bakim_form").update(govde).eq("id", id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("bakim_form")
          .insert([{ ...govde, created_by: oturumId }])
          .select("id")
          .single();
        if (error) throw error;
        id = (data as any)?.id || null;
        if (!id) throw new Error("Form numarası alınamadı.");
        setFormId(id);
      }

      setMevcutDurum(hedef);
      // Maddeler SNAPSHOT olarak yeniden yazılır (şablon sonradan değişse de form bozulmaz)
      const { error: silHata } = await supabase.from("bakim_form_madde").delete().eq("form_id", id);
      if (silHata) throw silHata;

      const satirlar = maddeSatirlari(id);
      if (satirlar.length > 0) {
        const { error: ekleHata } = await supabase.from("bakim_form_madde").insert(satirlar);
        if (ekleHata) throw ekleHata;
      }

      if (hedef === "tamamlandi") {
        const kayit = pdfKaydi(id, "tamamlandi");
        setSonPdf({ kayit, sablon });
        setTamamlandi(true);
        await pdfIndir(kayit, sablon);       // ⭐ otomatik PDF indir
        setTimeout(() => router.push("/personel"), 1600);   // sonra personel ekranı
      } else {
        setBilgi("✅ Taslak kaydedildi. Formu istediğin zaman bu ekrandan tamamlayabilirsin.");
      }
    } catch (e: any) {
      const mesaj = String(e?.message || "Kayıt hatası");
      setHata(
        /relation .* does not exist|schema cache|Could not find/i.test(mesaj)
          ? "Kayıt tablosu bulunamadı — SQL 212 çalıştırıldı mı? (" + mesaj + ")"
          : "Kaydedilemedi: " + mesaj
      );
    } finally {
      setKaydediliyor(null);
    }
  };

  // ── EKRANLAR ──────────────────────────────────────────────────────────────
  if (yukleniyor) {
    return (
      <div className="min-h-[100dvh] bg-slate-900 grid place-items-center text-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="animate-spin" size={30} />
          <p className="text-[11px] font-black tracking-widest">BAKIM FORMU YÜKLENİYOR</p>
        </div>
      </div>
    );
  }

  if (tamamlandi) {
    return (
      <div className="min-h-[100dvh] bg-slate-100 flex flex-col items-center justify-center p-6 text-center">
        <motion.div initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
          className="w-20 h-20 rounded-full bg-emerald-100 grid place-items-center">
          <CheckCircle2 size={42} className="text-emerald-600" />
        </motion.div>
        <h1 className="mt-4 text-xl font-black text-slate-800">FORM TAMAMLANDI</h1>
        <p className="text-[12px] font-bold text-slate-500 mt-1 max-w-[280px] leading-relaxed">
          Bakım formu kaydedildi{pdfUyarisi ? "." : " ve PDF indirildi."} Personel ekranına dönülüyor...
        </p>
        {pdfUyarisi && (
          <p className="mt-3 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 max-w-[320px]">
            {pdfUyarisi}
          </p>
        )}
        <div className="mt-5 w-full max-w-[320px] space-y-2">
          {sonPdf && (
            <button onClick={() => pdfIndir(sonPdf.kayit, sonPdf.sablon)} disabled={pdfBekliyor}
              className="w-full min-h-[46px] rounded-xl bg-white border border-slate-300 text-slate-700 text-[11px] font-black flex items-center justify-center gap-1.5 disabled:opacity-60">
              {pdfBekliyor
                ? <><Loader2 size={14} className="animate-spin" /> PDF HAZIRLANIYOR…</>
                : <><FileDown size={14} /> PDF'İ TEKRAR İNDİR</>}
            </button>
          )}
          <button onClick={() => router.push("/personel")}
            className="w-full min-h-[46px] rounded-xl bg-slate-900 text-white text-[11px] font-black flex items-center justify-center gap-1.5">
            <ArrowLeft size={14} /> PERSONEL EKRANINA DÖN
          </button>
        </div>
      </div>
    );
  }

  const tamamlanmisForm = mevcutDurum === "tamamlandi";

  return (
    <div className="min-h-[100dvh] bg-slate-100 font-sans pb-32">
      {/* ÜST BAR */}
      <header className="sticky top-0 z-40 bg-slate-900 text-white px-3 py-3 shadow-lg">
        <div className="max-w-2xl mx-auto flex items-center gap-2.5">
          <button onClick={() => router.push("/personel")} aria-label="Geri"
            className="w-10 h-10 rounded-xl bg-white/10 grid place-items-center shrink-0 active:scale-95 transition">
            <ArrowLeft size={18} />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="text-[13px] font-black leading-none truncate">PERİYODİK BAKIM FORMU</h1>
            <p className="text-[10px] font-bold text-slate-400 mt-1">
              {isaretli}/{maddeler.length} madde işaretlendi{retSayisi > 0 ? ` · ${retSayisi} RET` : ""}
            </p>
          </div>
          <span className={`shrink-0 text-[9px] font-black px-2 py-1 rounded-lg border ${
            tamamlanmisForm
              ? "bg-emerald-400/15 border-emerald-400/30 text-emerald-300"
              : formId
                ? "bg-amber-400/15 border-amber-400/30 text-amber-300"
                : "bg-white/10 border-white/20 text-slate-300"}`}>
            {tamamlanmisForm ? "TAMAM" : formId ? "TASLAK" : "YENİ"}
          </span>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-3 space-y-3">
        {hata && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 flex items-start gap-2">
            <AlertTriangle size={15} className="text-rose-500 shrink-0 mt-0.5" />
            <p className="text-[11px] font-bold text-rose-700 leading-relaxed">{hata}</p>
          </div>
        )}
        {bilgi && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3">
            <p className="text-[11px] font-bold text-emerald-700 leading-relaxed">{bilgi}</p>
          </div>
        )}
        {tamamlanmisForm && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3">
            <p className="text-[11px] font-bold text-amber-800 leading-relaxed">
              Bu form daha önce tamamlandı. Değişiklik yaparsan TAMAMLA ile yeniden kaydet.
            </p>
          </div>
        )}

        {/* 1) ŞABLON */}
        <section className="bg-white rounded-2xl border border-slate-200 p-3">
          <h2 className="text-[10px] font-black tracking-wider text-slate-500 flex items-center gap-1.5 mb-2">
            <ClipboardList size={12} /> ŞABLON
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {sablonlar.map((s) => {
              const sec = s.id === sablon?.id;
              return (
                <button key={s.id} type="button" onClick={() => sablonSec(s)}
                  aria-pressed={sec}
                  className={`min-h-[52px] rounded-xl border px-2 text-[11px] font-black leading-tight transition active:scale-[0.98] ${
                    sec ? "bg-slate-900 border-slate-900 text-white" : "bg-white border-slate-200 text-slate-600"}`}>
                  <span className="block text-base leading-none mb-1">
                    {s.kod === "yuk_platformu_periyodik" ? "🏢" : "🏗️"}
                  </span>
                  {kisaSablonAd(s.ad)}
                </button>
              );
            })}
          </div>
        </section>

        {/* 2) MÜŞTERİ / MAKİNE */}
        <section className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2">
          <h2 className="text-[10px] font-black tracking-wider text-slate-500 flex items-center gap-1.5">
            <Building2 size={12} /> MÜŞTERİ / MAKİNE
          </h2>

          <label className="block">
            <span className="text-[9px] font-black text-slate-400 ml-1">MÜŞTERİ</span>
            <input value={musteri} onChange={(e) => setMusteri(e.target.value)}
              placeholder="Firma adı"
              className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13px] font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none focus:bg-white focus:border-teal-500" />
          </label>

          <label className="block">
            <span className="text-[9px] font-black text-slate-400 ml-1">TELEFON</span>
            <input value={telefon} onChange={(e) => setTelefon(e.target.value)} type="tel" inputMode="tel"
              placeholder="0"
              className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13px] font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none focus:bg-white focus:border-teal-500" />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[9px] font-black text-slate-400 ml-1">MAKİNE</span>
              <input value={makine} onChange={(e) => setMakine(e.target.value)}
                placeholder="Örn. 10 TON KÖPRÜ VİNÇ"
                className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13px] font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none focus:bg-white focus:border-teal-500" />
            </label>
            <label className="block">
              <span className="text-[9px] font-black text-slate-400 ml-1">SERİ NO</span>
              <input value={seri} onChange={(e) => setSeri(e.target.value)}
                placeholder="Seri / şase no"
                className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13px] font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none focus:bg-white focus:border-teal-500" />
            </label>
            <label className="block">
              <span className="text-[9px] font-black text-slate-400 ml-1">KONTROL TARİHİ</span>
              <input value={tarih} onChange={(e) => setTarih(e.target.value)} type="date"
                className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13px] font-bold text-slate-800 outline-none focus:bg-white focus:border-teal-500" />
            </label>
            <label className="block">
              <span className="text-[9px] font-black text-slate-400 ml-1">KONTROL SAATİ</span>
              <input value={saat} onChange={(e) => setSaat(e.target.value)} type="time"
                className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13px] font-bold text-slate-800 outline-none focus:bg-white focus:border-teal-500" />
            </label>
          </div>
        </section>

        {/* 3) KÜNYE — şablondan dinamik */}
        {kunyeAlanlari.length > 0 && (
          <section className="bg-white rounded-2xl border border-slate-200 p-3">
            <h2 className="text-[10px] font-black tracking-wider text-slate-500 flex items-center gap-1.5 mb-2">
              <PenLine size={12} /> KÜNYE
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {kunyeAlanlari.map((a) => (
                <label key={a.etiket} className="block">
                  <span className="text-[9px] font-black text-slate-400 ml-1">{a.etiket}</span>
                  <input value={kunye[a.etiket] || ""}
                    onChange={(e) => setKunye((o) => ({ ...o, [a.etiket]: e.target.value }))}
                    placeholder="—"
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13px] font-bold text-slate-800 placeholder:text-slate-300 outline-none focus:bg-white focus:border-teal-500" />
                </label>
              ))}
            </div>
          </section>
        )}

        {/* 4) KONTROL MADDELERİ — grup başlıklarıyla */}
        {gruplar.map((g) => {
          const grupIsaretli = g.items.filter((x) => x.m.sonuc).length;
          return (
            <section key={g.ad} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="bg-slate-100 border-l-4 border-teal-600 px-3 py-2 flex items-center justify-between gap-2">
                <h2 className="text-[11px] font-black text-slate-700 truncate">{g.ad}</h2>
                <span className="text-[9px] font-black text-slate-500 shrink-0">{grupIsaretli}/{g.items.length}</span>
              </div>
              <div className="divide-y divide-slate-100">
                {g.items.map(({ m, i }) => (
                  <div key={`${m.sira}-${i}`} className="p-2.5">
                    <p className="text-[12px] font-bold text-slate-800 leading-snug">
                      <span className="text-slate-400 font-black">{m.sira}.</span> {m.madde}
                    </p>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <button type="button" aria-pressed={m.sonuc === "onay"}
                        onClick={() => maddeGuncelle(i, { sonuc: m.sonuc === "onay" ? null : "onay" })}
                        className={`min-h-[42px] rounded-xl border text-[11px] font-black flex items-center justify-center gap-1.5 transition active:scale-[0.98] ${
                          m.sonuc === "onay"
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : "bg-white border-slate-200 text-slate-500"}`}>
                        <Check size={14} /> ONAY
                      </button>
                      <button type="button" aria-pressed={m.sonuc === "ret"}
                        onClick={() => maddeGuncelle(i, { sonuc: m.sonuc === "ret" ? null : "ret" })}
                        className={`min-h-[42px] rounded-xl border text-[11px] font-black flex items-center justify-center gap-1.5 transition active:scale-[0.98] ${
                          m.sonuc === "ret"
                            ? "bg-rose-600 border-rose-600 text-white"
                            : "bg-white border-slate-200 text-slate-500"}`}>
                        <X size={14} /> RET
                      </button>
                    </div>
                    <input value={m.notu}
                      onChange={(e) => maddeGuncelle(i, { notu: e.target.value })}
                      placeholder="Not (isteğe bağlı)"
                      className="mt-2 w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-[12px] font-medium text-slate-700 placeholder:text-slate-400 outline-none focus:bg-white focus:border-teal-500" />
                  </div>
                ))}
              </div>
            </section>
          );
        })}

        {/* 5) NOT */}
        <section className="bg-white rounded-2xl border border-slate-200 p-3">
          <h2 className="text-[10px] font-black tracking-wider text-slate-500 mb-2">NOT</h2>
          <textarea value={notlar} onChange={(e) => setNotlar(e.target.value)} rows={4}
            placeholder="Yapılan işlemler, değişen parçalar, öneriler..."
            className="w-full min-h-[96px] rounded-xl border border-slate-200 bg-slate-50 p-3 text-[12px] font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white focus:border-teal-500" />
        </section>

        {/* 6) İMZALAR */}
        <section className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2">
          <h2 className="text-[10px] font-black tracking-wider text-slate-500 flex items-center gap-1.5">
            <User size={12} /> İMZALAR
          </h2>
          <label className="block">
            <span className="text-[9px] font-black text-slate-400 ml-1">KONTROL EDEN (AD / SOYAD)</span>
            <input value={kontrolEden} onChange={(e) => setKontrolEden(e.target.value)}
              placeholder="Oturumdan otomatik gelir"
              className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13px] font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none focus:bg-white focus:border-teal-500" />
          </label>

          {/* ✍️ parmak / fare ile imza — canvas, max 600×200 px dataURL */}
          <ImzaKanvasi etiket="KONTROLÜ YAPAN İMZA" deger={kontrolImza} onDegisim={setKontrolImza} />

          <label className="block">
            <span className="text-[9px] font-black text-slate-400 ml-1">FİRMA GÖREVLİSİ (AD / SOYAD)</span>
            <input value={firmaGorevlisi} onChange={(e) => setFirmaGorevlisi(e.target.value)}
              placeholder="Müşteri yetkilisi"
              className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13px] font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-medium outline-none focus:bg-white focus:border-teal-500" />
          </label>

          <ImzaKanvasi etiket="FİRMA GÖREVLİSİ İMZA" deger={firmaImza} onDegisim={setFirmaImza} />

          <p className="text-[9px] font-bold text-slate-400 leading-relaxed px-1">
            İmza eklenmezse TAMAMLA seni uyarır; yine de kaydedebilirsin.
          </p>
        </section>

        <p className="text-[10px] text-slate-400 font-medium text-center px-4 leading-relaxed">
          TAMAMLA → formu kaydeder, A4 PDF'i indirir ve personel ekranına döner.
        </p>
      </main>

      {/* ALT AKSİYON ÇUBUĞU */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 px-3 pt-2.5"
        style={{ paddingBottom: "max(0.625rem, env(safe-area-inset-bottom))" }}>
        <div className="max-w-2xl mx-auto grid grid-cols-2 gap-2">
          {tamamlanmisForm ? (
            <button type="button" disabled={pdfBekliyor}
              onClick={() => { const k = pdfKaydi(formId, "tamamlandi"); pdfIndir(k, sablon); }}
              className="min-h-[46px] rounded-xl border border-slate-300 bg-white text-slate-700 text-[11px] font-black flex items-center justify-center gap-1.5 disabled:opacity-60">
              {pdfBekliyor
                ? <><Loader2 size={14} className="animate-spin" /> PDF HAZIRLANIYOR…</>
                : <><FileDown size={14} /> PDF İNDİR</>}
            </button>
          ) : (
            <button type="button" disabled={kaydediliyor !== null}
              onClick={() => kaydet("taslak")}
              className="min-h-[46px] rounded-xl border border-slate-300 bg-white text-slate-700 text-[11px] font-black flex items-center justify-center gap-1.5 disabled:opacity-60">
              {kaydediliyor === "taslak" ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} TASLAK KAYDET
            </button>
          )}
          <button type="button" disabled={kaydediliyor !== null || pdfBekliyor}
            onClick={() => kaydet("tamamlandi")}
            className="min-h-[46px] rounded-xl bg-emerald-600 text-white text-[11px] font-black flex items-center justify-center gap-1.5 disabled:opacity-60">
            {kaydediliyor === "tamamlandi" ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />} TAMAMLA
          </button>
        </div>
      </div>
    </div>
  );
}
