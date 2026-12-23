import '@angular/compiler';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChangeDetectorRef, createEnvironmentInjector, runInInjectionContext } from '@angular/core';
import { AppComponent } from '../src/app/app.component.ts';
import { ArabuluculukTarifeComponent } from '../src/app/arabuluculuk-tarife.component.ts';
import { adaletBakanligiMi, bakanlikTarifesi, bosTarife, tarifeyiDogrula } from '../src/app/arabuluculuk-tarife.ts';

globalThis.window = { location: { search: '', origin: 'http://localhost', href: 'http://localhost/' }, setTimeout, clearTimeout };
const cdr = { detectChanges() {}, markForCheck() {} };
const injector = createEnvironmentInjector([{ provide: ChangeDetectorRef, useValue: cdr }]);
const bakanlik = 'T.C. Adalet Bakanlığı';
const dosya = {
  id: 42, muvekkilId: 1, basvuruTuru: 'Dava Şartı', sonuc: 'Anlaşamama', uyusmazlikTuru: 'Ticari',
  buro: 'Örnek', buroNo: '2024/1', arabuluculukNo: '2024/2', durum: 'İmza', hizmetUcretiStopajli: true,
  buroyaBasvuruTarihi: '2024-12-01', arabulucuGorevlendirmeTarihi: '2024-12-02', tutanakDuzenlemeTarihi: '2025-01-01',
  taraflar: [{ tip: 'Başvurucu', isim: 'A', vekil: 'Av. X' }, { tip: 'Diğer Taraf', isim: 'B' }, { tip: 'Diğer Taraf', isim: ' ', vekil: 'Av. Y' }]
};
const tarifeler = {
  '2025_Ticari': bosTarife().map((s, i) => ({ ...s, tutar: 100.25 + i })),
  '2024_Ticari': [{ enAz: 2, enCok: null, tutar: 90 }],
  '2025_Kira': [{ enAz: 2, enCok: 2, tutar: 50 }]
};
function app(eski) {
  const a = runInInjectionContext(injector, () => new AppComponent());
  a.muvekkiller = [{ id: 1, adSoyad: bakanlik }, { id: 2, adSoyad: 'Örnek Şirket' }];
  a.arabuluculukTarifeleri = structuredClone(tarifeler);
  a.tarifeDurumu = 'hazir';
  a.arabuluculukDosyalar = eski ? [eski] : [];
  a.arabuluculukFormAc(eski);
  if (!eski) Object.assign(a.islemGorenArabuluculuk, structuredClone(dosya));
  return a;
}

test('Bakanlık adı tam eşleşir, benzer isimli kurumlar eşleşmez', () => {
  for (const ad of [bakanlik, 'Adalet Bakanlığı', 'T.C.ADALET BAKANLIĞI', 'Türkiye Cumhuriyeti Adalet Bakanlığı', 'Adalet Bakanligi']) {
    assert.equal(adaletBakanligiMi(ad), true);
  }
  for (const ad of [undefined, 'Adalet Bakanlığı Vakfı', 'Örnek', 'Adalet Bakanlığı 2']) assert.equal(adaletBakanligiMi(ad), false);
});

test('Tutanak yılı, aralık sınırları, sonuç ve açık uçlu tarife', () => {
  const bul = (n, degisiklik = {}) => bakanlikTarifesi({ ...dosya, ...degisiklik }, bakanlik, n, tarifeler, null)?.tutar;
  for (const [n, beklenen] of [[1, null], [2, 100.25], [3, 101.25], [5, 101.25], [6, 102.25], [10, 102.25], [11, 103.25], [99, 103.25]]) {
    assert.equal(bul(n), beklenen);
  }
  assert.equal(bul(2, { sonuc: 'Vazgeçme' }), 100.25);
  assert.equal(bul(2, { sonuc: 'Anlaşma' }), null);
  assert.equal(bul(2, { sonuc: '' }), null);
  assert.equal(bul(2, { basvuruTuru: 'İhtiyari' }), undefined);
  assert.equal(bul(2, { uyusmazlikTuru: 'Kira' }), 50);
  assert.equal(bul(3, { uyusmazlikTuru: 'Kira' }), null);
  assert.equal(bul(2, { tutanakDuzenlemeTarihi: '2023-01-02' }), null);
  assert.equal(bakanlikTarifesi({ ...dosya, tutanakDuzenlemeTarihi: '' }, bakanlik, 2, tarifeler, null).yil, new Date().getFullYear());
});

test('Boş tutarlar atlanır; geçersiz tutar, sınır ve kesişmeler reddedilir', () => {
  const satir = { enAz: 3, enCok: 5, tutar: 11.15 };
  assert.deepEqual(tarifeyiDogrula([...bosTarife(), satir]), [satir]);
  for (const alan of [{ enAz: 1 }, { enAz: 2.1 }, { enCok: 2 }, { tutar: -1 }, { tutar: 0 }, { tutar: 1.123 }]) {
    assert.throws(() => tarifeyiDogrula([{ ...satir, ...alan }]));
  }
  assert.throws(() => tarifeyiDogrula([satir, { enAz: 5, enCok: null, tutar: 3 }]), /çakışıyor/);
  assert.throws(() => tarifeyiDogrula([satir, { enAz: 2, enCok: null, tutar: 3 }]), /çakışıyor/);
});

test('Tarife editörü sadece seçilen yıl ve türü günceller, taslağı kayıttan bağımsız tutar', async () => {
  const editor = new ArabuluculukTarifeComponent(cdr);
  editor.ilkYil = 2025;
  editor.ilkTur = 'Kira';
  editor.tarifeler = structuredClone(tarifeler);
  editor.kaydet = async (k, rows) => { editor.tarifeler = { ...editor.tarifeler, [k]: rows }; };
  editor.ngOnChanges({});
  editor.acik = true;
  editor.satirlar[1].tutar = 70;
  editor.degisiklik();
  assert.deepEqual(editor.tarifeler, tarifeler);
  await editor.uygula();
  editor.ngOnChanges({ tarifeler: {} });
  assert.match(editor.mesaj, /kaydedildi/);
  assert.equal(editor.tarifeler['2025_Kira'][1].tutar, 70);
  assert.deepEqual(editor.tarifeler['2024_Ticari'], tarifeler['2024_Ticari']);
  assert.equal(editor.degisti, false);
  editor.satirlar[0].tutar = 25;
  editor.degisiklik();
  editor.kaydet = async () => { throw new Error('offline'); };
  await editor.uygula();
  assert.match(editor.hata, /kaydedilemedi/);
  assert.equal(editor.degisti, true);
  assert.equal(editor.tarifeler['2025_Kira'][0].tutar, 50);
});

test('Formda isimli veya seçilmiş taraf sayılır; vekil, boş kart ve muhatap sayılmaz', () => {
  const a = app();
  const d = a.islemGorenArabuluculuk;
  assert.equal(a.arabuluculukFormUcreti(), 100.25);
  d.taraflar[2].muvekkilId = 2;
  assert.equal(a.arabuluculukFormUcreti(), 101.25);
  a.tarifeYiliSecimi = 2024;
  assert.equal(a.arabuluculukFormUcreti(), 90);
  d.muvekkilId = 2;
  assert.equal(a.arabuluculukFormUcreti(), undefined);
  d.muvekkilId = 1;
  d.sonuc = 'Anlaşma';
  assert.equal(a.arabuluculukFormUcreti(), undefined);
  a.arabuluculukUcretiYaz(12.5);
  d.sonuc = 'Vazgeçme';
  assert.equal(a.arabuluculukFormUcreti(), 12.5);
  a.ucretManuel = false;
  assert.equal(a.arabuluculukFormUcreti(), 90);
});

test('Yeni dosya ve sonuç girilen mevcut dosyada ön hesap ile kayda giden tutar aynı', async () => {
  for (const eski of [undefined, { ...dosya, sonuc: '', vekaletUcreti: 0 }]) {
    const a = app(eski);
    a.islemGorenArabuluculuk.sonuc = 'Anlaşamama';
    const hesap = a.getArabuluculukHizmetUcretiHesabi(a.islemGorenArabuluculuk, a.arabuluculukFormUcreti());
    assert.equal(hesap.kdvDahilBrutTutar, 100.25);
    let kayit;
    a.arabuluculukKaydetCloud = async d => { kayit = d; return false; };
    await a.arabuluculukKaydet();
    assert.equal(kayit.vekaletUcreti, 100.25);
    assert.equal(kayit.taraflar.length, 2);
    assert.equal(kayit.hizmetUcretiStopajli, true);
    if (eski) assert.equal(eski.vekaletUcreti, 0);
  }
});

test('Elle seçilen yıl kayıtla geri gelir ve yeni dosyaya taşınmaz', async () => {
  const a = app();
  a.tarifeYiliSecimi = 2024;
  let kayit;
  a.arabuluculukKaydetCloud = async d => { kayit = d; return false; };
  await a.arabuluculukKaydet();
  assert.equal(kayit.bakanlikTarifeYili, 2024);
  assert.equal(kayit.vekaletUcreti, 90);
  a.arabuluculukFormAc(kayit);
  assert.equal(a.arabuluculukFormTarifesi.yil, 2024);
  a.arabuluculukFormAc();
  assert.equal(a.tarifeYiliSecimi, null);
});

test('Kayıtlı ücret sıfır olsa da olduğu gibi kalır; kullanıcı onayıyla tarife uygulanır', async () => {
  for (const ucret of [0, 550]) {
    const a = app({ ...dosya, vekaletUcreti: ucret });
    let kayit;
    a.arabuluculukKaydetCloud = async d => { kayit = d; return false; };
    await a.arabuluculukKaydet();
    assert.equal(kayit.vekaletUcreti, ucret);
    a.ucretManuel = false;
    await a.arabuluculukKaydet();
    assert.equal(kayit.vekaletUcreti, 100.25);
  }
});
