"use client";

// ----------------------------------------------------------------------------
// BUVİSAN — İMZA ALANI (canvas) ✍️
// ----------------------------------------------------------------------------
//  • Parmak / kalem / fare: pointer events + touch-action:none → imza atarken
//    sayfa kaymaz, çizgi parmağı takip eder.
//  • Siyah çizgi ~2.2 px (ekranda CSS px), yuvarlak uç; zemin BEYAZ boyanır
//    (şeffaf PNG PDF'te koyu zemin / html2canvas'ta siyah blok çıkarabilir).
//  • Kaydetmeden önce max 600×200 px'e küçültülür → base64 metni şişmez.
//  • Kayıtlı imza dataURL'i canvas'a geri yüklenir (form yeniden açılınca durur).
//  • TEMİZLE → zemini beyaza boyar ve üst ekrana "" bildirir.
//
//  KULLANAN: components/BakimFormuEkrani.tsx (kontrolü yapan + firma görevlisi)
// ----------------------------------------------------------------------------

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Eraser } from "lucide-react";

/** Kaydedilen imzanın üst sınırı (base64 PNG) */
export const IMZA_MAX_GENISLIK = 600;
export const IMZA_MAX_YUKSEKLIK = 200;

const KALINLIK = 2.2;

export type ImzaKanvasiProps = {
  /** Alan başlığı — "KONTROLÜ YAPAN İMZA" / "FİRMA GÖREVLİSİ İMZA" */
  etiket: string;
  /** Kayıtlı imza (dataURL) — varsa canvas'a geri yüklenir */
  deger?: string | null;
  /** Her değişimde dataURL ("" = imza yok) */
  onDegisim: (dataUrl: string) => void;
  devreDisi?: boolean;
};

/** Kaynak canvas → max 600×200 px, beyaz zeminli PNG dataURL */
function kucult(kaynak: HTMLCanvasElement): string {
  const oran = Math.min(
    1,
    IMZA_MAX_GENISLIK / Math.max(1, kaynak.width),
    IMZA_MAX_YUKSEKLIK / Math.max(1, kaynak.height)
  );
  if (oran >= 1) return kaynak.toDataURL("image/png");

  const hedef = document.createElement("canvas");
  hedef.width = Math.max(1, Math.round(kaynak.width * oran));
  hedef.height = Math.max(1, Math.round(kaynak.height * oran));
  const ctx = hedef.getContext("2d");
  if (!ctx) return kaynak.toDataURL("image/png");

  // beyaz zemin korunur (şeffaflık yok)
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, hedef.width, hedef.height);
  ctx.drawImage(kaynak, 0, 0, hedef.width, hedef.height);
  return hedef.toDataURL("image/png");
}

/** Canvas'ı beyaza boya + kalem ayarlarını tazele (width ataması context'i sıfırlar) */
function zeminTemizle(k: HTMLCanvasElement) {
  const ctx = k.getContext("2d");
  if (!ctx) return;
  const r = k.getBoundingClientRect();
  const oran = r.width > 0 ? k.width / r.width : 1; // DPR: ekranda 2.2 CSS px
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, k.width, k.height);
  ctx.lineWidth = KALINLIK * oran;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#000000";
}

export default function ImzaKanvasi({
  etiket,
  deger = "",
  onDegisim,
  devreDisi = false,
}: ImzaKanvasiProps) {
  const kanvas = useRef<HTMLCanvasElement | null>(null);
  const ciziyor = useRef(false);
  const sonNokta = useRef<{ x: number; y: number } | null>(null);
  /** Canvas'a en son basılan dataURL — aynı değeri tekrar çizmemek için */
  const sonDeger = useRef("");
  const [bos, setBos] = useState(!deger);

  // ── Bitmap boyutu (DPI) + ilk beyaz zemin ──────────────────────────────
  useEffect(() => {
    const k = kanvas.current;
    if (!k) return;
    const r = k.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    k.width = Math.max(1, Math.round(r.width * dpr));
    k.height = Math.max(1, Math.round(r.height * dpr));
    zeminTemizle(k);
  }, []);

  // ── Kayıtlı imzayı geri yükle (dataURL → Image → drawImage) ────────────
  useEffect(() => {
    const k = kanvas.current;
    if (!k || k.width === 0) return;
    if (deger === sonDeger.current) return;

    zeminTemizle(k);
    if (!deger) {
      // Üst ekran imzayı sildi: canvas beyaz kaldı, yer tutucu zaten açık.
      sonDeger.current = "";
      return;
    }

    let iptal = false;
    const img = new Image();
    img.onload = () => {
      if (iptal) return;
      const ctx = k.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, k.width, k.height);
      // oranı koru, ortala (ekran genişliği değişse de imza bozulmaz)
      const olcek = Math.min(k.width / img.width, k.height / img.height);
      const g = img.width * olcek;
      const y = img.height * olcek;
      ctx.drawImage(img, (k.width - g) / 2, (k.height - y) / 2, g, y);
      sonDeger.current = deger;
      setBos(false);
    };
    img.onerror = () => {
      if (iptal) return;
      sonDeger.current = "";
      setBos(true);
    };
    img.src = deger;

    return () => {
      iptal = true;
    };
  }, [deger]);

  /** Ekran koordinatı → canvas (bitmap) koordinatı */
  const nokta = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const k = kanvas.current;
    if (!k) return { x: 0, y: 0 };
    const r = k.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (k.width / Math.max(1, r.width)),
      y: (e.clientY - r.top) * (k.height / Math.max(1, r.height)),
    };
  };

  const basla = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (devreDisi) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const k = kanvas.current;
    if (!k) return;
    e.preventDefault();
    try {
      k.setPointerCapture(e.pointerId);
    } catch {
      /* desteklenmiyorsa yoksay */
    }
    ciziyor.current = true;
    sonNokta.current = nokta(e);

    const ctx = k.getContext("2d");
    if (!ctx) return;
    const p = sonNokta.current;
    ctx.fillStyle = "#000000";
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1, ctx.lineWidth / 2), 0, Math.PI * 2); // tek dokunuş = nokta
    ctx.fill();
    setBos(false);
  };

  const hareket = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!ciziyor.current || devreDisi) return;
    const k = kanvas.current;
    if (!k) return;
    e.preventDefault();
    const ctx = k.getContext("2d");
    if (!ctx) return;
    const p = nokta(e);
    const o = sonNokta.current || p;
    ctx.strokeStyle = "#000000";
    ctx.beginPath();
    ctx.moveTo(o.x, o.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    sonNokta.current = p;
  };

  /** Parmak/fare kalkınca: canvas → küçültülmüş dataURL → üst ekran */
  const bitir = () => {
    if (!ciziyor.current) return;
    ciziyor.current = false;
    sonNokta.current = null;
    const k = kanvas.current;
    if (!k) return;
    try {
      const url = kucult(k);
      sonDeger.current = url;
      setBos(false);
      onDegisim(url);
    } catch {
      /* toDataURL hata verirse yoksay */
    }
  };

  const temizle = () => {
    if (devreDisi) return;
    const k = kanvas.current;
    if (!k) return;
    zeminTemizle(k);
    sonDeger.current = "";
    setBos(true);
    onDegisim("");
  };

  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-[9px] font-black text-slate-400 ml-1">{etiket}</span>
        <button
          type="button"
          onClick={temizle}
          disabled={devreDisi || bos}
          className="text-[9px] font-black text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg px-2 py-1 flex items-center gap-1 disabled:opacity-40 transition active:scale-95"
        >
          <Eraser size={11} /> TEMİZLE
        </button>
      </div>

      <div className="relative w-full">
        <canvas
          ref={kanvas}
          aria-label={`${etiket} alanı (parmak veya fare ile imzalayın)`}
          onPointerDown={basla}
          onPointerMove={hareket}
          onPointerUp={bitir}
          onPointerCancel={bitir}
          onLostPointerCapture={bitir}
          className="block w-full h-[140px] rounded-xl border border-slate-300 bg-white touch-none select-none"
          style={{ touchAction: "none" }}
        />
        {bos && (
          <span className="pointer-events-none absolute inset-0 grid place-items-center text-[11px] font-bold text-slate-300">
            Buraya imzalayın
          </span>
        )}
      </div>
    </div>
  );
}
