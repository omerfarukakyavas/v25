import '@angular/compiler';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChangeDetectorRef, createEnvironmentInjector, runInInjectionContext } from '@angular/core';
import { AppComponent } from '../src/app/app.component.ts';

globalThis.window = { location: { search: '', origin: 'http://localhost', href: 'http://localhost/' }, setTimeout, clearTimeout };
const injector = createEnvironmentInjector([{ provide: ChangeDetectorRef, useValue: { detectChanges() {} } }]);
function fixture() {
  const a = runInInjectionContext(injector, () => new AppComponent());
  a.aktifSayfa = 'klasorler';
  a.arsivKlasorleri = ['Çantada', 'Masada'];
  a.davalar = [
    { id: 1, dosyaTuru: 'hukuk', arsivYeri: ' çantada ', mahkeme: 'Örnek Hukuk Mahkemesi', konu: 'Alacak', durum: 'Kapalı',
      dosyaNumaralari: [{ tur: 'ESAS', no: '2026/10' }, { tur: 'KARAR', no: '2026/29' }],
      davacilar: [{ id: 11, isim: 'Çağrı Şen' }], davalilar: [{ id: 12, isim: 'Örnek Şirket' }] },
    { id: 2, dosyaTuru: 'sorusturma', arsivYeri: 'ÇANTADA', mahkeme: 'Örnek Başsavcılık', durum: 'Derdest',
      dosyaNumaralari: [{ tur: 'SORUŞTURMA', no: '2026/44' }],
      cezaTaraflari: [{ id: 21, rol: 'Şüpheli', isim: 'Ece Işık', muvekkilMi: true }] },
    { id: 3, arsivYeri: 'Eski klasör', dosyaNo: '2026/99' },
    { id: 4, dosyaNo: '2026/100' }
  ];
  a.icralar = [{ id: 1, arsivYeri: 'Çantada', icraDairesi: 'Örnek İcra Dairesi', dosyaNo: '2026/55',
    alacakli: 'Deniz Öztürk', borclu: 'Borçlu Şirket', takipTipi: 'İlamlı', durum: 'Açık' }];
  a.arabuluculukDosyalar = [{ id: 1, arsivYeri: 'Çantada', buroNo: '2026/66', arabuluculukNo: '2026/77',
    buro: 'Örnek Büro', uyusmazlikTuru: 'Ticari', basvuruTuru: 'Dava Şartı', durum: 'Tahsilat',
    taraflar: [{ id: 31, tip: 'Başvurucu', isim: 'Çağrı Şen' }, { id: 32, tip: 'Diğer Taraf', isim: 'Ece Işık' }] }];
  a.messages = [];
  a.writes = [];
  a.bildirimGoster = (...args) => a.messages.push(args);
  a.arsivKlasorleriKaydetCloud = async () => true;
  for (const [method, collection] of [['davaKaydetCloud', 'davalar'], ['icraKaydetCloud', 'icralar'], ['arabuluculukKaydetCloud', 'arabuluculukDosyalar']]) {
    a[method] = async record => {
      a.writes.push(record);
      a[collection] = a[collection].map(item => item.id === record.id ? record : item);
      return true;
    };
  }
  return a;
}

test('folder content matches counts across types, includes closed files and leaves source records unchanged', () => {
  const a = fixture();
  const before = structuredClone([a.davalar, a.icralar, a.arabuluculukDosyalar]);
  a.durumFiltresi = 'Derdest'; a.aramaMetni = 'unrelated'; a.arabuluculukSonucFiltresi = 'Anlaşamama';
  a.klasorIceriginiAcKapat(' çantada ');
  assert.equal(a.acikArsivKlasoru, 'Çantada');
  assert.equal(a.acikKlasorDosyalari.length, a.klasorDosyaSayisi('Çantada'));
  assert.equal(a.acikKlasorDosyalari.length, 4);
  assert.equal(new Set(a.acikKlasorDosyalari.map(k => k.anahtar)).size, 4);
  const dava = a.acikKlasorDosyalari.find(k => k.anahtar === 'dava:1');
  assert.match(dava.baslik, /2026\/10.*2026\/29/);
  assert.match(dava.taraflar, /Çağrı Şen/);
  assert.match(dava.altBaslik, /Örnek Hukuk Mahkemesi/);
  assert.equal(a.acikKlasorDosyalari.find(k => k.anahtar === 'dava:2').etiket, 'Savcılık soruşturması');
  assert.deepEqual([a.davalar, a.icralar, a.arabuluculukDosyalar], before);
  assert.equal(a.writes.length, 0);
});

test('search covers Turkish names, every reference, institution, type and stage within the folder only', () => {
  const a = fixture(); a.klasorIceriginiAcKapat('Çantada');
  for (const [query, keys] of [
    ['ÇAĞRI ŞEN', ['arabuluculuk:1', 'dava:1']], ['2026/29', ['dava:1']],
    ['BAŞSAVCILIK', ['dava:2']], ['IŞIK SORUŞTURMASI', ['dava:2']],
    ['2026/66', ['arabuluculuk:1']], ['2026/77', ['arabuluculuk:1']],
    ['BORÇLU İLAMLI', ['icra:1']], ['KAPALI', ['dava:1']], ['2026/99', []]
  ]) {
    a.klasorDosyaArama = query;
    assert.deepEqual(a.filtrelenmisKlasorDosyalari.map(k => k.anahtar).sort(), keys, query);
    assert.equal(a.klasorDosyaSayisi('Çantada'), 4);
  }
});

test('empty, unknown, legacy and collapsed folders do not leak the previous list or search', () => {
  const a = fixture();
  assert.deepEqual(a.acikKlasorDosyalari, []);
  a.klasorIceriginiAcKapat('Çantada'); a.klasorDosyaArama = 'çağrı';
  a.klasorIceriginiAcKapat('Masada');
  assert.equal(a.klasorDosyaArama, '');
  assert.deepEqual(a.acikKlasorDosyalari, []);
  a.klasorIceriginiAcKapat('missing');
  assert.equal(a.acikArsivKlasoru, 'Masada');
  a.klasorIceriginiAcKapat('Eski klasör');
  assert.deepEqual(a.acikKlasorDosyalari.map(k => k.id), [3]);
  a.klasorIceriginiAcKapat('Eski klasör');
  assert.equal(a.acikArsivKlasoru, null);
  assert.deepEqual(a.acikKlasorDosyalari, []);
});

test('large folders include all records without an arbitrary result limit', () => {
  const a = fixture();
  a.davalar = Array.from({ length: 125 }, (_, index) => ({ id: index + 10, arsivYeri: 'Çantada', dosyaNo: `2026/${index + 1}` }));
  a.icralar = []; a.arabuluculukDosyalar = [];
  a.klasorIceriginiAcKapat('Çantada');
  assert.equal(a.filtrelenmisKlasorDosyalari.length, 125);
  a.klasorDosyaArama = '2026/125';
  assert.equal(a.filtrelenmisKlasorDosyalari.length, 1);
});

for (const [type, collection, page, selection] of [
  ['dava', 'davalar', 'detay', 'seciliDava'], ['icra', 'icralar', 'icraDetay', 'seciliIcra'],
  ['arabuluculuk', 'arabuluculukDosyalar', 'arabuluculukDetay', 'seciliArabuluculuk']
]) {
  test(`${type}: opens the current record and back restores the folder, search and sorting`, () => {
    const a = fixture(); a.klasorIceriginiAcKapat('Çantada');
    const row = a.acikKlasorDosyalari.find(k => k.anahtar === `${type}:1`);
    a[collection][0] = { ...a[collection][0], notlar: 'Updated after list rendered' };
    a.klasorDosyaArama = row.baslik; a.klasorSiralama = 'ad';
    a.klasorDosyasinaGit(row);
    assert.equal(a.aktifSayfa, page);
    assert.equal(a[selection], a[collection][0]);
    assert.equal(a.aktifDetaySekmesi, 'notlar');
    a.acikArsivKlasoru = 'Masada'; a.klasorDosyaArama = ''; a.klasorSiralama = 'olusturma';
    a.geriGit();
    assert.equal(a.aktifSayfa, 'klasorler');
    assert.equal(a.acikArsivKlasoru, 'Çantada');
    assert.equal(a.klasorDosyaArama, row.baslik);
    assert.equal(a.klasorSiralama, 'ad');
    assert.equal(a.writes.length, 0);
  });
}

test('moved or deleted files cannot open a stale detail and changes are immediately reflected', () => {
  const a = fixture(); a.klasorIceriginiAcKapat('Çantada');
  const rows = a.acikKlasorDosyalari;
  a.davalar[0] = { ...a.davalar[0], arsivYeri: 'Masada' };
  a.icralar = [];
  for (const key of ['dava:1', 'icra:1']) a.klasorDosyasinaGit(rows.find(k => k.anahtar === key));
  assert.equal(a.aktifSayfa, 'klasorler');
  assert.equal(a.acikKlasorDosyalari.length, 2);
  assert.equal(a.messages.length, 2);
  assert.equal(a.navigasyonGecmisi.length, 0);
});

test('successful rename keeps the folder expanded and empty deletion clears its state', async () => {
  const a = fixture(); a.klasorIceriginiAcKapat('Çantada'); a.klasorDosyaArama = 'çağrı';
  a.klasorDuzenleBaslat('Çantada'); a.duzenlenenKlasorYeniAdi = 'Yeni Klasör';
  await a.klasorAdiniGuncelle('Çantada');
  assert.equal(a.acikArsivKlasoru, 'Yeni Klasör');
  assert.equal(a.acikKlasorDosyalari.length, 4);
  assert.equal(a.klasorDosyaArama, 'çağrı');
  a.klasorIceriginiAcKapat('Masada');
  await a.klasorSil('Masada');
  assert.equal(a.acikArsivKlasoru, null);
  assert.equal(a.klasorDosyaArama, '');
});

test('failed folder rename or delete leaves expanded state intact', async () => {
  const a = fixture(); a.klasorIceriginiAcKapat('Masada');
  a.arsivKlasorleriKaydetCloud = async () => false;
  a.duzenlenenKlasorYeniAdi = 'Yeni Klasör';
  await a.klasorAdiniGuncelle('Masada');
  assert.equal(a.acikArsivKlasoru, 'Masada');
  await a.klasorSil('Masada');
  assert.equal(a.acikArsivKlasoru, 'Masada');
  assert.ok(a.arsivKlasorleri.includes('Masada'));
});
