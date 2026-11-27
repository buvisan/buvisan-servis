// ----------------------------------------------------------------------------
// BUVİSAN — PERİYODİK BAKIM FORMU SAYFASI (/personel/bakim-formu) 📋
// ----------------------------------------------------------------------------
//  Personel saha ekranından ("VİNÇ BAKIM" / "YÜK PLATFORMU" butonu) buraya gelir.
//  Parametreler (?form=… / ?sablon=… / ?musteri=…) client tarafta okunduğu için
//  Suspense sınırı şart (Next.js useSearchParams kuralı).
//
//  Ekranın kendisi: components/BakimFormuEkrani.tsx
// ----------------------------------------------------------------------------

import { Suspense } from "react";
import BakimFormuEkrani from "@/components/BakimFormuEkrani";

export const metadata = {
  title: "Periyodik Bakım Formu · BUVİSAN",
};

export default function PeriyodikBakimFormuSayfasi() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[100dvh] bg-slate-900 grid place-items-center">
          <div className="w-10 h-10 rounded-full border-[3px] border-white/20 border-t-white animate-spin" />
        </div>
      }
    >
      <BakimFormuEkrani />
    </Suspense>
  );
}
