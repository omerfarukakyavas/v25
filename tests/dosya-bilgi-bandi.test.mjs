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
    dosyaNumaralari: [{ tur: 'ESAS', no: '2026/12' }, { tur: 'KARAR', no: '2026/34' }] };
  assert.deepEqual(a.dosyaBilgiBandi, {
    numara: 'ESAS: 2026/12 / KARAR: 2026/34', kurumEtiketi: 'Mahkeme',
    kurum: 'Örnek Hukuk Mahkemesi', konuEtiketi: 'Konu', konu: 'Alacak'
  });
  a.seciliDava.konu = 'Tazminat';
  assert.equal(a.dosyaBilgiBandi.konu, 'Tazminat');
});

test('investigations retain their prosecutor and investigation number', () => {
  const a = app();
  a.aktifSayfa = 'detay';
  a.seciliDava = { id: 1, dosyaTuru: 'sorusturma', mahkeme: 'Örnek Başsavcılık',
    dosyaNumaralari: [{ tur: 'SORUŞTURMA', no: '2026/5' }], konu: 'Soruşturma' };
  assert.equal(a.dosyaBilgiBandi.kurumEtiketi, 'Başsavcılık');
  assert.equal(a.dosyaBilgiBandi.numara, 'SORUŞTURMA: 2026/5');
});

test('mediation includes both references and both mediation types', () => {
  const a = app();
  a.aktifSayfa = 'arabuluculukDetay';
  a.seciliArabuluculuk = { buroNo: '2026/15', arabuluculukNo: '2026/1234', buro: 'İstanbul Anadolu',
    basvuruTuru: 'Dava Şartı', uyusmazlikTuru: 'İşçi İşveren' };
  assert.equal(a.dosyaBilgiBandi.numara, 'Büro No: 2026/15 / Arabuluculuk No: 2026/1234');
  assert.equal(a.dosyaBilgiBandi.kurum, 'İstanbul Anadolu');
  assert.equal(a.dosyaBilgiBandi.konu, 'Dava Şartı / İşçi İşveren');
});

test('enforcement uses its own reference, department and proceeding type', () => {
  const a = app();
  a.aktifSayfa = 'icraDetay';
  a.seciliIcra = { dosyaNo: '2026/78', icraDairesi: 'Örnek İcra Dairesi', takipTipi: 'İlamlı' };
  assert.deepEqual(a.dosyaBilgiBandi, { numara: 'Dosya No: 2026/78', kurumEtiketi: 'İcra Dairesi',
    kurum: 'Örnek İcra Dairesi', konuEtiketi: 'Takip Tipi', konu: 'İlamlı' });
});

test('empty records are safe and stale selections never show on other pages', () => {
  const a = app();
  a.aktifSayfa = 'detay'; a.seciliDava = null;
  assert.equal(a.dosyaBilgiBandi, null);
  a.seciliDava = { dosyaNo: '2026/9', dosyaNumaralari: [{ tur: 'KARAR', no: ' ' }] };
  assert.equal(a.dosyaBilgiBandi.numara, 'Dosya No: 2026/9');
  assert.equal(a.dosyaBilgiBandi.konu, '-');
  for (const page of ['dashboard', 'davalar', 'icralar', 'arabuluculuk', 'ajanda', 'muhasebe']) {
    a.aktifSayfa = page;
    assert.equal(a.dosyaBilgiBandi, null);
  }
});
