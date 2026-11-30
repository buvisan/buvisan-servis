-- ============================================================================
--  🏷️ PERİYODİK BAKIM FORMLARI — KÜNYE ALAN ADLARI (Güncelleme #215)
-- ----------------------------------------------------------------------------
--  NE DEĞİŞTİ?
--    VİNÇ (vinc_periyodik)
--      • "MOTOR" alanı KALDIRILDI (redüktör kalır)
--      • "KALDIRMA GRUBU"        → "KALDIRMA MOTOR KW"
--      • "KEDİ YÜRÜTME GRUBU"   → "KEDİ YÜRÜTME MOTOR KW"
--      • "KÖPRÜ YÜRÜTME GRUBU"  → "KÖPRÜ YÜRÜTME MOTOR KW"
--    YÜK PLATFORMU (yuk_platformu_periyodik)
--      • "KALDIRMA GRUBU"  → "KALDIRMA MOTOR KW"
--      • "REDÜKTÖR GRUBU"  → "REDÜKTÖR KW"
--      • "KW" alanı KALDIRILDI (KALDIRMA MOTOR KW ile birleşti)
--
--  BU DOSYA NE YAPAR?
--    1) İki şablonun `alanlar` jsonb'sini YENİ tanımla replace eder
--       (yeni doldurmalar doğru etiketlerle gelir).
--    2) MEVCUT DOLDURULMUŞ FORMLARDA veri kaybını önler: `bakim_form.kunye`
--       içindeki eski anahtarları yeni adlara TAŞIR; kaldırılan alanların
--       anahtarlarını düşer. Değerler korunur (kunye->'eski' taşınır).
--    3) Doğrulama + migration kaydı (205/213 deseni).
--
--  İDEMPOTENT: her update `where kunye ? 'eski'` ile korunur → ikinci
--  çalıştırmada eski anahtar kalmadığı için hiçbir satır değişmez.
--  Yeni anahtar zaten doluysa eski değer onu EZMEZ (coalesce: yeni kazanır).
--
--  ⚠️ Maddelere / imzalara / layout'a DOKUNULMAZ. Tutar/KDV yok.
--  ⚠️ cranes / QR / teklif dosyalarına DOKUNULMAZ.
--  ⚠️ 212 çalıştırılmış olmalı; 215 tek başına tablo oluşturmaz.
--
--  KULLANIM: Supabase → SQL Editor → New query → tamamını yapıştır → RUN
--            (214'ten SONRA çalıştırılır; tekrar çalıştırmak güvenlidir)
-- ============================================================================


-- ============================================================================
-- 1) ŞABLON ALANLARI — VİNÇ (12 alan · 4 künye satırı)
-- ============================================================================
update public.bakim_form_sablon
set alanlar = '[
  {"etiket":"KAPASİTE","tip":"text","satir":1},
  {"etiket":"KALDIRMA MOTOR KW","tip":"text","satir":1},
  {"etiket":"KEDİ YÜRÜTME MOTOR KW","tip":"text","satir":1},
  {"etiket":"KÖPRÜ YÜRÜTME MOTOR KW","tip":"text","satir":1},
  {"etiket":"HALAT/ZİNCİR ÇAPI","tip":"text","satir":2},
  {"etiket":"HALAT BOYU","tip":"text","satir":3},
  {"etiket":"REDÜKTÖR","tip":"text","satir":3},
  {"etiket":"KALDIRMA YÜKSEKLİĞİ","tip":"text","satir":4},
  {"etiket":"ONAY","tip":"onay_ret","satir":4},
  {"etiket":"RET","tip":"onay_ret","satir":4},
  {"etiket":"KÖPRÜ AYAK AÇIKLIĞI","tip":"text","satir":4},
  {"etiket":"KANCA TİPİ","tip":"text","satir":4}
]'::jsonb
where kod = 'vinc_periyodik';


-- ============================================================================
-- 2) ŞABLON ALANLARI — YÜK PLATFORMU (14 alan · 4 künye satırı)
-- ============================================================================
update public.bakim_form_sablon
set alanlar = '[
  {"etiket":"KAPASİTE","tip":"text","satir":1},
  {"etiket":"KALDIRMA MOTOR KW","tip":"text","satir":1},
  {"etiket":"REDÜKTÖR KW","tip":"text","satir":1},
  {"etiket":"BULUNDUĞU YER","tip":"text","satir":1},
  {"etiket":"HALAT ÇAPI","tip":"text","satir":2},
  {"etiket":"DONAM SAYISI","tip":"text","satir":2},
  {"etiket":"HALAT BOYU","tip":"text","satir":3},
  {"etiket":"MARKA","tip":"text","satir":3},
  {"etiket":"ASANSÖR TİPİ","tip":"text","satir":3},
  {"etiket":"KALDIRMA YÜKSEKLİĞİ","tip":"text","satir":4},
  {"etiket":"ONAY","tip":"onay_ret","satir":4},
  {"etiket":"RET","tip":"onay_ret","satir":4},
  {"etiket":"KAT SAYISI","tip":"text","satir":4},
  {"etiket":"KANCA TİPİ","tip":"text","satir":4}
]'::jsonb
where kod = 'yuk_platformu_periyodik';


-- ============================================================================
-- 3) MEVCUT DOLDURULMUŞ FORMLAR — ESKİ ANAHTARLARI YENİ ADLARA TAŞI
--    Desen: (kunye - 'eski') || jsonb_build_object('yeni', kunye->'eski')
--    • where kunye ? 'eski'  → idempotent (ikinci çalıştırmada no-op)
--    • coalesce(yeni, eski)  → yeni anahtar doluysa eski onu EZMEZ
-- ============================================================================

-- 3.1) KALDIRMA GRUBU → KALDIRMA MOTOR KW (her iki şablon)
update public.bakim_form
set kunye = (kunye - 'KALDIRMA GRUBU')
         || jsonb_build_object(
              'KALDIRMA MOTOR KW',
              coalesce(kunye->'KALDIRMA MOTOR KW', kunye->'KALDIRMA GRUBU')
            )
where kunye ? 'KALDIRMA GRUBU';

-- 3.2) KEDİ YÜRÜTME GRUBU → KEDİ YÜRÜTME MOTOR KW (vinç)
update public.bakim_form
set kunye = (kunye - 'KEDİ YÜRÜTME GRUBU')
         || jsonb_build_object(
              'KEDİ YÜRÜTME MOTOR KW',
              coalesce(kunye->'KEDİ YÜRÜTME MOTOR KW', kunye->'KEDİ YÜRÜTME GRUBU')
            )
where kunye ? 'KEDİ YÜRÜTME GRUBU';

-- 3.3) KÖPRÜ YÜRÜTME GRUBU → KÖPRÜ YÜRÜTME MOTOR KW (vinç)
update public.bakim_form
set kunye = (kunye - 'KÖPRÜ YÜRÜTME GRUBU')
         || jsonb_build_object(
              'KÖPRÜ YÜRÜTME MOTOR KW',
              coalesce(kunye->'KÖPRÜ YÜRÜTME MOTOR KW', kunye->'KÖPRÜ YÜRÜTME GRUBU')
            )
where kunye ? 'KÖPRÜ YÜRÜTME GRUBU';

-- 3.4) MOTOR alanı kaldırıldı (vinç) — redüktör kalır
update public.bakim_form
set kunye = kunye - 'MOTOR'
where kunye ? 'MOTOR';

-- 3.5) REDÜKTÖR GRUBU → REDÜKTÖR KW (yük platformu)
update public.bakim_form
set kunye = (kunye - 'REDÜKTÖR GRUBU')
         || jsonb_build_object(
              'REDÜKTÖR KW',
              coalesce(kunye->'REDÜKTÖR KW', kunye->'REDÜKTÖR GRUBU')
            )
where kunye ? 'REDÜKTÖR GRUBU';

-- 3.6) KW alanı kaldırıldı (yük platformu): değer boşa gitmesin →
--      KALDIRMA MOTOR KW henüz boşsa KW değeri oraya taşınır, sonra KW düşer.
update public.bakim_form
set kunye = (kunye - 'KW')
         || jsonb_build_object(
              'KALDIRMA MOTOR KW',
              coalesce(kunye->'KALDIRMA MOTOR KW', kunye->'KW')
            )
where kunye ? 'KW';


-- ============================================================================
-- 4) DOĞRULAMA — şablon alanları + eski anahtar kalmadı mı?
-- ============================================================================
do $$
declare
  v_sablon   integer := 0;
  v_eski     integer := 0;
  v_yasak    integer := 0;
  v_vinc     text;
  v_yuk      text;
begin
  begin
    select count(*) into v_sablon
    from public.bakim_form_sablon
    where kod in ('vinc_periyodik', 'yuk_platformu_periyodik');

    select count(*) into v_eski
    from public.bakim_form
    where kunye ?| array[
      'KALDIRMA GRUBU', 'KEDİ YÜRÜTME GRUBU', 'KÖPRÜ YÜRÜTME GRUBU',
      'REDÜKTÖR GRUBU', 'MOTOR', 'KW'
    ];

    -- Kaldırılan etiketler şablonlarda KESİNLİKLE olmamalı
    select count(*) into v_yasak
    from public.bakim_form_sablon s
    cross join lateral jsonb_array_elements(s.alanlar) a
    where s.kod in ('vinc_periyodik', 'yuk_platformu_periyodik')
      and a->>'etiket' in ('MOTOR', 'KW');

    select string_agg(a->>'etiket', ' · ' order by o)
    into v_vinc
    from public.bakim_form_sablon s
    cross join lateral jsonb_array_elements(s.alanlar) with ordinality as t(a, o)
    where s.kod = 'vinc_periyodik';

    select string_agg(a->>'etiket', ' · ' order by o)
    into v_yuk
    from public.bakim_form_sablon s
    cross join lateral jsonb_array_elements(s.alanlar) with ordinality as t(a, o)
    where s.kod = 'yuk_platformu_periyodik';
  exception when others then
    v_sablon := -1;
  end;

  raise notice '✅ 215: şablon=%, eski anahtar kalan form=%, yasak etiket=%',
    v_sablon, v_eski, v_yasak;
  raise notice 'ℹ️ VİNÇ (% alan): %', coalesce(array_length(string_to_array(v_vinc, ' · '), 1), 0), v_vinc;
  raise notice 'ℹ️ YÜK (% alan): %', coalesce(array_length(string_to_array(v_yuk, ' · '), 1), 0), v_yuk;

  if v_sablon < 2 then
    raise notice '⚠️ İki şablon bulunamadı → önce 212-periyodik-bakim-formlari.sql çalıştırılmalı.';
  end if;
  if v_eski > 0 then
    raise notice '⚠️ % formda hâlâ eski künye anahtarı var (elle kontrol edin).', v_eski;
  end if;
  if v_yasak > 0 then
    raise notice '⚠️ Şablonda MOTOR/KW etiketi kaldı (beklenmeyen durum).';
  end if;
end $$;


-- ============================================================================
-- 5) MIGRATION KAYDI (205 kurulduysa — hata vermez, notice basar)
-- ============================================================================
do $$
begin
  perform public.migration_isaretle(
    '215-bakim-form-alan-adlari.sql',
    'periyodik bakım künye: MOTOR/KW kaldırıldı; kaldırma/kedi/köprü motor kw + redüktör kw'
  );
  raise notice '✅ 215 kaydedildi';
exception when others then
  raise notice 'migration kaydı atlandı (205 çalıştırılmamış olabilir): %', sqlerrm;
end $$;
