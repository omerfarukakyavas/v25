import '@angular/compiler';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChangeDetectorRef, createEnvironmentInjector, runInInjectionContext } from '@angular/core';
import { AppComponent } from '../src/app/app.component.ts';

globalThis.window = { location: { search: '', origin: 'http://localhost', href: 'http://localhost/' }, setTimeout, clearTimeout };
const injector = createEnvironmentInjector([{ provide: ChangeDetectorRef, useValue: { detectChanges() {} } }]);
function fixture() {
  const a = runInInjectionContext(injector, () => new AppComponent());
  a.user = { uid: 'test-owner', email: 'owner@example.invalid' };
  a.bildirimler = [];
  a.bildirimGoster = (...args) => a.bildirimler.push(args);
  a.writes = [];
  a.alacakTakibiniKaydetCloud = async (...args) => { a.writes.push(args); };
  a.davalar = [{ id: 1, dosyaNo: '2026/1', muvekkil: 'Test Dava', vekaletUcreti: 1000, durum: 'Derdest',
    finansalIslemler: [{ tur: 'Vekalet Ücreti', tutar: 200 }], notlar: 'Do not change', evraklar: [] }];
  a.icralar = [{ id: 1, icraDairesi: 'Test İcra', dosyaNo: '2026/2', muvekkil: 'Test İcra', vekaletUcreti: 2000, durum: 'Açık' }];
  a.getDosyaFinans = () => ({ anlasilanUcret: 2000, toplamTahsilat: 500, kalanVekalet: 1500 });
  a.arabuluculukDosyalar = [{ id: 1, arabuluculukNo: '2026/3', taraflar: [{ isim: 'Test Arabuluculuk' }],
    vekaletUcreti: 1200, hizmetUcretiStopajli: false, durum: 'Kapalı', toplantiTamamlandiMi: false }];
  return a;
}

test('legacy files stay visible and unknown values do not silently hide receivables', () => {
  const a = fixture();
  assert.equal(a.muhasebeGorunum, 'normal');
  assert.equal(a.filtrelenmisMuhasebeListesi.length, 3);
  a.davalar[0].alacakTakipDurumu = 'unexpected';
  assert.equal(a.filtrelenmisMuhasebeListesi.length, 3);
  assert.equal(a.gizlenenMuhasebeAlacakSayisi, 0);
});

test('hiding keeps the debt but removes it from normal summaries and overview priorities', async () => {
  const a = fixture();
  const before = structuredClone(a.davalar[0]);
  assert.equal(a.filtrelenmisMuhasebeOzet.toplam, 3300);
  assert.equal(await a.muhasebeAlacakTakibiniDegistir('dava', 1, 'riskli'), true);
  assert.equal(a.filtrelenmisMuhasebeOzet.toplam, 2500);
  assert.equal(a.filtrelenmisMuhasebeOzet.netKar, 2000);
  assert.equal(a.muhasebeOzet.toplam, 2700);
  assert.equal(a.oncelikliTahsilatKayitlari.some(i => i.kaynak === 'dava'), false);
  assert.equal(a.muhasebeListesi.length, 3);
  assert.equal(a.gizlenenMuhasebeAlacakSayisi, 1);
  const { alacakTakipDurumu, islemGecmisi, ...after } = a.davalar[0];
  assert.deepEqual(after, before);
  assert.equal(islemGecmisi.length, 1);
  assert.equal(a.icralar[0].alacakTakipDurumu, undefined);
  assert.equal(a.arabuluculukDosyalar[0].alacakTakipDurumu, undefined);
  assert.deepEqual(a.writes[0].slice(0, 3), ['dava', 1, 'riskli']);
});

test('hidden and all views compose with search and type filters; their totals are explicit', async () => {
  const a = fixture();
  await a.muhasebeAlacakTakibiniDegistir('dava', 1, 'riskli');
  await a.muhasebeAlacakTakibiniDegistir('icra', 1, 'tahsilBeklenmiyor');
  a.muhasebeGorunum = 'gizlenen';
  assert.equal(a.filtrelenmisMuhasebeListesi.length, 2);
  assert.equal(a.filtrelenmisMuhasebeOzet.toplam, 2300);
  assert.match(a.muhasebeToplamBasligi, /Gizlenen/);
  a.muhasebeArama = '  İCRA  ';
  assert.equal(a.filtrelenmisMuhasebeOzet.toplam, 1500);
  a.muhasebeFiltre = 'Avukatlık';
  assert.equal(a.filtrelenmisMuhasebeOzet.toplam, 0);
  a.gizlenenMuhasebeAlacaklariniGoster();
  assert.equal(a.filtrelenmisMuhasebeListesi.length, 2);
  a.muhasebeGorunum = 'tumu';
  assert.equal(a.filtrelenmisMuhasebeOzet.toplam, 3300);
  assert.equal(a.filtrelenmisMuhasebeOzet.netKar, 2640);
  assert.equal(a.muhasebeOzet.toplam, 1200);
  assert.match(a.muhasebeToplamBasligi, /Tüm/);
});

for (const [source, field] of [['dava', 'davalar'], ['icra', 'icralar'], ['arabuluculuk', 'arabuluculukDosyalar']]) {
  test(`${source}: restoring preserves financial records and stages, with no portal or full-file writes`, async () => {
    const a = fixture();
    const before = structuredClone(a[field][0]);
    const summary = a.filtrelenmisMuhasebeOzet;
    a.portalDosyasiniEsitle = () => assert.fail('must not sync office risk labels to portal');
    a.davaKaydetCloud = a.icraKaydetCloud = a.arabuluculukKaydetCloud = () => assert.fail('must not replace entire file');
    await a.muhasebeAlacakTakibiniDegistir(source, 1, 'tahsilBeklenmiyor');
    assert.equal(a[field][0].durum, before.durum);
    assert.equal(a[field][0].toplantiTamamlandiMi, before.toplantiTamamlandiMi);
    await a.muhasebeAlacakTakibiniDegistir(source, 1, 'normal');
    assert.deepEqual(a.filtrelenmisMuhasebeOzet, summary);
    const { alacakTakipDurumu, islemGecmisi, ...after } = a[field][0];
    assert.deepEqual(after, before);
    assert.equal(islemGecmisi.length, 2);
    assert.equal(alacakTakipDurumu, 'normal');
  });
}

test('paid files never reappear in hidden views, and persisted classifications survive reconstruction', () => {
  const a = fixture();
  a.davalar[0].alacakTakipDurumu = 'riskli';
  a.davalar[0].finansalIslemler[0].tutar = 1000;
  a.arabuluculukDosyalar[0].alacakTakipDurumu = 'tahsilBeklenmiyor';
  const b = fixture();
  b.davalar = JSON.parse(JSON.stringify(a.davalar));
  b.arabuluculukDosyalar = JSON.parse(JSON.stringify(a.arabuluculukDosyalar));
  b.muhasebeGorunum = 'gizlenen';
  assert.deepEqual(b.filtrelenmisMuhasebeListesi.map(i => i.kaynak), ['arabuluculuk']);
  assert.equal(b.filtrelenmisMuhasebeOzet.toplam, 1000);
  assert.equal(b.filtrelenmisMuhasebeOzet.netKar, 800);
});

test('failure leaves classification, totals and the visible select unchanged for retry', async () => {
  const a = fixture();
  a.alacakTakibiniKaydetCloud = async () => { throw new Error('offline'); };
  const before = structuredClone(a.davalar);
  const event = { target: { value: 'riskli' } };
  assert.equal(await a.muhasebeAlacakTakibiSecildi('dava', 1, 'normal', event), false);
  assert.equal(event.target.value, 'normal');
  assert.deepEqual(a.davalar, before);
  assert.equal(a.filtrelenmisMuhasebeOzet.toplam, 3300);
  assert.equal(a.alacakTakibiKaydediliyor, false);
  assert.equal(a.bildirimler.at(-1)[0], 'error');
});

test('pending saves are not applied early and cannot be duplicated', async () => {
  const a = fixture();
  let finish;
  a.alacakTakibiniKaydetCloud = () => new Promise(resolve => { finish = resolve; });
  const pending = a.muhasebeAlacakTakibiniDegistir('icra', 1, 'riskli');
  assert.equal(a.alacakTakibiKaydediliyor, true);
  assert.equal(a.filtrelenmisMuhasebeListesi.length, 3);
  assert.equal(await a.muhasebeAlacakTakibiniDegistir('dava', 1, 'riskli'), false);
  finish();
  assert.equal(await pending, true);
  assert.equal(a.filtrelenmisMuhasebeListesi.length, 2);
});

test('switching accounts during a save cannot apply old results to the new account', async () => {
  const a = fixture();
  let finish;
  a.alacakTakibiniKaydetCloud = () => new Promise(resolve => { finish = resolve; });
  const pending = a.muhasebeAlacakTakibiniDegistir('dava', 1, 'riskli');
  a.user = { uid: 'other-owner' };
  finish();
  assert.equal(await pending, false);
  assert.equal(a.davalar[0].alacakTakipDurumu, undefined);
  assert.equal(a.alacakTakibiKaydediliyor, false);
});

test('invalid input, stale rows and unchanged choices never write', async () => {
  const a = fixture();
  for (const args of [['dava', 1, 'invalid'], ['other', 1, 'riskli'], ['dava', 999, 'riskli']]) {
    assert.equal(await a.muhasebeAlacakTakibiniDegistir(...args), false);
  }
  assert.equal(await a.muhasebeAlacakTakibiniDegistir('dava', 1, 'normal'), true);
  a.user = null;
  assert.equal(await a.muhasebeAlacakTakibiniDegistir('dava', 1, 'riskli'), false);
  assert.equal(a.writes.length, 0);
});

test('back navigation remembers the selected accounting view', () => {
  const a = fixture();
  a.aktifSayfa = 'muhasebe'; a.muhasebeGorunum = 'gizlenen'; a.muhasebeArama = 'Test';
  const state = a.aktifGezinmeDurumunuOlustur();
  a.muhasebeGorunum = 'normal';
  a.gezinmeDurumunuUygula(state);
  assert.equal(a.muhasebeGorunum, 'gizlenen');
  assert.equal(a.muhasebeArama, 'Test');
});
