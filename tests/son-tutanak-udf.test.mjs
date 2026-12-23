import '@angular/compiler';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import JSZip from 'jszip';
import { SaxesParser } from 'saxes';
import { ChangeDetectorRef, createEnvironmentInjector, runInInjectionContext } from '@angular/core';
import { AppComponent } from '../src/app/app.component.ts';
import { SonTutanakUdfComponent } from '../src/app/son-tutanak-udf.component.ts';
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

test('Şablona uymayan dosyalar engellenir, kayıtlı sonuç yoksa onay gerekir', () => {
  assert.equal(tutanakEngeli(dosya), '');
  for (const degisiklik of [{ basvuruTuru: 'İhtiyari' }, { sonuc: 'Vazgeçme' }, { sonuc: 'Anlaşamama' },
    { taraflar: [...dosya.taraflar, dosya.taraflar[0]] }, { taraflar: [dosya.taraflar[1], dosya.taraflar[1]] }]) {
    assert.ok(tutanakEngeli({ ...dosya, ...degisiklik }));
  }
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
