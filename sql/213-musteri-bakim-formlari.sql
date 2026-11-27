-- ============================================================================
--  📋 MÜŞTERİ PORTALI — "BAKIM FORMLARIM" (Güncelleme #213)
-- ----------------------------------------------------------------------------
--  AMAÇ: Müşteri kendi periyodik bakım formlarını portaldan görsün ve
--        A4 PDF olarak indirebilsin. (Personel + admin tarafı FAZ 2'de bağlandı.)
--
--  KAYNAK TABLOLAR (212 — periyodik-bakim-formlari.sql):
--    • public.bakim_form              → doldurulmuş form (künye jsonb + imzalar)
--    • public.bakim_form_madde        → formun 32 kontrol maddesi
--    • public.bakim_form_sablon       → şablon adı + künye alan tanımı (alanlar)
--
--  NE DÖNER?
--    1) musteri_bakim_formlari(p_token)     → jsonb dizi
--         { id, tarih, tarih_iso, makine, seri, tur, durum }
--    2) musteri_bakim_form_detay(p_token, p_id) → jsonb nesne
--         { ok, form alanları..., kontrol_eden_imza, firma_gorevlisi_imza,
--           sablon_kod, sablon_ad, alanlar, maddeler[] }
--
--  GÜVENLİK — sql/203-musteri-sozlesme-servis-detay.sql deseni BİREBİR:
--    • token → public.musteri_hesaplar
--        where token = p_token and token_son > now() and durum = 'onaylandi'
--    • form YALNIZCA o müşteriye aitse döner:
--        public.firma_eslestir(bakim_form.musteri, musteri_hesaplar.firma_adi) >= 75
--        VEYA public.temiz_telefon(musteri_telefon) eşleşmesi
--      ⚠️ Telefon '%%' kazası: müşteri telefonu boşsa LIKE her şeyi yakalar.
--         Bu yüzden telefon dalı nullif/btrim + en az 7 hane ile korunur.
--    • Aksi halde liste '[]' · detay { ok: false, mesaj } döner. Sızıntı yok.
--    • security definer + search_path = public · anon'a execute (portal token'lı).
--
--  ⚠️ TUTAR / PRİM / KDV YOK — dönen jsonb'de para alanı yoktur.
--  ⚠️ Müşteri YALNIZCA 'tamamlandi' formları görür (taslak = henüz teslim
--     edilmedi; personel/admin tarafında görünür).
--  ⚠️ 203 ve 212 çalıştırılmış olmalı. 213 tekrar çalıştırılabilir (idempotent).
--
--  KULLANIM: Supabase → SQL Editor → tamamını yapıştır → RUN
-- ============================================================================


-- ============================================================================
-- 1) MÜŞTERİNİN BAKIM FORMLARI — LİSTE
-- ============================================================================
create or replace function public.musteri_bakim_formlari(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_h record;
  v_sonuc jsonb := '[]'::jsonb;
begin
  select * into v_h from public.musteri_hesaplar
  where token = p_token and token_son > now() and durum = 'onaylandi' limit 1;

  if v_h.id is null then return '[]'::jsonb; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',        f.id,
    'tarih',     to_char(f.kontrol_tarihi, 'DD.MM.YYYY'),
    'tarih_iso', to_char(f.kontrol_tarihi, 'YYYY-MM-DD'),
    'makine',    coalesce(f.makine, ''),
    'seri',      coalesce(f.seri, ''),
    'tur',       coalesce(nullif(btrim(s.ad), ''), 'PERİYODİK BAKIM FORMU'),
    'durum',     f.durum
  ) order by f.kontrol_tarihi desc nulls last, f.created_at desc), '[]'::jsonb)
  into v_sonuc
  from public.bakim_form f
  left join public.bakim_form_sablon s on s.id = f.sablon_id
  where f.durum = 'tamamlandi'
    and (
      -- 1) FİRMA EŞLEŞMESİ (tam ünvan / hitap adı toleransı — 203 ile aynı)
      public.firma_eslestir(coalesce(f.musteri, ''), coalesce(v_h.firma_adi, '')) >= 75
      -- 2) TELEFON EŞLEŞMESİ (boş telefon '%%' olup her formu açmasın)
      or (
        nullif(btrim(coalesce(v_h.telefon, '')), '') is not null
        and length(public.temiz_telefon(coalesce(f.musteri_telefon, ''))) >= 7
        and public.temiz_telefon(coalesce(f.musteri_telefon, ''))
            like '%' || public.temiz_telefon(v_h.telefon) || '%'
      )
    );

  return v_sonuc;
exception when others then
  return '[]'::jsonb;
end $$;

comment on function public.musteri_bakim_formlari(text) is
  'Müşteri portalı: token''lı müşterinin TAMAMLANMIŞ periyodik bakım formları (tutar yok)';

revoke all on function public.musteri_bakim_formlari(text) from public;
grant execute on function public.musteri_bakim_formlari(text) to anon, authenticated;


-- ============================================================================
-- 2) TEK BAKIM FORMU DETAYI (form + maddeler jsonb)
-- ============================================================================
create or replace function public.musteri_bakim_form_detay(p_token text, p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_h record;
  v_f record;
  v_s record;
  v_maddeler jsonb := '[]'::jsonb;
  v_sahip boolean := false;
begin
  select * into v_h from public.musteri_hesaplar
  where token = p_token and token_son > now() and durum = 'onaylandi' limit 1;

  if v_h.id is null then
    return jsonb_build_object('ok', false, 'mesaj', 'Oturum geçersiz.');
  end if;

  select * into v_f from public.bakim_form
  where id = p_id and durum = 'tamamlandi';

  if not found then
    return jsonb_build_object('ok', false, 'mesaj', 'Form bulunamadı.');
  end if;

  -- 🔒 SAHİPLİK KONTROLÜ — form başka müşterinin ise ASLA dönmez
  v_sahip := public.firma_eslestir(coalesce(v_f.musteri, ''), coalesce(v_h.firma_adi, '')) >= 75
          or (
               nullif(btrim(coalesce(v_h.telefon, '')), '') is not null
               and length(public.temiz_telefon(coalesce(v_f.musteri_telefon, ''))) >= 7
               and public.temiz_telefon(coalesce(v_f.musteri_telefon, ''))
                   like '%' || public.temiz_telefon(v_h.telefon) || '%'
             );

  if not v_sahip then
    return jsonb_build_object('ok', false, 'mesaj', 'Bu form size ait değil.');
  end if;

  select * into v_s from public.bakim_form_sablon where id = v_f.sablon_id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'grup',  coalesce(m.grup, ''),
    'sira',  m.sira,
    'madde', m.madde,
    'sonuc', m.sonuc,
    'notu',  coalesce(m.notu, '')
  ) order by m.sira), '[]'::jsonb)
  into v_maddeler
  from public.bakim_form_madde m
  where m.form_id = v_f.id;

  return jsonb_build_object(
    'ok',                 true,
    'id',                 v_f.id,
    'tarih',              to_char(v_f.kontrol_tarihi, 'DD.MM.YYYY'),
    'tarih_iso',          to_char(v_f.kontrol_tarihi, 'YYYY-MM-DD'),
    'kontrol_tarihi',     to_char(v_f.kontrol_tarihi, 'YYYY-MM-DD'),
    'kontrol_saati',      coalesce(v_f.kontrol_saati, ''),
    'seri',               coalesce(v_f.seri, ''),
    'makine',             coalesce(v_f.makine, ''),
    'musteri',            coalesce(v_f.musteri, ''),
    'musteri_telefon',    coalesce(v_f.musteri_telefon, ''),
    'kunye',              coalesce(v_f.kunye, '{}'::jsonb),
    'notlar',             coalesce(v_f.notlar, ''),
    'kontrol_eden_ad',    coalesce(v_f.kontrol_eden_ad, ''),
    'kontrol_eden_imza',  coalesce(v_f.kontrol_eden_imza, ''),
    'firma_gorevlisi_ad', coalesce(v_f.firma_gorevlisi_ad, ''),
    'firma_gorevlisi_imza', coalesce(v_f.firma_gorevlisi_imza, ''),
    'durum',              v_f.durum,
    'sablon_kod',         coalesce(v_s.kod, ''),
    'sablon_ad',          coalesce(nullif(btrim(v_s.ad), ''), 'PERİYODİK BAKIM FORMU'),
    'alanlar',            coalesce(v_s.alanlar, '[]'::jsonb),
    'maddeler',           v_maddeler,
    -- 📊 özet (müşteri de görebilir: kaç onay / kaç ret — TUTAR DEĞİL)
    'onay',               (select count(*) from public.bakim_form_madde m2
                            where m2.form_id = v_f.id and m2.sonuc = 'onay'),
    'ret',                (select count(*) from public.bakim_form_madde m3
                            where m3.form_id = v_f.id and m3.sonuc = 'ret')
  );
exception when others then
  return jsonb_build_object('ok', false, 'mesaj', sqlerrm);
end $$;

comment on function public.musteri_bakim_form_detay(text, uuid) is
  'Müşteri portalı: tek bakım formu detayı (form + maddeler) — sadece form sahibine';

revoke all on function public.musteri_bakim_form_detay(text, uuid) from public;
grant execute on function public.musteri_bakim_form_detay(text, uuid) to anon, authenticated;


-- ============================================================================
-- 3) DOĞRULAMA — fonksiyonlar kuruldu mu?
-- ============================================================================
do $$
declare
  v_fn   integer := 0;
  v_form integer := -1;
  v_kod  integer := 0;
begin
  select count(*) into v_fn
  from information_schema.routines
  where routine_schema = 'public'
    and routine_name in ('musteri_bakim_formlari', 'musteri_bakim_form_detay');

  begin
    select count(*) into v_form from public.bakim_form;
    select count(*) into v_kod  from public.bakim_form_sablon where aktif = true;
  exception when others then
    v_form := -1;
  end;

  raise notice '✅ 213: fonksiyon=%, bakım formu=%, aktif şablon=%', v_fn, v_form, v_kod;
  raise notice 'ℹ️ Beklenen: 2 fonksiyon · 212 çalıştıysa form >= 0 ve şablon = 2';
  if v_form = -1 then
    raise notice '⚠️ public.bakim_form yok → önce 212-periyodik-bakim-formlari.sql çalıştırılmalı.';
  end if;
end $$;


-- ============================================================================
-- 4) MIGRATION KAYDI (205 kurulduysa)
-- ============================================================================
do $$
begin
  perform public.migration_isaretle(
    '213-musteri-bakim-formlari.sql',
    'müşteri portalı: bakım formlarım listesi + form detayı (token doğrulamalı, tutar yok)'
  );
  raise notice '✅ 213 kaydedildi';
exception when others then
  raise notice 'migration kaydı atlandı (205 çalıştırılmamış olabilir): %', sqlerrm;
end $$;
