-- ============================================================================
--  📋 PERİYODİK BAKIM FORMLARI — ŞABLON VERİ MODELİ (Güncelleme #212)
-- ----------------------------------------------------------------------------
--  KAYNAK (tek doğruluk kaynağı): docs/periyodik-bakim-formlari.md
--    • VİNÇ PERİYODİK BAKIM FORMU       → 4 grup / 32 madde
--    • YÜK PLATFORMU PERİYODİK BAKIM FORMU → 6 grup / 32 madde
--
--  NE YAPAR?
--    1) public.bakim_form_sablon         → form tanımı (kod, ad, versiyon, künye alanları)
--    2) public.bakim_form_sablon_madde   → şablonun 32 kontrol maddesi (grup + sıra)
--    3) public.bakim_form                → doldurulmuş form (künye jsonb + imzalar + durum)
--    4) public.bakim_form_madde          → doldurulmuş formun madde satırları
--
--  TASARIM NOTLARI
--    • Şablon sürümlenir (versiyon). Doldurulmuş form sablon_versiyon'u ve madde
--      metinlerini KOPYALAR (snapshot) → şablon güncellense de eski form bozulmaz.
--    • sablon_madde.sira şablon içinde 1..32 (GLOBAL) artar; grup sırası ilk
--      sıradan türetilir. Formda aynı sıra kopyalanır.
--    • künye = { "KAPASİTE": "10 ton", ... } (etiket → değer)
--    • alanlar = [{ "etiket": "KAPASİTE", "tip": "text", "satir": 1 }, ...]
--        tip: 'text' | 'onay_ret'   → 4 satır, docs'taki sırayla.
--
--  ⚠️ Bu formda HİÇ TUTAR / ÜCRET gösterilmez. Tablolarda para kolonu YOKTUR.
--  ⚠️ cranes tablosuna ve QR kodlarına DOKUNULMAZ.
--  ⚠️ Eski bakim_formlari (130) tablosuna ve ekranlarına DOKUNULMAZ (FAZ 2).
--  ⚠️ anon erişimi YOK: policy yalnızca authenticated + tablo yetkileri revoke.
--
--  KULLANIM: Supabase → SQL Editor → New query → tamamını yapıştır → RUN
--            (211'den SONRA çalıştırılır; tekrar çalıştırmak güvenlidir)
-- ============================================================================


-- ============================================================================
-- 1) ŞABLON (form tanımı)
-- ============================================================================
create table if not exists public.bakim_form_sablon (
  id         uuid primary key default gen_random_uuid(),
  kod        text not null unique,
  ad         text not null,
  versiyon   integer not null default 1 check (versiyon >= 1),
  aktif      boolean not null default true,
  alanlar    jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

comment on table public.bakim_form_sablon is
  'Periyodik bakım form şablonu (vinc_periyodik / yuk_platformu_periyodik) — sürümlü';
comment on column public.bakim_form_sablon.alanlar is
  'Künye satır tanımı: [{etiket, tip: text veya onay_ret, satir}] — docs''taki 4 satır sırasıyla';
comment on column public.bakim_form_sablon.versiyon is
  'Şablon sürümü; doldurulmuş formlar sablon_versiyon + madde metinlerini kopyalar';

alter table public.bakim_form_sablon enable row level security;

drop policy if exists "bakim_form_sablon_all" on public.bakim_form_sablon;
create policy "bakim_form_sablon_all" on public.bakim_form_sablon
  for all to authenticated using (true) with check (true);

revoke all on public.bakim_form_sablon from anon;
grant select, insert, update, delete on public.bakim_form_sablon to authenticated;

create index if not exists idx_bakim_form_sablon_aktif
  on public.bakim_form_sablon(aktif, kod);


-- ============================================================================
-- 2) ŞABLON MADDELERİ (32 + 32)
-- ============================================================================
create table if not exists public.bakim_form_sablon_madde (
  id        uuid primary key default gen_random_uuid(),
  sablon_id uuid not null references public.bakim_form_sablon(id) on delete cascade,
  grup      text not null,
  sira      integer not null check (sira >= 1),
  madde     text not null,
  unique (sablon_id, sira)
);

comment on table public.bakim_form_sablon_madde is
  'Şablon kontrol maddeleri — sira şablon içinde global 1..32, grup sırası ilk sıradan gelir';

alter table public.bakim_form_sablon_madde enable row level security;

drop policy if exists "bakim_form_sablon_madde_all" on public.bakim_form_sablon_madde;
create policy "bakim_form_sablon_madde_all" on public.bakim_form_sablon_madde
  for all to authenticated using (true) with check (true);

revoke all on public.bakim_form_sablon_madde from anon;
grant select, insert, update, delete on public.bakim_form_sablon_madde to authenticated;

create index if not exists idx_bakim_form_sablon_madde_sablon
  on public.bakim_form_sablon_madde(sablon_id, sira);


-- ============================================================================
-- 3) DOLDURULMUŞ FORM
-- ============================================================================
create table if not exists public.bakim_form (
  id                  uuid primary key default gen_random_uuid(),
  sablon_id           uuid references public.bakim_form_sablon(id),
  sablon_versiyon     integer not null default 1,
  musteri             text,
  musteri_telefon     text,
  makine              text,
  seri                text,
  kontrol_tarihi      date,
  kontrol_saati       text,
  kunye               jsonb not null default '{}'::jsonb,
  notlar              text,
  kontrol_eden_ad     text,
  kontrol_eden_imza   text,
  firma_gorevlisi_ad  text,
  firma_gorevlisi_imza text,
  durum               text not null default 'taslak' check (durum in ('taslak', 'tamamlandi')),
  ticket_id           uuid,
  personel            text,
  created_by          uuid,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

comment on table public.bakim_form is
  'Doldurulmuş periyodik bakım formu — TUTAR YOK; künye etiket→değer jsonb';
comment on column public.bakim_form.kunye is
  'Künye değerleri: {"KAPASİTE":"10 ton","KALDIRMA GRUBU":"M5", ...}';
comment on column public.bakim_form.kontrol_eden_imza is
  'İmza: data-URI görsel veya yazılı ad (şablon ikisini de basar)';
comment on column public.bakim_form.sablon_versiyon is
  'Formun doldurulduğu şablon sürümü (eski formlar bozulmaz)';

alter table public.bakim_form enable row level security;

drop policy if exists "bakim_form_all" on public.bakim_form;
create policy "bakim_form_all" on public.bakim_form
  for all to authenticated using (true) with check (true);

revoke all on public.bakim_form from anon;
grant select, insert, update, delete on public.bakim_form to authenticated;

create index if not exists idx_bakim_form_tarih
  on public.bakim_form(kontrol_tarihi desc);
create index if not exists idx_bakim_form_durum
  on public.bakim_form(durum, created_at desc);
create index if not exists idx_bakim_form_ticket
  on public.bakim_form(ticket_id);
create index if not exists idx_bakim_form_seri
  on public.bakim_form(seri);
create index if not exists idx_bakim_form_sablon
  on public.bakim_form(sablon_id, sablon_versiyon);


-- ============================================================================
-- 4) FORM MADDELERİ (her satır: onay/ret + personel notu)
-- ============================================================================
create table if not exists public.bakim_form_madde (
  id               uuid primary key default gen_random_uuid(),
  form_id          uuid not null references public.bakim_form(id) on delete cascade,
  sablon_madde_id  uuid references public.bakim_form_sablon_madde(id) on delete set null,
  grup             text,
  sira             integer not null check (sira >= 1),
  madde            text not null,
  sonuc            text check (sonuc is null or sonuc in ('onay', 'ret')),
  notu             text
);

comment on table public.bakim_form_madde is
  'Doldurulmuş form maddeleri — madde metni kopyadır (snapshot); notu = personel notu';

alter table public.bakim_form_madde enable row level security;

drop policy if exists "bakim_form_madde_all" on public.bakim_form_madde;
create policy "bakim_form_madde_all" on public.bakim_form_madde
  for all to authenticated using (true) with check (true);

revoke all on public.bakim_form_madde from anon;
grant select, insert, update, delete on public.bakim_form_madde to authenticated;

create index if not exists idx_bakim_form_madde_form
  on public.bakim_form_madde(form_id, sira);
create index if not exists idx_bakim_form_madde_sonuc
  on public.bakim_form_madde(form_id, sonuc);


-- ============================================================================
-- 5) updated_at DAMGASI
-- ============================================================================
create or replace function public.bakim_form_dokun()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists trg_bakim_form_dokun on public.bakim_form;
create trigger trg_bakim_form_dokun
  before update on public.bakim_form
  for each row execute function public.bakim_form_dokun();


-- ============================================================================
-- 6) SEED — 2 ŞABLON (idempotent: on conflict (kod) do update)
--    versiyon BİLİNÇLİ olarak korunur (elle artırılır) → eski formlar bozulmaz.
-- ============================================================================
insert into public.bakim_form_sablon (kod, ad, versiyon, aktif, alanlar)
values (
  'vinc_periyodik',
  'VİNÇ PERİYODİK BAKIM FORMU',
  1,
  true,
  '[
    {"etiket":"KAPASİTE","tip":"text","satir":1},
    {"etiket":"KALDIRMA GRUBU","tip":"text","satir":1},
    {"etiket":"KEDİ YÜRÜTME GRUBU","tip":"text","satir":1},
    {"etiket":"KÖPRÜ YÜRÜTME GRUBU","tip":"text","satir":1},
    {"etiket":"HALAT/ZİNCİR ÇAPI","tip":"text","satir":2},
    {"etiket":"MOTOR","tip":"text","satir":2},
    {"etiket":"HALAT BOYU","tip":"text","satir":3},
    {"etiket":"REDÜKTÖR","tip":"text","satir":3},
    {"etiket":"KALDIRMA YÜKSEKLİĞİ","tip":"text","satir":4},
    {"etiket":"ONAY","tip":"onay_ret","satir":4},
    {"etiket":"RET","tip":"onay_ret","satir":4},
    {"etiket":"KÖPRÜ AYAK AÇIKLIĞI","tip":"text","satir":4},
    {"etiket":"KANCA TİPİ","tip":"text","satir":4}
  ]'::jsonb
)
on conflict (kod) do update
  set ad     = excluded.ad,
      aktif  = excluded.aktif,
      alanlar = excluded.alanlar;

insert into public.bakim_form_sablon (kod, ad, versiyon, aktif, alanlar)
values (
  'yuk_platformu_periyodik',
  'YÜK PLATFORMU PERİYODİK BAKIM FORMU',
  1,
  true,
  '[
    {"etiket":"KAPASİTE","tip":"text","satir":1},
    {"etiket":"KALDIRMA GRUBU","tip":"text","satir":1},
    {"etiket":"REDÜKTÖR GRUBU","tip":"text","satir":1},
    {"etiket":"BULUNDUĞU YER","tip":"text","satir":1},
    {"etiket":"HALAT ÇAPI","tip":"text","satir":2},
    {"etiket":"KW","tip":"text","satir":2},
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
)
on conflict (kod) do update
  set ad     = excluded.ad,
      aktif  = excluded.aktif,
      alanlar = excluded.alanlar;


-- ============================================================================
-- 7) SEED — VİNÇ MADDELERİ (4 grup / 32 madde)
--    KALDIRMA 9 · KEDİ YÜRÜTME 9 · KÖPRÜ YÜRÜTME 9 · ELEKTRİK 5
-- ============================================================================
insert into public.bakim_form_sablon_madde (sablon_id, grup, sira, madde)
select s.id, v.grup, v.sira, v.madde
from (values
  ('KALDIRMA GRUBU',       1, 'Fren fonksiyonları kontrolleri'),
  ('KALDIRMA GRUBU',       2, 'Alt ve üst limit siwiçlerin kontrolü'),
  ('KALDIRMA GRUBU',       3, 'Halat hasar ve lif kontrolleri'),
  ('KALDIRMA GRUBU',       4, 'Yağlama ve seviye tespit kontrolleri'),
  ('KALDIRMA GRUBU',       5, 'Yağ keçelerinin sızdırmazlık kontrolü'),
  ('KALDIRMA GRUBU',       6, 'Kanca bloğu ve çatlak kontrolü'),
  ('KALDIRMA GRUBU',       7, 'Halat Kılavuzu Kontrolü'),
  ('KALDIRMA GRUBU',       8, 'Sesli ve ışıklı ikaz kontrolü'),
  ('KALDIRMA GRUBU',       9, 'Motor ve redüktör kontrolü'),

  ('KEDİ YÜRÜTME GRUBU',  10, 'Fren fonksiyonları kontrolleri'),
  ('KEDİ YÜRÜTME GRUBU',  11, 'Sağ ve sol limit siwiçlerin kontrolü'),
  ('KEDİ YÜRÜTME GRUBU',  12, 'Yağlama ve seviye tespit kontrolleri'),
  ('KEDİ YÜRÜTME GRUBU',  13, 'Yağ keçelerinin sızdırmazlık kontrolü'),
  ('KEDİ YÜRÜTME GRUBU',  14, 'Kedi yürütme sistemlerinin kontrolü'),
  ('KEDİ YÜRÜTME GRUBU',  15, 'Tampon kontrolleri'),
  ('KEDİ YÜRÜTME GRUBU',  16, 'Sesli ve ışıklı ikaz kontrolü'),
  ('KEDİ YÜRÜTME GRUBU',  17, 'Motor ve redüktör kontrolü'),
  ('KEDİ YÜRÜTME GRUBU',  18, 'Tekerlek ve Rulman kontrolü'),

  ('KÖPRÜ YÜRÜTME GRUBU', 19, 'Fren fonksiyonları kontrolleri'),
  ('KÖPRÜ YÜRÜTME GRUBU', 20, 'İleri ve geri limit siwiçlerin kontrolü'),
  ('KÖPRÜ YÜRÜTME GRUBU', 21, 'Yağlama ve seviye tespit kontrolleri'),
  ('KÖPRÜ YÜRÜTME GRUBU', 22, 'Yağ keçelerinin sızdırmazlık kontrolü'),
  ('KÖPRÜ YÜRÜTME GRUBU', 23, 'Köprü yürütme sistemlerinin kontrolü'),
  ('KÖPRÜ YÜRÜTME GRUBU', 24, 'Tampon kontrolleri'),
  ('KÖPRÜ YÜRÜTME GRUBU', 25, 'Sesli ve ışıklı ikaz kontrolü'),
  ('KÖPRÜ YÜRÜTME GRUBU', 26, 'Motor ve redüktör kontrolü'),
  ('KÖPRÜ YÜRÜTME GRUBU', 27, 'Tekerlek ve Rulman kontrolü'),

  ('ELEKTRİK GRUBU',      28, 'Elektrik panosu genel kontrolü'),
  ('ELEKTRİK GRUBU',      29, 'Enerji taşıma sistemlerinin kontrolü'),
  ('ELEKTRİK GRUBU',      30, 'Bara ve akım alma arabası kontrolleri'),
  ('ELEKTRİK GRUBU',      31, 'Kablo arabalarının kontrolleri'),
  ('ELEKTRİK GRUBU',      32, 'Kumanda tuş takımı kontrolü')
) as v(grup, sira, madde)
cross join public.bakim_form_sablon s
where s.kod = 'vinc_periyodik'
on conflict (sablon_id, sira) do update
  set grup  = excluded.grup,
      madde = excluded.madde;


-- ============================================================================
-- 8) SEED — YÜK PLATFORMU MADDELERİ (6 grup / 32 madde)
--    GENEL 13 · 1./2./3./4. DURAK 4'er · DİĞER 3
-- ============================================================================
insert into public.bakim_form_sablon_madde (sablon_id, grup, sira, madde)
select s.id, v.grup, v.sira, v.madde
from (values
  ('GENEL',   1, 'Fren fonksiyonları kontrolleri'),
  ('GENEL',   2, 'Üst ve alt acil stop siviç kontrolü'),
  ('GENEL',   3, 'Halat/Zincir hasar lif kontrolü'),
  ('GENEL',   4, 'Yağ keçelerinin sızdırmazlık kontrolü'),
  ('GENEL',   5, 'Yağlama ve seviye tespit kontrolleri'),
  ('GENEL',   6, 'Kanca bloğu ve çatlak kontrolü'),
  ('GENEL',   7, 'Halat klavuzu kontrolü'),
  ('GENEL',   8, 'Motor ve redüktör kontrolü'),
  ('GENEL',   9, 'Tekerlek ve patenlerin kontrolü'),
  ('GENEL',  10, 'Asansör rayları deformasyon kontrolü'),
  ('GENEL',  11, 'Aşırı yük siviçi kontrolü'),
  ('GENEL',  12, 'Kabin aydınlatma kontrolü'),
  ('GENEL',  13, 'Kabin kapısı/ sensör kontrolü'),

  ('1. DURAK', 14, 'Sesli ve ışıklı ikaz kontrolü'),
  ('1. DURAK', 15, 'Kat siviçlerinin kontrolü'),
  ('1. DURAK', 16, 'Kapı kilidi kontrolü'),
  ('1. DURAK', 17, 'Kat butonlarının kontrolü'),

  ('2. DURAK', 18, 'Sesli ve ışıklı ikaz kontrolü'),
  ('2. DURAK', 19, 'Kat siviçlerinin kontrolü'),
  ('2. DURAK', 20, 'Kapı kilidi kontrolü'),
  ('2. DURAK', 21, 'Kat butonlarının kontrolü'),

  ('3. DURAK', 22, 'Sesli ve ışıklı ikaz kontrolü'),
  ('3. DURAK', 23, 'Kat siviçlerinin kontrolü'),
  ('3. DURAK', 24, 'Kapı kilidi kontrolü'),
  ('3. DURAK', 25, 'Kat butonlarının kontrolü'),

  ('4. DURAK', 26, 'Sesli ve ışıklı ikaz kontrolü'),
  ('4. DURAK', 27, 'Kat siviçlerinin kontrolü'),
  ('4. DURAK', 28, 'Kapı kilidi kontrolü'),
  ('4. DURAK', 29, 'Kat butonlarının kontrolü'),

  ('DİĞER',   30, 'Elektrik panosu genel kontrolü'),
  ('DİĞER',   31, 'Enerji sistemlerinin kontrolü'),
  ('DİĞER',   32, 'Fren çapı ve markası')
) as v(grup, sira, madde)
cross join public.bakim_form_sablon s
where s.kod = 'yuk_platformu_periyodik'
on conflict (sablon_id, sira) do update
  set grup  = excluded.grup,
      madde = excluded.madde;


-- ============================================================================
-- 9) DOĞRULAMA — şablon + madde sayıları
-- ============================================================================
do $$
declare
  v_sablon  integer := 0;
  v_vinc    integer := 0;
  v_yuk     integer := 0;
  v_tablo   integer := 0;
begin
  select count(*) into v_tablo
  from information_schema.tables
  where table_schema = 'public'
    and table_name in ('bakim_form_sablon', 'bakim_form_sablon_madde', 'bakim_form', 'bakim_form_madde');

  begin
    select count(*) into v_sablon
    from public.bakim_form_sablon
    where kod in ('vinc_periyodik', 'yuk_platformu_periyodik');

    select count(*) into v_vinc
    from public.bakim_form_sablon_madde m
    join public.bakim_form_sablon s on s.id = m.sablon_id
    where s.kod = 'vinc_periyodik';

    select count(*) into v_yuk
    from public.bakim_form_sablon_madde m
    join public.bakim_form_sablon s on s.id = m.sablon_id
    where s.kod = 'yuk_platformu_periyodik';
  exception when others then
    v_sablon := 0;
  end;

  raise notice '✅ 212: tablo=%, şablon=%, vinç maddesi=%, yük platformu maddesi=%',
    v_tablo, v_sablon, v_vinc, v_yuk;
  raise notice 'ℹ️ Beklenen: 4 tablo · 2 şablon · 32 vinç · 32 yük platformu';
end $$;


-- ============================================================================
-- 10) MIGRATION KAYDI
-- ============================================================================
do $$
begin
  perform public.migration_isaretle(
    '212-periyodik-bakim-formlari.sql',
    'periyodik bakım formu: şablon + 64 madde + doldurulmuş form modeli (tutar yok)'
  );
  raise notice '✅ 212 kaydedildi';
exception when others then
  raise notice 'migration kaydı atlandı (205 çalıştırılmamış olabilir): %', sqlerrm;
end $$;
