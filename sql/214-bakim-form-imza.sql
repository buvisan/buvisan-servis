-- ============================================================================
--  ✍️ PERİYODİK BAKIM FORMU — İMZA ALANLARI (Güncelleme #214)
-- ----------------------------------------------------------------------------
--  AMAÇ: Personel ekranında parmak/fare ile alınan imzalar
--        (bakim_form.kontrol_eden_imza / firma_gorevlisi_imza — text, base64
--         PNG dataURL) müşteri portalına da taşınsın; müşteri kendi formunun
--        PDF'inde imzaları görsün.
--
--  NEDEN YENİ DOSYA?
--    212 kolonları zaten oluşturuyor (ikisi de `text`) ama 213 müşteri detay
--    RPC'si jsonb'ye imzaları KOYMUYORDU. 213 canlıda çalıştığı için RPC
--    burada yeniden tanımlanır (create or replace — idempotent, tekrar
--    çalıştırmak güvenlidir).
--
--  NE YAPAR?
--    1) Güvenlik ağı: bakim_form'da imza kolonları yoksa ekler (if not exists)
--    2) public.musteri_bakim_form_detay(p_token, p_id) → jsonb'ye
--       'kontrol_eden_imza' + 'firma_gorevlisi_imza' alanlarını ekler.
--       Yetki/sahiplik kontrolü 213 ile BİREBİR aynıdır (token + firma/telefon
--       eşleşmesi); sadece dönen jsonb genişler.
--    3) migration_isaretle → '214-bakim-form-imza.sql'
--
--  ⚠️ TUTAR / PRİM / KDV YOK — bu formda para alanı yoktur.
--  ⚠️ 203 + 212 + 213 çalıştırılmış olmalı (213 fonksiyonu burada güncellenir).
--  ⚠️ İmza alanları boşsa '' döner → PDF kesikli boş satır basar.
--
--  KULLANIM: Supabase → SQL Editor → tamamını yapıştır → RUN
-- ============================================================================


-- ============================================================================
-- 1) KOLON GÜVENLİK AĞI (212 çalıştıysa zaten var — dokunmaz)
-- ============================================================================
do $$
begin
  alter table public.bakim_form add column if not exists kontrol_eden_imza text;
  alter table public.bakim_form add column if not exists firma_gorevlisi_imza text;
  raise notice '✅ 214: imza kolonları hazır (kontrol_eden_imza, firma_gorevlisi_imza)';
exception when others then
  raise notice '⚠️ 214: bakim_form tablosuna erişilemedi — önce 212 çalıştırılmalı: %', sqlerrm;
end $$;


-- ============================================================================
-- 2) MÜŞTERİ DETAY RPC — imza alanlarıyla yeniden tanımla
--    213-musteri-bakim-formlari.sql ile aynı yetki mantığı:
--    token + (firma eşleşmesi >= 75 veya telefon eşleşmesi) değilse dönmez.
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
    -- ✍️ imzalar: dataURL PNG (text) — boşsa '' → PDF kesikli satır basar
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
  'Müşteri portalı: tek bakım formu detayı (form + maddeler + imzalar) — sadece form sahibine';

revoke all on function public.musteri_bakim_form_detay(text, uuid) from public;
grant execute on function public.musteri_bakim_form_detay(text, uuid) to anon, authenticated;


-- ============================================================================
-- 3) DOĞRULAMA — imza alanları jsonb'de var mı?
-- ============================================================================
do $$
declare
  v_kolon integer := 0;
  v_fn    integer := 0;
begin
  begin
    select count(*) into v_kolon
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'bakim_form'
      and column_name in ('kontrol_eden_imza', 'firma_gorevlisi_imza');

    select count(*) into v_fn
    from information_schema.routines
    where routine_schema = 'public'
      and routine_name = 'musteri_bakim_form_detay';
  exception when others then
    v_kolon := -1;
  end;

  raise notice '✅ 214: imza kolonu=%, müşteri detay fonksiyonu=%', v_kolon, v_fn;
  raise notice 'ℹ️ Beklenen: 2 kolon · 1 fonksiyon (213 + 214)';
end $$;


-- ============================================================================
-- 4) MIGRATION KAYDI (205 kurulduysa)
-- ============================================================================
do $$
begin
  perform public.migration_isaretle(
    '214-bakim-form-imza.sql',
    'periyodik bakım formu: imza kolonları müşteri detay RPC''sinde (dataURL, tutar yok)'
  );
  raise notice '✅ 214 kaydedildi';
exception when others then
  raise notice 'migration kaydı atlandı (205 çalıştırılmamış olabilir): %', sqlerrm;
end $$;
