import '@angular/compiler';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChangeDetectorRef, createEnvironmentInjector, runInInjectionContext } from '@angular/core';
import { AppComponent } from '../src/app/app.component.ts';

globalThis.window = { location: { search: '', origin: 'http://localhost', href: 'http://localhost/' }, setTimeout, clearTimeout };
const injector = createEnvironmentInjector([{ provide: ChangeDetectorRef, useValue: { detectChanges() {} } }]);
const app = () => runInInjectionContext(injector, () => new AppComponent());

test('civil banner includes both case and decision numbers, court and subject', () => {
  const a = app();
  a.aktifSayfa = 'detay';
  a.seciliDava = { id: 1, dosyaTuru: 'hukuk', mahkeme: 'Örnek Hukuk Mahkemesi', konu: 'Alacak',
    durum: 'İstinaf', davacilar: [{ id: 11, isim: 'Çağrı Şen' }], davalilar: [{ id: 12, isim: 'Örnek Şirket' }],
    dosyaNumaralari: [{ tur: 'ESAS', no: '2026/12' }, { tur: 'KARAR', no: '2026/34' }] };
  assert.deepEqual(a.dosyaBilgiBandi, {
    numara: 'ESAS: 2026/12 / KARAR: 2026/34', kurumEtiketi: 'Mahkeme',
    kurum: 'Örnek Hukuk Mahkemesi', konuEtiketi: 'Konu', konu: 'Alacak',
    taraflar: 'Davacı: Çağrı Şen | Davalı: Örnek Şirket', asama: 'İstinaf'
  });
  a.seciliDava.konu = 'Tazminat';
  assert.equal(a.dosyaBilgiBandi.konu, 'Tazminat');
});

test('investigations retain their prosecutor and investigation number', () => {
  const a = app();
  a.aktifSayfa = 'detay';
  a.seciliDava = { id: 1, dosyaTuru: 'sorusturma', mahkeme: 'Örnek Başsavcılık',
    durum: 'Soruşturma', cezaTaraflari: [{ id: 11, isim: 'Çağrı Şen', rol: 'Şüpheli', muvekkilMi: true },
      { id: 12, isim: 'Ece Işık', rol: 'Şikâyetçi', muvekkilMi: false }],
    dosyaNumaralari: [{ tur: 'SORUŞTURMA', no: '2026/5' }], konu: 'Soruşturma' };
  assert.equal(a.dosyaBilgiBandi.kurumEtiketi, 'Başsavcılık');
  assert.equal(a.dosyaBilgiBandi.numara, 'SORUŞTURMA: 2026/5');
  assert.match(a.dosyaBilgiBandi.taraflar, /Şüpheli: Çağrı Şen/);
  assert.match(a.dosyaBilgiBandi.taraflar, /Şikâyetçi: Ece Işık/);
  assert.equal(a.dosyaBilgiBandi.asama, 'Soruşturma');
});

test('mediation includes both references and both mediation types', () => {
  const a = app();
  a.aktifSayfa = 'arabuluculukDetay';
  a.seciliArabuluculuk = { buroNo: '2026/15', arabuluculukNo: '2026/1234', buro: 'İstanbul Anadolu',
    durum: 'Müzakere', taraflar: [{ isim: 'Çağrı Şen' }, { isim: 'Örnek Şirket' }, { isim: 'Ece Işık' }, { isim: 'Deniz Öztürk' }],
    basvuruTuru: 'Dava Şartı', uyusmazlikTuru: 'İşçi İşveren' };
  assert.equal(a.dosyaBilgiBandi.numara, 'Büro No: 2026/15 / Arabuluculuk No: 2026/1234');
  assert.equal(a.dosyaBilgiBandi.kurum, 'İstanbul Anadolu');
  assert.equal(a.dosyaBilgiBandi.konu, 'Dava Şartı / İşçi İşveren');
  assert.equal(a.dosyaBilgiBandi.taraflar, 'Çağrı Şen | Örnek Şirket | Ece Işık | Deniz Öztürk');
  assert.equal(a.dosyaBilgiBandi.asama, 'Müzakere');
  a.seciliArabuluculuk = { ...a.seciliArabuluculuk, durum: 'Kapalı', taraflar: [{ isim: 'Yeni Başvurucu' }] };
  assert.equal(a.dosyaBilgiBandi.asama, 'Kapalı');
  assert.equal(a.dosyaBilgiBandi.taraflar, 'Yeni Başvurucu');
});

test('enforcement uses its own reference, department and proceeding type', () => {
  const a = app();
  a.aktifSayfa = 'icraDetay';
  a.seciliIcra = { dosyaNo: '2026/78', icraDairesi: 'Örnek İcra Dairesi', takipTipi: 'İlamlı',
    alacakli: 'Örnek Alacaklı', borclu: 'Örnek Borçlu', muvekkil: 'Örnek Alacaklı', durum: 'Açık' };
  assert.deepEqual(a.dosyaBilgiBandi, { numara: 'Dosya No: 2026/78', kurumEtiketi: 'İcra Dairesi',
    kurum: 'Örnek İcra Dairesi', konuEtiketi: 'Takip Tipi', konu: 'İlamlı',
    taraflar: 'Örnek Alacaklı | Örnek Borçlu | Muhatap: Örnek Alacaklı', asama: 'Açık' });
  a.seciliIcra.durum = 'Kapalı';
  assert.equal(a.dosyaBilgiBandi.asama, 'Kapalı');
});

test('empty records are safe and stale selections never show on other pages', () => {
  const a = app();
  a.aktifSayfa = 'detay'; a.seciliDava = null;
  assert.equal(a.dosyaBilgiBandi, null);
  a.seciliDava = { dosyaNo: '2026/9', dosyaNumaralari: [{ tur: 'KARAR', no: ' ' }] };
  assert.equal(a.dosyaBilgiBandi.numara, 'Dosya No: 2026/9');
  assert.equal(a.dosyaBilgiBandi.konu, '-');
  assert.equal(a.dosyaBilgiBandi.asama, '-');
  assert.ok(a.dosyaBilgiBandi.taraflar);
  for (const page of ['dashboard', 'davalar', 'icralar', 'arabuluculuk', 'ajanda', 'muhasebe']) {
    a.aktifSayfa = page;
    assert.equal(a.dosyaBilgiBandi, null);
  }
});

test('switching files refreshes parties and stage instead of retaining another selection', () => {
  const a = app();
  a.seciliArabuluculuk = { taraflar: [{ isim: 'Başvurucu' }], durum: 'İmza' };
  a.seciliIcra = { alacakli: 'Alacaklı', borclu: 'Borçlu', durum: 'Haciz' };
  a.seciliDava = { muvekkil: 'Eski kayıt müvekkili', karsiTaraf: 'Eski kayıt karşı tarafı', durum: 'Derdest' };
  a.aktifSayfa = 'arabuluculukDetay';
  assert.equal(a.dosyaBilgiBandi.asama, 'İmza');
  assert.equal(a.dosyaBilgiBandi.taraflar, 'Başvurucu');
  a.aktifSayfa = 'icraDetay';
  assert.equal(a.dosyaBilgiBandi.asama, 'Haciz');
  assert.match(a.dosyaBilgiBandi.taraflar, /Alacaklı \| Borçlu/);
  a.aktifSayfa = 'detay';
  assert.equal(a.dosyaBilgiBandi.asama, 'Derdest');
  assert.match(a.dosyaBilgiBandi.taraflar, /Eski kayıt müvekkili/);
  assert.match(a.dosyaBilgiBandi.taraflar, /Eski kayıt karşı tarafı/);
  a.aktifSayfa = 'arabuluculukDetay';
  a.seciliArabuluculuk = { taraflar: [], durum: ' ' };
  assert.equal(a.dosyaBilgiBandi.asama, '-');
  assert.equal(a.dosyaBilgiBandi.taraflar, 'Taraf bilgisi girilmemiş.');
});
