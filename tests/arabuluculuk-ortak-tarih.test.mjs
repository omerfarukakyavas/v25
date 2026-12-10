import '@angular/compiler';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChangeDetectorRef, createEnvironmentInjector, runInInjectionContext } from '@angular/core';
import { AppComponent } from '../src/app/app.component.ts';

globalThis.window = { location: { search: '', origin: 'http://localhost', href: 'http://localhost/' }, setTimeout, clearTimeout };
const injector = createEnvironmentInjector([{ provide: ChangeDetectorRef, useValue: { detectChanges() {} } }]);
const app = () => runInInjectionContext(injector, () => new AppComponent());
const dateFields = ['buroyaBasvuruTarihi', 'arabulucuGorevlendirmeTarihi', 'tutanakDuzenlemeTarihi'];
const dates = record => dateFields.map(key => record[key]);
const record = () => ({
  id: 1, buroNo: '2026/1', arabuluculukNo: '2026/2', buro: 'Örnek Büro', muvekkilId: 10,
  basvuruTuru: 'Dava Şartı', uyusmazlikTuru: 'Ticari', durum: 'Müzakere', hizmetUcretiStopajli: true,
  buroyaBasvuruTarihi: '2026-11-30', arabulucuGorevlendirmeTarihi: '2026-12-01', tutanakDuzenlemeTarihi: '',
  toplantiTarihi: '2026-12-15', toplantiSaati: '14:00', odemeTarihi: '2026-12-20',
  taraflar: [{ id: 11, tip: 'Başvurucu', isim: 'Örnek Başvurucu' }, { id: 12, tip: 'Diğer Taraf', isim: 'Örnek Şirket' }],
  finansalIslemler: [], evraklar: [], notlar: 'Korunan not', takvimGecmisi: []
});

test('opening only suggests the current file date; applying changes exactly three draft fields', () => {
  const a = app(), original = record(), before = structuredClone(original);
  a.arabuluculukFormAc(original);
  assert.equal(a.arabuluculukOrtakTarih, '2026-11-30');
  assert.deepEqual(dates(a.islemGorenArabuluculuk), dates(original));
  const draftBefore = structuredClone(a.islemGorenArabuluculuk);
  a.arabuluculukOrtakTarih = '2026-12-10';
  assert.deepEqual(a.islemGorenArabuluculuk, draftBefore);
  a.arabuluculukOrtakTarihiUygula();
  assert.deepEqual(a.islemGorenArabuluculuk, { ...draftBefore,
    buroyaBasvuruTarihi: '2026-12-10', arabulucuGorevlendirmeTarihi: '2026-12-10', tutanakDuzenlemeTarihi: '2026-12-10' });
  assert.deepEqual(original, before);
  a.islemGorenArabuluculuk.tutanakDuzenlemeTarihi = '2026-12-12';
  assert.deepEqual(dates(a.islemGorenArabuluculuk), ['2026-12-10', '2026-12-10', '2026-12-12']);
});

test('empty, malformed and impossible dates cannot overwrite a draft; leap day works', () => {
  const a = app();
  a.arabuluculukFormAc(record());
  const before = structuredClone(a.islemGorenArabuluculuk);
  for (const value of ['', ' ', '10.12.2026', '2026-02-29', '2026-04-31', '2026-13-01', '2026-12-10T12:00:00', '2026-12-10 ']) {
    a.arabuluculukOrtakTarih = value;
    assert.equal(a.arabuluculukOrtakTarihUygulanabilir, false, value);
    a.arabuluculukOrtakTarihiUygula();
    assert.deepEqual(a.islemGorenArabuluculuk, before);
  }
  a.arabuluculukOrtakTarih = '2028-02-29';
  assert.equal(a.arabuluculukOrtakTarihUygulanabilir, true);
  a.arabuluculukOrtakTarihiUygula();
  assert.deepEqual(dates(a.islemGorenArabuluculuk), Array(3).fill('2028-02-29'));
});

test('cancel and opening another or a new file never carry the previous common date', () => {
  const a = app(), original = record();
  a.arabuluculukFormAc(original);
  a.arabuluculukOrtakTarih = '2026-12-10';
  a.arabuluculukOrtakTarihiUygula();
  a.arabuluculukFormKapat();
  assert.equal(a.arabuluculukOrtakTarih, '');
  const closedDraft = structuredClone(a.islemGorenArabuluculuk);
  a.arabuluculukOrtakTarih = '2026-12-11';
  a.arabuluculukOrtakTarihiUygula();
  assert.deepEqual(a.islemGorenArabuluculuk, closedDraft);
  a.arabuluculukFormAc(original);
  assert.deepEqual(dates(a.islemGorenArabuluculuk), dates(original));
  a.arabuluculukFormAc({ ...original, id: 2, buroyaBasvuruTarihi: '', arabulucuGorevlendirmeTarihi: '2026-12-03' });
  assert.equal(a.arabuluculukOrtakTarih, '2026-12-03');
  a.arabuluculukFormAc();
  assert.equal(a.arabuluculukOrtakTarih, '');
  assert.equal(a.arabuluculukOrtakTarihUygulanabilir, false);
  assert.deepEqual(dates(a.islemGorenArabuluculuk), ['', '', '']);
});

for (const mode of ['new', 'edit']) {
  test(`${mode}: save persists the selected dates through the existing flow, not the helper state`, async () => {
    const a = app(), original = record();
    a.arabuluculukDosyalar = [original];
    a.arabuluculukFormAc(mode === 'edit' ? original : undefined);
    if (mode === 'new') Object.assign(a.islemGorenArabuluculuk, { ...original, id: undefined, basvuruTuru: 'İhtiyari' });
    let saved;
    a.arabuluculukKaydetCloud = async value => { saved = structuredClone(value); return true; };
    a.arabuluculukDriveKlasorunuOlusturVeKaydet = async () => {};
    a.arabuluculukOrtakTarih = '2026-12-10';
    a.arabuluculukOrtakTarihiUygula();
    assert.equal(saved, undefined);
    await a.arabuluculukKaydet();
    assert.ok(saved, a.formHata);
    assert.deepEqual(dates(saved), Array(3).fill('2026-12-10'));
    assert.equal(saved.toplantiTarihi, original.toplantiTarihi);
    assert.equal(saved.odemeTarihi, original.odemeTarihi);
    assert.equal('arabuluculukOrtakTarih' in saved, false);
    assert.equal(a.arabuluculukFormAcik, false);
    a.arabuluculukFormAc(saved);
    assert.deepEqual(dates(a.islemGorenArabuluculuk), Array(3).fill('2026-12-10'));
  });
}

test('failed save retains common-date changes only in the open draft', async () => {
  const a = app(), original = record(), before = structuredClone(original);
  a.arabuluculukDosyalar = [original];
  a.arabuluculukFormAc(original);
  a.arabuluculukKaydetCloud = async () => false;
  a.arabuluculukOrtakTarih = '2026-12-10';
  a.arabuluculukOrtakTarihiUygula();
  await a.arabuluculukKaydet();
  assert.equal(a.arabuluculukFormAcik, true);
  assert.deepEqual(dates(a.islemGorenArabuluculuk), Array(3).fill('2026-12-10'));
  assert.deepEqual(original, before);
});
