import '@angular/compiler';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import JSZip from 'jszip';
import { SaxesParser } from 'saxes';
import { ChangeDetectorRef, createEnvironmentInjector, runInInjectionContext } from '@angular/core';
import { AppComponent } from '../src/app/app.component.ts';
import { SonTutanakUdfComponent } from '../src/app/son-tutanak-udf.component.ts';
import { UdfSablonEditorComponent } from '../src/app/udf-sablon-editor.component.ts';
import { onerilenUdf, udfSablonDogrula, varsayilanUdf } from '../src/app/udf-sablonlari.ts';
import { tutanakAlanlari, tutanakEngeli, tutanakProfili, tutanakXml } from '../src/app/son-tutanak-udf.ts';

globalThis.window = { location: { search: '', origin: 'http://localhost', href: 'http://localhost/' }, setTimeout, clearTimeout };
const injector = createEnvironmentInjector([{ provide: ChangeDetectorRef, useValue: { detectChanges() {}, markForCheck() {} } }]);
const sablon = readFileSync(new URL('../src/assets/templates/son-tutanak-anlasma.xml', import.meta.url), 'utf8');
const dosya = {
  id: 17, buroNo: '2026/123', arabuluculukNo: '2026/456', buro: 'İzmir', basvuruTuru: 'Dava Şartı',
  uyusmazlikTuru: 'Ticari', basvuruKonusu: 'Ödeme < 100 & teslim', toplantiYontemi: 'Telekonferans',
  buroyaBasvuruTarihi: '2026-11-30', tutanakDuzenlemeTarihi: '2026-12-01', sonuc: 'Anlaşma',
  taraflar: [
    { tip: 'Diğer Taraf', isim: 'Örnek Sanayi A.Ş.', telefon: 'taraf-no', vekil: 'Av. Çağrı',
      vekilTelefon: 'vekil-no', vekilEposta: 'av@example.invalid' },
    { tip: 'Başvurucu', isim: 'İpek Şen', telefon: 'başvuru-no', il: 'İzmir', ilce: 'Konak', acikAdres: 'Örnek Mah.' }
  ]
};
const profil = { adSoyad: 'Örnek Işık', sicilNo: '0000', adres: 'İzmir' };

function hazirla() {
  const app = runInInjectionContext(injector, () => new AppComponent());
  app.aktifSayfa = 'arabuluculukDetay';
  app.seciliArabuluculuk = structuredClone(dosya);
  const a = tutanakAlanlari(app.seciliArabuluculuk, app.udfYerTutucular(app.seciliArabuluculuk), profil);
  assert.equal(a.SUREC_BITIS_TARIHI, '');
  assert.equal(a.ANLASILAN_KONU, '');
  a.SUREC_BITIS_TARIHI = a.TUTANAK_DUZENLEME_TARIHI;
  a.ANLASILAN_KONU = 'Ödeme planı.';
  return { app, a };
}

test('UDF indir: ZIP, CRC, XML, tüm biçim aralıkları ve taraf sırası korunur', async () => {
  const { app, a } = hazirla();
  const belge = tutanakXml(sablon.replace(/\r?\n/g, '\r\n'), a);
  let indirilen;
  app.belgeCiktiBlobIndir = (blob, ad) => { indirilen = { blob, ad }; };
  app.sonTutanakIndir(app.seciliArabuluculuk, belge.xml, belge.ad);
  assert.equal(indirilen.ad, 'Son Tutanak - Anlasma - 2026-456.udf');
  const zip = await JSZip.loadAsync(await indirilen.blob.arrayBuffer(), { checkCRC32: true });
  assert.deepEqual(Object.keys(zip.files), ['content.xml']);
  const xml = await zip.file('content.xml').async('string');
  assert.equal(xml, belge.xml);
  let metin = '';
  let konum = 0;
  let resim = 0;
  const parser = new SaxesParser();
  parser.on('cdata', text => { metin = text; });
  parser.on('opentag', ({ name, attributes }) => {
    if (attributes.startOffset == null) return;
    assert.equal(+attributes.startOffset, konum);
    const parca = metin.slice(konum, konum + +attributes.length);
    assert.equal(parca.length, +attributes.length);
    if (name === 'image') {
      resim++;
      assert.equal(parca, '¸');
    }
    konum += parca.length;
  });
  parser.write(xml).close();
  assert.equal(resim, 2);
  assert.equal(metin.slice(konum), '\n');
  assert.equal(metin.replace(/¸/g, '').trim(), belge.metin);
  for (const value of ['2026/123', '2026/456', '30 Kasım 2026', '1 Aralık 2026', dosya.basvuruKonusu,
      'ÖRNEK IŞIK', 'Örnek Mah.', 'İZMİR ARABULUCULUK BÜROSUNA', 'Anlaşılan konu: Ödeme planı.',
      'Başvurucu İpek Şen (başvuru-no)', 'Av. Çağrı (vekil-no, av@example.invalid)', 'vekil-no numaralı telefonundan']) {
    assert.ok(metin.includes(value), value);
  }
  assert.doesNotMatch(metin, /taraf-no|\{\{|\}\}|undefined|İmza tarihi|Ödeme planı\.\./);
  assert.ok(metin.indexOf('İpek Şen') < metin.indexOf('Örnek Sanayi'));
  assert.deepEqual(metin.split('\n').filter(s => s.includes('(İmza)')), [
    'Arabulucu: Örnek Işık  (İmza)', 'Başvurucu: İpek Şen  (İmza)', 'Karşı taraf vekili: Av. Çağrı  (İmza)'
  ]);
  assert.deepEqual(tutanakProfili(a), profil);
  assert.deepEqual(app.seciliArabuluculuk, dosya);
  assert.throws(() => app.sonTutanakIndir({ ...dosya, id: 18 }, belge.xml, belge.ad), /değişti/);
});

test('Yüz yüze toplantı, uzun alanlar, imza tarihi ve vekilsiz katılım', () => {
  const { a } = hazirla();
  a.TOPLANTI_YONTEMI = 'Yüzyüze';
  a.IMZA_TARIHI = '2026-12-02';
  a.DIGER_TARAF_1_VEKIL = '';
  a.BASVURU_KONUSU = 'İşçilik $& <özel> 𐐀 '.repeat(100);
  const belge = tutanakXml(sablon, a);
  assert.ok(belge.metin.includes(a.BASVURU_KONUSU.trim()));
  assert.match(belge.metin, /İmza tarihi: 2 Aralık 2026/);
  assert.match(belge.metin, /Örnek Sanayi A.Ş. \(taraf-no\)/);
  assert.doesNotMatch(belge.metin, /numaralı telefonundan|vekil-no|Av. Çağrı/);
});

test('Eksik alanlar, bozuk şablon ve geçersiz tarihler indirilmez', () => {
  const { a } = hazirla();
  for (const eksik of [{ SICIL_NO: '' }, { SUREC_BITIS_TARIHI: '2026-11-29' }, { IMZA_TARIHI: '2026-02-31' },
    { BASVURUCU_1_AD: '' }, { ANLASILAN_KONU: '' }, { BASVURU_KONUSU: ']]>' }, { BURO: '{{KONU}}' }]) {
    assert.throws(() => tutanakXml(sablon, { ...a, ...eksik }));
  }
  assert.throws(() => tutanakXml(sablon.replace('startOffset="0"', 'startOffset="1"'), a), /tutarsız/);
  assert.throws(() => tutanakXml('<html></html>', a), /okunamadı/);
});

test('Sonuç veya taraf sayısı engel olmaz; eksik taraf engellenir, sonuç yoksa onay gerekir', () => {
  assert.equal(tutanakEngeli(dosya), '');
  for (const degisiklik of [{ basvuruTuru: 'İhtiyari' }, { sonuc: 'Vazgeçme' }, { sonuc: 'Anlaşamama' },
    { taraflar: [...dosya.taraflar, dosya.taraflar[0]] }]) {
    assert.equal(tutanakEngeli({ ...dosya, ...degisiklik }), '');
  }
  assert.ok(tutanakEngeli({ ...dosya, taraflar: [dosya.taraflar[1], dosya.taraflar[1]] }));
  const form = runInInjectionContext(injector, () => new SonTutanakUdfComponent());
  form.dosya = { ...dosya, sonuc: '' };
  form.alanlar = hazirla().a;
  form.sablon = sablon;
  form.onizle();
  assert.match(form.hata, /onaylayın/);
  assert.equal(form.cikti, undefined);
  form.anlasmaOnayi = true;
  form.onizle();
  assert.ok(form.cikti);
  assert.equal(form.dosya.sonuc, '');
  form.ngOnChanges({ dosya: {} });
  assert.equal(form.alanlar, undefined);
  assert.equal(form.cikti, undefined);
  assert.equal(form.anlasmaOnayi, false);
});

test('Anlaşamama ve vazgeçme tutanakları anlaşma metni veya katılım varsaymaz', () => {
  const { app } = hazirla();
  for (const [sonuc, tur] of [['Anlaşamama', 'anlasamama'], ['Vazgeçme', 'vazgecme']]) {
    const d = { ...dosya, sonuc, basvuruTuru: 'İhtiyari', buro: '', buroNo: '', toplantiYontemi: '',
      taraflar: [...dosya.taraflar, ...Array.from({length: 21}, (_, i) => ({ tip: 'Diğer Taraf', isim: 'Ek taraf ' + i }))],
      anlasmaSartlari: 'Şartlar gizli' };
    assert.equal(onerilenUdf(d), tur);
    const a = tutanakAlanlari(d, app.udfYerTutucular(d), profil);
    Object.assign(a, { SUREC_BITIS_TARIHI: '2026-12-01', DIGER_TARAF_1_KATILMADI: '1', ACIKLAMA: 'Ek not\nİkinci satır' });
    const belge = tutanakXml(sablon, a, tur);
    assert.ok(belge.metin.includes(sonuc.toLocaleUpperCase('tr-TR')));
    assert.match(belge.metin, /Ek not\nİkinci satır/);
    assert.match(belge.metin, /Karşı taraf 22: Ek taraf 20  \(İmza\)/);
    assert.match(belge.metin, /Av. Çağrı/);
    assert.doesNotMatch(belge.metin, /Av. Çağrı  \(İmza\)|Şartlar gizli|sağlanmıştır|DAVA ŞARTI|katılmışlardır|\{\{/);
  }
});

test('Anlaşamama dosyasında anlaşma belgesi taslaktır, seçimi değiştirmek dosyayı etkilemez', async () => {
  const { app } = hazirla();
  const d = { ...dosya, sonuc: 'Anlaşamama', anlasmaSartlari: '1. Ödeme\n2. Teslim' };
  const form = runInInjectionContext(injector, () => new SonTutanakUdfComponent());
  Object.assign(form, { dosya: d, depo: { oku: async () => null }, sablon, profil, yerTutucular: app.udfYerTutucular });
  form.ngOnChanges({ dosya: {} });
  await form.hazirla();
  assert.equal(form.tur, 'anlasamama');
  await form.turSec('belge');
  form.onizle();
  assert.match(form.cikti.ad, /^TASLAK - Anlasma Belgesi/);
  assert.match(form.cikti.metin, /^TASLAK • ANLAŞMA BELGESİ/);
  assert.match(form.cikti.xml, /1. Ödeme\n2. Teslim/);
  assert.doesNotMatch(form.cikti.metin, /sağlanmıştır/);
  assert.equal(d.sonuc, 'Anlaşamama');
  await form.turSec('anlasamama');
  assert.equal(form.cikti, undefined);
  assert.equal(form.taslak, false);
  assert.equal(form.alanlar.ANLASMA_SARTLARI, d.anlasmaSartlari);
});

test('Özel şablon kaydı, yer tutucu doğrulama, tür ayrımı ve sıfırlama', async () => {
  const editor = runInInjectionContext(injector, () => new UdfSablonEditorComponent());
  const kayitlar = new Map();
  editor.depo = { oku: async tur => kayitlar.get(tur) ?? null, kaydet: async (tur, metin) => kayitlar.set(tur, metin) };
  await editor.ac('anlasamama');
  const ilk = editor.metin;
  editor.guncelle(ilk + '\n{{YANLIS}}');
  await editor.uygula(false);
  assert.match(editor.hata, /YANLIS/);
  assert.equal(kayitlar.size, 0);
  for (const s of ['{{ANLASILAN_KONU}}', ']]>', '{{AD', '{{ANLASMA_SARTLARI}}']) {
    assert.throws(() => udfSablonDogrula('anlasamama', ilk + s));
  }
  assert.throws(() => udfSablonDogrula('anlasamama', ilk.replace('{{TARAFLAR}}', '')), /TARAFLAR/);
  editor.guncelle(ilk + '\nEk açıklama: {{BASVURUCU}} / {{BURO_NO}}');
  await editor.uygula(false);
  await editor.ac('belge');
  assert.equal(editor.metin, varsayilanUdf('belge'));
  await editor.ac('anlasamama');
  const { a } = hazirla();
  const belge = tutanakXml(sablon, a, editor.tur, editor.metin);
  assert.ok(belge.metin.endsWith('Ek açıklama: İpek Şen / 2026/123'));
  assert.doesNotMatch(kayitlar.get(editor.tur), /İpek Şen/);
  editor.varsayilanaDon();
  await editor.uygula(false);
  assert.equal(kayitlar.get(editor.tur), null);
});
