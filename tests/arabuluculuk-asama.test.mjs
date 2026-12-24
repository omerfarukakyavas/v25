import '@angular/compiler';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChangeDetectorRef, createEnvironmentInjector, runInInjectionContext } from '@angular/core';
import { AppComponent } from '../src/app/app.component.ts';

globalThis.window = { location: { search: '', origin: 'http://localhost', href: 'http://localhost/' }, setTimeout, clearTimeout };
const injector = createEnvironmentInjector([{ provide: ChangeDetectorRef, useValue: { detectChanges() {} } }]);
const tamam = { sonuc: 'Anlaşamama', tutanakDuzenlemeTarihi: '2026-12-09', arsivYeri: 'Masada' };

function fixture(alanlar = {}) {
  const app = runInInjectionContext(injector, () => new AppComponent());
  const dosya = {
    id: 1, durum: 'Müzakere', arabuluculukNo: '2026/12', buro: 'Örnek Büro', buroNo: '2026/5',
    basvuruTuru: 'Dava Şartı', muvekkilId: 1, buroyaBasvuruTarihi: '2026-12-01', arabulucuGorevlendirmeTarihi: '2026-12-02',
    taraflar: [{ id: 1, tip: 'Başvurucu', isim: 'Örnek Taraf' }], vekaletUcreti: 12000, finansalIslemler: [], ...alanlar
  };
  app.arabuluculukDosyalar = [dosya];
  app.seciliArabuluculuk = dosya;
  app.aktifSayfa = 'arabuluculukDetay';
  const kayitlar = [];
  app.arabuluculukKaydetCloud = async d => { kayitlar.push(structuredClone(d)); return true; };
  app.bildirimGoster = app.geriAlinabilirBasariBildirimiGoster = () => {};
  return { app, dosya, kayitlar };
}

test('Liste: yalnızca iki başlangıç aşamasından dört hedefe geçerken eksikler sorulur', async () => {
  const baslangic = ['Hazırlık', 'Müzakere'];
  const hedefler = ['İmza', 'Tahsilat', 'Evrak Yükleme', 'Kapalı'];
  const asamalar = [...baslangic, ...hedefler];
  for (const durum of asamalar) for (const hedef of asamalar) {
    const { app, dosya, kayitlar } = fixture({ durum });
    const zorunlu = baslangic.includes(durum) && hedefler.includes(hedef);
    let secim = hedef;
    await app.arabuluculukDurumGuncelle(dosya, hedef, { control: { setValue: v => { secim = v; } } });
    assert.equal(!!app.arabuluculukAsamaIstegi, zorunlu, durum + ' -> ' + hedef);
    assert.equal(secim, zorunlu ? durum : hedef);
    assert.equal(kayitlar.length, zorunlu || durum === hedef ? 0 : 1);
    if (zorunlu) {
      await app.arabuluculukAsamasiniTamamla(tamam);
      assert.equal(kayitlar.length, 1);
      assert.equal(kayitlar[0].durum, hedef);
      assert.equal(app.arabuluculukAsamaIstegi, null);
    }
  }
});

test('Detay: tamamlanan bilgiler tekrar sorulmaz, geçersiz tarih ve boş klasörle kayıt olmaz', async () => {
  const { app, kayitlar } = fixture({ basvuruTuru: 'İhtiyari', sonuc: 'Anlaşma', arsivYeri: '  ' });
  await app.aktifDosyaDurumGuncelle('Tahsilat');
  assert.deepEqual(app.arabuluculukAsamaIstegi.eksik, { sonuc: false, tutanakDuzenlemeTarihi: true, arsivYeri: true });
  for (const giris of [{ ...tamam, tutanakDuzenlemeTarihi: '2026-02-30' }, { ...tamam, arsivYeri: '  ' }]) {
    await app.arabuluculukAsamasiniTamamla(giris);
    assert.ok(app.arabuluculukAsamaIstegi.hata);
    assert.equal(kayitlar.length, 0);
  }
  await app.arabuluculukAsamasiniTamamla(tamam);
  assert.equal(kayitlar[0].sonuc, 'Anlaşma');
  assert.equal(kayitlar[0].arsivYeri, tamam.arsivYeri);
  assert.equal(kayitlar[0].tutanakDuzenlemeTarihi, tamam.tutanakDuzenlemeTarihi);
  const dolu = fixture(tamam);
  await dolu.app.aktifDosyaDurumGuncelle('Kapalı');
  assert.equal(dolu.app.arabuluculukAsamaIstegi, null);
  assert.equal(dolu.kayitlar[0].durum, 'Kapalı');
});

test('Form: taslakta tamamlar, sonradan silinen bilgiyi kaydetmeden önce tekrar ister', async () => {
  const { app, dosya, kayitlar } = fixture({ sonuc: 'Vazgeçme' });
  app.arabuluculukFormAc(dosya);
  app.islemGorenArabuluculuk.arsivYeri = 'Çantada';
  app.arabuluculukFormDurumuSec('İmza', { control: { setValue: value => assert.equal(value, 'Müzakere') } });
  assert.deepEqual(app.arabuluculukAsamaIstegi.eksik, { sonuc: false, tutanakDuzenlemeTarihi: true, arsivYeri: false });
  await app.arabuluculukAsamasiniTamamla(tamam);
  assert.equal(dosya.durum, 'Müzakere');
  assert.equal(app.islemGorenArabuluculuk.durum, 'İmza');
  app.islemGorenArabuluculuk.sonuc = '';
  await app.arabuluculukKaydet();
  assert.equal(kayitlar.length, 0);
  assert.equal(app.arabuluculukAsamaIstegi.kaynak, 'formKaydet');
  await app.arabuluculukAsamasiniTamamla({ sonuc: 'Vazgeçme' });
  assert.equal(kayitlar.length, 1);
  assert.equal(kayitlar[0].arsivYeri, 'Çantada');
  assert.equal(kayitlar[0].sonuc, 'Vazgeçme');
  assert.equal(kayitlar[0].durum, 'İmza');
});

test('Ödeme: onay öncesinde tahsilat yok, çift onayda ödeme ve kapanış tek kayıtta', async () => {
  const { app, dosya, kayitlar } = fixture();
  app.aktifDosyaOdemesiniTamamla();
  assert.equal(app.arabuluculukAsamaIstegi.kaynak, 'odeme');
  assert.equal(kayitlar.length, 0);
  assert.deepEqual(dosya.finansalIslemler, []);
  await Promise.all([app.arabuluculukAsamasiniTamamla(tamam), app.arabuluculukAsamasiniTamamla(tamam)]);
  assert.equal(kayitlar.length, 1);
  assert.equal(kayitlar[0].finansalIslemler.length, 1);
  assert.equal(kayitlar[0].durum, 'Kapalı');
  assert.equal(kayitlar[0].sonuc, tamam.sonuc);
});

test('Aşama değiştiğinde eski pencere başka kaydın üzerine yazamaz; başarısız kayıt tekrar denenebilir', async () => {
  const { app, dosya, kayitlar } = fixture();
  await app.aktifDosyaDurumGuncelle('Tahsilat');
  const kaydet = app.arabuluculukKaydetCloud;
  app.arabuluculukKaydetCloud = async () => false;
  await app.arabuluculukAsamasiniTamamla(tamam);
  assert.ok(app.arabuluculukAsamaIstegi.hata);
  assert.equal(app.arabuluculukAsamaIstegi.kaydediliyor, false);
  app.arabuluculukKaydetCloud = kaydet;
  await app.arabuluculukAsamasiniTamamla(tamam);
  assert.equal(kayitlar.length, 1);
  assert.equal(app.arabuluculukAsamaIstegi, null);
  await app.aktifDosyaDurumGuncelle('İmza');
  dosya.durum = 'Kapalı';
  await app.arabuluculukAsamasiniTamamla(tamam);
  assert.equal(kayitlar.length, 1);
});
