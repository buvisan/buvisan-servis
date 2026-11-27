"use client";

// ----------------------------------------------------------------------------
// BUVISAN - SAHA EKIBI GUNLUK SERVIS PLANI 📅
// ----------------------------------------------------------------------------
//  * Bugun ve yarin icin TUM ekibin randevu planini gosterir
//  * Kendi adi gecen isleri VURGULAR ("SEN" rozeti + mavi cerceve)
//  * Is kartindan tek dokunusla servis raporu formunu acar
//  * Isimler birebir ayni yazilmasa da eslesir (Turkce karakter/harf toleransi)
//  MEVCUT SAYFAYA SADECE EKLENIR, hicbir seyi degistirmez.
// ----------------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import BakimFormu from '@/components/BakimFormu';
import { isimEslesiyor } from '@/lib/personel';
import { motion } from 'framer-motion';
import {
  CalendarDays, MapPin, Phone, Wrench, FileText, CheckCircle2, AlertTriangle,
  Search, CalendarClock, Users, RefreshCw, Loader2, ChevronRight, Mic, Navigation
} from 'lucide-react';

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

const isoTarih = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const tarihYaz = (t: string) => {
  if (!t) return '';
  const [y, m, g] = t.split('-').map(Number);
  const d = new Date(y, m - 1, g);
  return `${g} ${AYLAR[m - 1]} ${y}, ${GUNLER[(d.getDay() + 6) % 7]}`;
};

const IS_TIPI: Record<string, { ad: string; sinif: string; ikon: any }> = {
  ariza: { ad: 'Arıza / Servis', sinif: 'bg-rose-100 text-rose-700 border-rose-200', ikon: AlertTriangle },
  kesif: { ad: 'Keşif', sinif: 'bg-indigo-100 text-indigo-700 border-indigo-200', ikon: Search },
  bakim: { ad: 'Bakım', sinif: 'bg-blue-100 text-blue-700 border-blue-200', ikon: CalendarClock },
};

// BAKIM FORMU STATE
export default function GununPlani({
  aktifPersonel,
  onRaporAc,
}: {
  aktifPersonel: any;
  onRaporAc: (ticket: any) => void;
}) {
  const router = useRouter();
  const [kayitlar, setKayitlar] = useState<any[]>([]);
  const [gecikmisKayitlar, setGecikmisKayitlar] = useState<any[]>([]);
  const [biletler, setBiletler] = useState<Record<string, any>>({});
  const [bakimTip, setBakimTip] = useState<'vinc'|'asansor'|null>(null);
  const [bakimKayit, setBakimKayit] = useState<any>(null);
  const [bakimSayaci, setBakimSayaci] = useState(0);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [benimAdim, setBenimAdim] = useState('');
  const [acikGun, setAcikGun] = useState<'bugun' | 'yarin' | 'gecikmis'>('bugun');

  // 🆕 PERİYODİK BAKIM FORMU (yeni sistem) → /personel/bakim-formu
  //    Eski BakimFormu modalı bozulmadan altta "KLASİK FORM" olarak duruyor.
  const yeniBakimFormu = (r: any, kod: 'vinc_periyodik' | 'yuk_platformu_periyodik') => {
    const p = new URLSearchParams({ sablon: kod });
    if (r?.musteri_adi) p.set('musteri', String(r.musteri_adi));
    if (r?.telefon) p.set('telefon', String(r.telefon));
    if (r?.ticket_id) p.set('ticket', String(r.ticket_id));
    router.push('/personel/bakim-formu?' + p.toString());
  };

  const klasikBakimFormu = (r: any, tip: 'vinc' | 'asansor') => {
    setBakimKayit({ musteri: r.musteri_adi, yetkili: r.yetkili, telefon: r.telefon, adres: r.adres, ticketId: r.ticket_id });
    setBakimTip(tip);
  };

  const bugun = isoTarih(new Date());
  const yarin = isoTarih(new Date(Date.now() + 86400000));
  // Gecikmiş işler: son 30 günün tamamlanmamış randevuları
  const gecmisSinir = isoTarih(new Date(Date.now() - 30 * 86400000));

  // Kayitli isim tercihi varsa onu, yoksa profil adini kullan
  useEffect(() => {
    let kayitli: string | null = null;
    try { kayitli = window.localStorage.getItem('buvisan_personel_adi'); } catch { /* yoksay */ }
    setBenimAdim(kayitli || aktifPersonel?.full_name || '');
  }, [aktifPersonel]);

  const verileriGetir = useCallback(async () => {
    setYukleniyor(true);
    try {
      // 1) Bugün + yarın   2) Son 30 günün tamamlanmamış (gecikmiş) randevuları
      const [aRes, gRes] = await Promise.all([
        supabase
          .from('randevular')
          .select('*')
          .in('randevu_tarihi', [bugun, yarin])
          .neq('durum', 'iptal')
          .order('randevu_tarihi', { ascending: true })
          .order('slot', { ascending: true }),
        supabase
          .from('randevular')
          .select('*')
          .gte('randevu_tarihi', gecmisSinir)
          .lt('randevu_tarihi', bugun)
          .neq('durum', 'iptal')
          .neq('durum', 'yapildi')
          .order('randevu_tarihi', { ascending: true })
          .order('slot', { ascending: true }),
      ]);

      if (aRes.error) console.warn('Plan alinamadi:', aRes.error.message);

      const liste = (aRes.data || []) as any[];
      const gecikmis = (gRes.data || []) as any[];

      setKayitlar(liste);
      setGecikmisKayitlar(gecikmis);

      const idler = [...liste, ...gecikmis].map((r: any) => r.ticket_id).filter(Boolean);
      if (idler.length > 0) {
        const { data: tData } = await supabase.from('service_tickets').select('*, cranes(*)').in('id', idler);
        const harita: Record<string, any> = {};
        (tData || []).forEach((t: any) => { harita[t.id] = t; });
        setBiletler(harita);
      } else {
        setBiletler({});
      }
    } finally {
      setYukleniyor(false);
    }
  }, [bugun, yarin, gecmisSinir]);

  useEffect(() => { verileriGetir(); }, [verileriGetir]);

  // Sekmeye geri donuldugunde plani tazele
  useEffect(() => {
    const elle = () => { if (!document.hidden) verileriGetir(); };
    document.addEventListener('visibilitychange', elle);
    return () => document.removeEventListener('visibilitychange', elle);
  }, [verileriGetir]);

  // Personel alanı "A - B" şeklinde birden fazla kişi içerebilir; her birini ayrı sınarız
  const benimMi = useCallback((r: any) => {
    if (!benimAdim) return false;
    const kisiler = String(r?.atanan_personel || '')
      .split(' - ')
      .map((x) => x.trim())
      .filter(Boolean);
    return kisiler.some((k) => isimEslesiyor(k, benimAdim));
  }, [benimAdim]);

  // ✅ TÜM İŞLER GÖRÜNÜR — bitenler listeden KALKMAZ, sadece soluk + "YAPILDI" görünür.
  //    Böylece planlayıcıdaki "9/20 randevu" ile personel ekranındaki sayı eşleşir.
  const bitenMi = useCallback((r: any) => {
    const t = r.ticket_id ? (biletler[r.ticket_id] || {}) : {};
    const devam = t.pipeline_status === 'devam_ediyor' || t.status === 'devam_ediyor';
    if (devam) return false;   // DEVAM EDİYOR ise açık iş sayılır
    if (r.durum === 'yapildi') return true;
    if (t.pipeline_status === 'tamamlandi' || t.status === 'tamamlandi') return true;
    return false;
  }, [biletler]);

  const bugunListe = useMemo(() => kayitlar.filter((r) => String(r.randevu_tarihi).slice(0, 10) === bugun), [kayitlar, bugun]);
  const yarinListe = useMemo(() => kayitlar.filter((r) => String(r.randevu_tarihi).slice(0, 10) === yarin), [kayitlar, yarin]);

  // Açık işler önce (randevu sırasıyla)
  const sirala = useCallback((liste: any[]) => {
    return [...liste].sort((a, b) => {
      const ba = bitenMi(a) ? 1 : 0;
      const bb = bitenMi(b) ? 1 : 0;
      if (ba !== bb) return ba - bb;
      return Number(a.slot || 0) - Number(b.slot || 0);
    });
  }, [bitenMi]);

  // ✅ LİSTEDE SADECE AÇIK İŞLER — "yapıldı/tamamlandı" olanlar listeden kalkar.
  //    Sayaçlar ise TOPLAMI gösterir → planlayıcı (9) ile çelişki olmaz.
  const acikListe = useCallback((liste: any[]) => sirala(liste.filter((r) => !bitenMi(r))), [sirala, bitenMi]);

  // ⏰ GECİKMİŞ: son 30 günden kalan, hâlâ yapılmamış işler (en eski = en çok geciken önce)
  //    Sıralama sorgudan geliyor (tarih → slot); burada yeniden sıralamıyoruz.
  const gecikmisListe = useMemo(
    () => gecikmisKayitlar.filter((r) => !bitenMi(r)),
    [gecikmisKayitlar, bitenMi]
  );

  const gosterilecek = acikGun === 'gecikmis'
    ? gecikmisListe
    : acikListe(acikGun === 'bugun' ? bugunListe : yarinListe);

  const acikBugun = bugunListe.filter((r) => !bitenMi(r)).length;
  const acikYarin = yarinListe.filter((r) => !bitenMi(r)).length;
  const bitenBugun = bugunListe.length - acikBugun;
  const bitenYarin = yarinListe.length - acikYarin;
  const benimBugun = bugunListe.filter((r) => !bitenMi(r) && benimMi(r)).length;
  const gunBiten = acikGun === 'bugun' ? bitenBugun : acikGun === 'yarin' ? bitenYarin : 0;

  // Gecikmiş liste boşalırsa (hepsi yapıldı) sekmeyi kapat
  useEffect(() => {
    if (acikGun === 'gecikmis' && gecikmisListe.length === 0 && !yukleniyor) {
      setAcikGun('bugun');
    }
  }, [acikGun, gecikmisListe.length, yukleniyor]);

  // Planda gecen tum personel isimleri (eslesme olmazsa secim icin)
  const tumIsimler = useMemo(() => {
    const s = new Set<string>();
    kayitlar.forEach((r) =>
      String(r.atanan_personel || '').split(' - ').map((x) => x.trim()).filter(Boolean).forEach((x) => s.add(x))
    );
    return Array.from(s).sort();
  }, [kayitlar]);

  const eslesmeVar = kayitlar.some(benimMi);

  const isimSec = (isim: string) => {
    setBenimAdim(isim);
    try { window.localStorage.setItem('buvisan_personel_adi', isim); } catch { /* yoksay */ }
  };

  return (
    <div className="px-4 pt-4">
      <div className="bg-white rounded-[2rem] shadow-lg border border-slate-200 overflow-hidden">

        {/* BAŞLIK */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600/20 p-2 rounded-xl">
              <CalendarDays className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h2 className="text-white font-black text-sm tracking-tight leading-none">SERVİS PLANI</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                Bugün {bugunListe.length} randevu · {acikBugun} açık · Senin {benimBugun}
              </p>
            </div>
          </div>
          <button onClick={verileriGetir} className="text-slate-400 hover:text-white bg-white/10 p-2 rounded-full transition" title="Yenile">
            {yukleniyor ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
          </button>
        </div>

        {/* İSİM EŞLEŞMEDİYSE SEÇTİR */}
        {!yukleniyor && !eslesmeVar && tumIsimler.length > 0 && (
          <div className="bg-amber-50 border-b border-amber-200 px-5 py-3">
            <p className="text-[11px] font-bold text-amber-800 mb-2">
              Adın planda yazılı değil. Kendini seç, işlerin vurgulanır:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {tumIsimler.map((isim) => (
                <button
                  key={isim}
                  onClick={() => isimSec(isim)}
                  className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold bg-white border border-amber-300 text-amber-800 hover:bg-amber-100 transition"
                >
                  {isim}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* GÜN SEKMELERİ */}
        <div className="flex gap-1 p-2 bg-slate-50 border-b border-slate-100">
          {[
            { k: 'bugun' as const, ad: 'BUGÜN', sayi: acikBugun, aktif: 'text-blue-600', pasif: 'text-slate-500' },
            { k: 'yarin' as const, ad: 'YARIN', sayi: acikYarin, aktif: 'text-blue-600', pasif: 'text-slate-500' },
            ...(gecikmisListe.length > 0
              ? [{ k: 'gecikmis' as const, ad: 'GECİKMİŞ', sayi: gecikmisListe.length, aktif: 'text-rose-600', pasif: 'text-rose-500' }]
              : []),
          ].map((t) => {
            const sec = acikGun === t.k;
            return (
              <button
                key={t.k}
                onClick={() => setAcikGun(t.k)}
                className={`flex-1 py-2.5 rounded-xl text-[11px] font-black transition flex items-center justify-center gap-1.5 ${sec ? `bg-white ${t.aktif} shadow-sm` : t.pasif}`}
              >
                {t.ad}
                <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                  t.k === 'gecikmis'
                    ? 'bg-rose-100 text-rose-700'
                    : sec ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-500'
                }`}>
                  {t.sayi}
                </span>
              </button>
            );
          })}
        </div>

        {/* TAMAMLANANLAR LİSTEDE YOK — sayı farkı kafa karıştırmasın */}
        {gunBiten > 0 && (
          <div className="px-4 py-2 bg-emerald-50/60 border-b border-emerald-100">
            <p className="text-[10px] font-bold text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 size={11} className="shrink-0" />
              {gunBiten} iş tamamlandı — listeden kaldırıldı (planlayıcıda görünür)
            </p>
          </div>
        )}

        <div className="p-3 bg-slate-50">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 ml-1">
            {acikGun === 'gecikmis'
              ? `GECİKMİŞ İŞLER · SON 30 GÜN (${gecikmisListe.length})`
              : tarihYaz(acikGun === 'bugun' ? bugun : yarin)}
          </p>

          {yukleniyor ? (
            <div className="py-10 text-center">
              <Loader2 className="w-7 h-7 animate-spin text-blue-500 mx-auto mb-2" />
              <p className="text-xs text-slate-400 font-bold">Plan yükleniyor...</p>
            </div>
          ) : gosterilecek.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-dashed border-slate-300">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-600">
                {gunBiten > 0 ? 'Açık iş kalmadı 🎉' : 'Planlanmış iş yok'}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {gunBiten > 0
                  ? `${gunBiten} iş tamamlandı, hepsi listeden kaldırıldı.`
                  : (acikGun === 'bugun' ? 'Bugün için randevu bulunmuyor.' : 'Yarın için randevu bulunmuyor.')}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {gosterilecek.map((r) => {
                const benim = benimMi(r);
                const tip = IS_TIPI[r.is_tipi] || IS_TIPI.ariza;
                const TipIkon = tip.ikon;
                const bilet = r.ticket_id ? biletler[r.ticket_id] : null;
                // ⏸️ DEVAM EDİYOR ise iş BİTMİŞ sayılmaz — tekrar form açılabilsin
                const devamEdiyor = (bilet?.pipeline_status === 'devam_ediyor') || (bilet?.status === 'devam_ediyor');
                const bitti = bitenMi(r);   // randevu "yapıldı" VEYA iş emri "tamamlandı"
                const personeller = String(r.atanan_personel || '').split(' - ').map((x) => x.trim()).filter(Boolean);
                // ⏰ Gecikme: randevu tarihi geçmişse kaç gün
                const tarihIso = String(r.randevu_tarihi || '').slice(0, 10);
                const gecikmisGun = Math.max(0, Math.round((new Date(bugun).getTime() - new Date(tarihIso).getTime()) / 86400000));
                const tarihKisa = tarihIso ? `${tarihIso.slice(8, 10)}.${tarihIso.slice(5, 7)}` : '';

                return (
                  <motion.div
                    key={r.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`bg-white rounded-2xl p-4 border-2 shadow-sm transition ${
                      bitti ? 'border-emerald-200 opacity-80'
                        : gecikmisGun > 0 ? 'border-rose-300'
                          : benim ? 'border-blue-500 ring-2 ring-blue-100'
                            : 'border-slate-200'
                    }`}
                  >
                    {/* ÜST SATIR */}
                    <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="bg-slate-900 text-white text-[9px] font-black px-2 py-1 rounded-lg">
                          {r.slot}. RANDEVU
                        </span>
                        <span className={`text-[9px] font-black px-2 py-1 rounded-lg border flex items-center gap-1 ${tip.sinif}`}>
                          <TipIkon size={10} /> {tip.ad}
                        </span>
                        {gecikmisGun > 0 && (
                          <span className="bg-rose-600 text-white text-[9px] font-black px-2 py-1 rounded-lg flex items-center gap-1">
                            <CalendarClock size={10} /> {tarihKisa} · {gecikmisGun} GÜN GECİKTİ
                          </span>
                        )}
                        {benim && (
                          <span className="bg-blue-600 text-white text-[9px] font-black px-2 py-1 rounded-lg animate-pulse">
                            SEN
                          </span>
                        )}
                      </div>
                      {bitti && (
                        <span className="text-[9px] font-black px-2 py-1 rounded-lg border bg-emerald-100 text-emerald-700 border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 size={10} /> YAPILDI
                        </span>
                      )}
                    </div>

                    {/* MÜŞTERİ */}
                    <h3 className="text-base font-black text-slate-800 leading-tight mb-2">{r.musteri_adi}</h3>

                    <div className="space-y-1 mb-3">
                      {r.telefon && (
                        <a href={`tel:${r.telefon}`} className="text-xs text-blue-600 font-bold flex items-center gap-2 hover:underline">
                          <Phone size={12} /> {r.telefon}
                        </a>
                      )}
                      {r.adres && (
                        <a
                          href={
                            r.lat && r.lng
                              ? `https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lng}`
                              : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(r.adres)}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block bg-sky-50 border border-sky-200 rounded-2xl px-3 py-2.5 active:bg-sky-100 transition"
                        >
                          <span className="text-xs text-slate-700 font-bold flex items-start gap-2">
                            <MapPin size={13} className="text-sky-600 mt-0.5 shrink-0" />
                            <span className="leading-snug">{r.adres}</span>
                          </span>
                          <span className="text-[10px] font-black text-sky-700 flex items-center gap-1 mt-1.5 ml-5">
                            <Navigation size={11} /> YOL TARİFİ AL
                          </span>
                        </a>
                      )}
                      {r.vinc_bilgisi && (
                        <p className="text-xs text-slate-500 font-medium flex items-center gap-2">
                          <Wrench size={12} className="text-slate-400" /> {r.vinc_bilgisi}
                        </p>
                      )}

                        {/* 🔴 ARIZA / İŞ AÇIKLAMASI */}
                        {(() => {
                          const ariza = bilet?.description || bilet?.arizanin_cinsi || r?.aciklama || "";
                          if (!String(ariza).trim()) return null;
                          return (
                            <div className="bg-rose-50 border-2 border-rose-200 rounded-xl p-3">
                              <p className="text-[10px] font-black text-rose-600 uppercase tracking-wide mb-1 flex items-center gap-1">
                                <Wrench size={11} /> ARIZA / YAPILACAK İŞ
                              </p>
                              <p className="text-xs font-bold text-rose-900 leading-snug whitespace-pre-line">
                                {String(ariza)}
                              </p>
                            </div>
                          );
                        })()}
                      {personeller.length > 0 && (
                        <p className="text-xs font-medium flex items-center gap-2 flex-wrap">
                          <Users size={12} className="text-slate-400" />
                          {personeller.map((p, i) => (
                            <span key={p} className={isimEslesiyor(p, benimAdim) ? 'text-blue-700 font-black' : 'text-slate-500'}>
                              {p}{i < personeller.length - 1 ? ',' : ''}
                            </span>
                          ))}
                        </p>
                      )}
                    </div>

                    {/* SES KAYDI VARSA DİNLE */}
                    {bilet?.audio_url && !bitti && (
                      <div className="bg-blue-50 border border-blue-100 p-2.5 rounded-xl mb-3">
                        <span className="text-[9px] font-bold text-blue-700 uppercase flex items-center gap-1.5 mb-1.5">
                          <Mic size={12} className="animate-pulse" /> Müşterinin ses kaydı
                        </span>
                        <audio src={bilet.audio_url} controls className="w-full h-8" />
                      </div>
                    )}

                    {/* AKSİYON */}
                    {bitti ? (
                      <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-2.5 text-center">
                        <p className="text-[11px] font-bold text-emerald-700">Bu iş tamamlandı 👍</p>
                      </div>
                    ) : bilet ? (
                      <>
                      <button
                        onClick={() => onRaporAc(bilet)}
                        className={`w-full py-3 rounded-xl text-xs font-black transition flex items-center justify-center gap-2 shadow-sm ${
                          benim ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        <FileText size={14} /> SERVİS RAPORU DOLDUR <ChevronRight size={14} />
                      </button>

                      {/* PERİYODİK BAKIM FORMLARI — yeni sistem (şablon + madde + PDF) */}
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        <button
                          onClick={() => yeniBakimFormu(r, 'vinc_periyodik')}
                          className="py-2.5 rounded-xl text-[10px] font-black bg-teal-600 hover:bg-teal-700 text-white transition flex items-center justify-center gap-1.5 shadow-sm">
                          🏗️ VİNÇ BAKIM
                        </button>
                        <button
                          onClick={() => yeniBakimFormu(r, 'yuk_platformu_periyodik')}
                          className="py-2.5 rounded-xl text-[10px] font-black bg-cyan-700 hover:bg-cyan-800 text-white transition flex items-center justify-center gap-1.5 shadow-sm">
                          🏢 YÜK PLATFORMU
                        </button>
                      </div>

                      {/* ESKİ AKIŞ — erişilebilir kalsın (bakim_formlari tablosu) */}
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                        <span className="text-[8px] font-black text-slate-400 tracking-wider">KLASİK FORM:</span>
                        <button
                          onClick={() => klasikBakimFormu(r, 'vinc')}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[9px] font-black text-slate-500 hover:border-teal-300 transition">
                          VİNÇ
                        </button>
                        <button
                          onClick={() => klasikBakimFormu(r, 'asansor')}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[9px] font-black text-slate-500 hover:border-teal-300 transition">
                          ASANSÖR
                        </button>
                      </div>
                      </>
                    ) : (
                      <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 text-center">
                        <p className="text-[10px] text-slate-400 font-bold">Bu randevuya bağlı iş emri yok</p>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* PERİYODİK BAKIM FORMU */}
      {bakimTip && bakimKayit && (
        <BakimFormu
          key={bakimSayaci}
          tip={bakimTip}
          musteri={bakimKayit.musteri}
          yetkili={bakimKayit.yetkili}
          telefon={bakimKayit.telefon}
          adres={bakimKayit.adres}
          personel={aktifPersonel?.full_name}
          ticketId={bakimKayit.ticketId}
          onKapat={() => { setBakimTip(null); setBakimKayit(null); }}
          onKaydedildi={() => { setBakimTip(null); setBakimKayit(null); }}
          onFormEkle={(yeniTip) => { setBakimTip(yeniTip); setBakimSayaci((s) => s + 1); }}
        />
      )}
    </div>
  );
}
