import '@angular/compiler';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChangeDetectorRef, createEnvironmentInjector, runInInjectionContext } from '@angular/core';
import { AppComponent } from '../src/app/app.component.ts';
import { TakvimGorevFormuComponent } from '../src/app/takvim-gorev-formu.component.ts';
import { yeniTakvimGorevi, takvimGorevHatasi, takvimGorevDosyalariniFiltrele } from '../src/app/takvim-gorevi.ts';

globalThis.window = { location: { search: '', origin: 'http://localhost', href: 'http://localhost/' }, setTimeout, clearTimeout };
const injector = createEnvironmentInjector([{ provide: ChangeDetectorRef, useValue: { detectChanges() {} } }]);
const tarih = '2026-11-19';
const taslak = () => ({ ...yeniTakvimGorevi(tarih), baslik: '  İstinafa başvur  ', aciklama: '  Ayrıntılı not\nİkinci satır  ' });
function fixture() {
  const a = runInInjectionContext(injector, () => new AppComponent());
  a.user = { uid: 'test' }; a.aktifSayfa = 'dashboard'; a.bildirimGoster = () => {};
  a.davalar = [{ id: 1, dosyaTuru: 'hukuk', mahkeme: 'Örnek Hukuk Mahkemesi', dosyaNo: '2026/123', muvekkil: 'Çağrı Şen', karsiTaraf: 'Örnek Şirket', konu: 'Alacak', durum: 'Derdest', durusmaTarihi: '2026-12-01' }];
  a.icralar = [{ id: 2, icraDairesi: 'Örnek İcra Dairesi', dosyaNo: '2026/456', alacakli: 'Çağrı Şen', borclu: 'Örnek Borçlu', durum: 'Açık' }];
  a.arabuluculukDosyalar = [{ id: 3, buro: 'Örnek Büro', buroNo: '2026/78', arabuluculukNo: '2026/789', taraflar: [{ isim: 'Örnek Başvurucu', tip: 'Başvurucu' }], durum: 'Müzakere', toplantiTarihi: '2026-12-03' }];
  const writes = [];
  a.ofisGoreviKaydetCloud = async g => { writes.push(structuredClone(g)); return true; };
  return { a, writes };
}

test('opening selects the exact day; cancel and reopening preserve the separate agenda draft', () => {
  const { a, writes } = fixture();
  a.yeniOfisGorevi = { baslik: 'Unfinished agenda task', tarih: '2026-12-02' };
  const before = structuredClone(a.yeniOfisGorevi);
  for (const invalid of ['', 'bad', '2026-02-30']) { a.takvimGoreviAc(invalid); assert.equal(a.takvimGorevIstegi, null); }
  a.takvimGoreviAc(tarih);
  assert.equal(a.takvimGorevIstegi.tarih, tarih); assert.equal(a.ajandaTakvimSeciliTarih, tarih);
  a.takvimGoreviIptal(); assert.equal(a.takvimGorevIstegi, null);
  a.takvimGoreviAc('2027-01-01'); assert.equal(a.takvimGorevIstegi.tarih, '2027-01-01');
  assert.deepEqual(a.yeniOfisGorevi, before); assert.equal(writes.length, 0);
});

for (const tur of ['', 'dava', 'icra', 'arabuluculuk']) {
  test(`save ${tur || 'independent'} task appears once in both calendars and the linked file`, async () => {
    const { a, writes } = fixture();
    const before = JSON.stringify([a.davalar, a.icralar, a.arabuluculukDosyalar]);
    a.takvimGoreviAc(tarih);
    const id = { dava: 1, icra: 2, arabuluculuk: 3 }[tur];
    assert.equal(await a.takvimGoreviKaydet({ ...taslak(), dosyaTuru: tur, dosyaAnahtari: tur ? `${tur}:${id}` : '', saat: tur ? '14:35' : '' }), true);
    assert.equal(writes.length, 1); assert.equal(a.takvimGorevIstegi, null);
    const g = a.ofisGorevleri[0];
    assert.equal(g.baslik, 'İstinafa başvur'); assert.equal(g.aciklama, 'Ayrıntılı not\nİkinci satır');
    assert.equal(g.bagliDosyaTuru, tur || undefined); assert.equal(g.bagliDosyaId, id);
    for (const page of ['dashboard', 'ajanda']) {
      a.aktifSayfa = page;
      assert.equal(a.ajandaTakvimSeciliGunKayitlari.length, 1);
      assert.equal(a.ajandaAyTakvimGunleri.find(d => d.tarih === tarih).kayitlar.length, 1);
      assert.equal(a.ajandaHaftaTakvimGunleri.find(d => d.tarih === tarih).kayitlar.length, 1);
      assert.equal(a.ajandaTakvimKayitSaatMetni(a.ajandaTakvimSeciliGunKayitlari[0]), tur ? '14:35' : 'Tüm gün');
    }
    if (tur) {
      a.aktifSayfa = { dava: 'detay', icra: 'icraDetay', arabuluculuk: 'arabuluculukDetay' }[tur];
      a.seciliDava = a.davalar[0]; a.seciliIcra = a.icralar[0]; a.seciliArabuluculuk = a.arabuluculukDosyalar[0];
      assert.equal(a.aktifDosyaOfisGorevleri[0].id, g.id);
    }
    assert.equal(JSON.stringify([a.davalar, a.icralar, a.arabuluculukDosyalar]), before);
  });
}

test('validation rejects missing title, impossible date/time, stale or mismatched files', async () => {
  const { a, writes } = fixture(); a.takvimGoreviAc(tarih);
  for (const change of [{ baslik: ' ' }, { tarih: '2026-02-30' }, { saat: '24:00' }, { saat: '12:75' }, { oncelik: 'X' },
    { dosyaTuru: 'icra', dosyaAnahtari: '' }, { dosyaTuru: 'dava', dosyaAnahtari: 'icra:2' }, { dosyaTuru: 'dava', dosyaAnahtari: 'dava:999' }]) {
    assert.equal(await a.takvimGoreviKaydet({ ...taslak(), ...change }), false);
    assert.ok(a.takvimGorevHatasi); assert.ok(a.takvimGorevIstegi);
  }
  a.davalar = [];
  assert.equal(await a.takvimGoreviKaydet({ ...taslak(), dosyaTuru: 'dava', dosyaAnahtari: 'dava:1' }), false);
  assert.equal(writes.length, 0);
});

test('failed or thrown saves retain request ID; retry upserts even after uncertain server success', async () => {
  const { a } = fixture(); a.takvimGoreviAc(tarih);
  const request = a.takvimGorevIstegi; const ids = [];
  a.ofisGoreviKaydetCloud = async g => { ids.push(g.id); a.ofisGorevleri = [g]; return false; };
  assert.equal(await a.takvimGoreviKaydet(taslak()), false); assert.equal(a.takvimGorevIstegi, request);
  a.ofisGoreviKaydetCloud = async () => { throw new Error('offline'); };
  assert.equal(await a.takvimGoreviKaydet(taslak()), false); assert.equal(a.takvimGorevKaydediliyor, false);
  a.ofisGoreviKaydetCloud = async g => { ids.push(g.id); return true; };
  assert.equal(await a.takvimGoreviKaydet(taslak()), true);
  assert.deepEqual(ids, [request.id, request.id]); assert.equal(a.ofisGorevleri.length, 1);
});

test('double submit and dismissal while saving are blocked', async () => {
  const { a } = fixture(); a.takvimGoreviAc(tarih);
  let resolve; let count = 0;
  a.ofisGoreviKaydetCloud = () => { count++; return new Promise(r => { resolve = r; }); };
  const first = a.takvimGoreviKaydet(taslak());
  assert.equal(await a.takvimGoreviKaydet(taslak()), false);
  a.takvimGoreviIptal(); assert.ok(a.takvimGorevIstegi); assert.equal(count, 1);
  resolve(true); assert.equal(await first, true); assert.equal(a.ofisGorevleri.length, 1);
});

test('file search finds Turkish names and numbers, is scoped by type, and has no 80-record cutoff', () => {
  const { a } = fixture();
  assert.equal(takvimGorevDosyalariniFiltrele(a.takvimGorevDosyalari, 'dava', 'ÇAĞRI')[0].anahtar, 'dava:1');
  assert.equal(takvimGorevDosyalariniFiltrele(a.takvimGorevDosyalari, 'icra', '2026/456')[0].anahtar, 'icra:2');
  assert.equal(takvimGorevDosyalariniFiltrele(a.takvimGorevDosyalari, 'arabuluculuk', '2026/78')[0].anahtar, 'arabuluculuk:3');
  assert.equal(takvimGorevDosyalariniFiltrele(a.takvimGorevDosyalari, 'icra', '2026/123').length, 0);
  a.davalar = Array.from({ length: 120 }, (_, i) => ({ ...a.davalar[0], id: i + 1 }));
  assert.equal(takvimGorevDosyalariniFiltrele(a.takvimGorevDosyalari, 'dava', '').length, 120);
});

test('form pre-fills date, resets file on type change and keeps text on failed parent save', () => {
  const c = new TakvimGorevFormuComponent(); c.tarih = tarih; c.ngOnInit();
  assert.equal(c.taslak.tarih, tarih);
  c.taslak = { ...taslak(), dosyaTuru: 'dava', dosyaAnahtari: 'dava:1' }; c.arama = 'old'; c.turDegisti();
  assert.equal(c.taslak.dosyaAnahtari, ''); assert.equal(c.arama, '');
  c.taslak.dosyaTuru = ''; c.taslak.dosyaAnahtari = 'dava:1';
  assert.equal(takvimGorevHatasi(c.taslak, []), '');
  let emitted; c.kaydet.subscribe(v => { emitted = v; }); c.gonder();
  assert.equal(emitted.baslik, c.taslak.baslik); assert.notEqual(emitted, c.taslak);
  c.hata = 'offline'; assert.equal(c.taslak.baslik, '  İstinafa başvur  ');
});

test('independent mode ignores old file IDs, changed date controls calendar placement', async () => {
  const { a } = fixture(); a.takvimGoreviAc(tarih);
  await a.takvimGoreviKaydet({ ...taslak(), tarih: '2027-01-02', dosyaAnahtari: 'dava:1' });
  assert.equal(a.ofisGorevleri[0].bagliDosyaId, undefined);
  assert.equal(a.ajandaTakvimSeciliTarih, '2027-01-02'); assert.equal(a.ajandaTakvimSeciliGunKayitlari.length, 1);
});

test('no authenticated account means no write', async () => {
  const { a, writes } = fixture(); a.user = null; a.takvimGoreviAc(tarih);
  assert.equal(await a.takvimGoreviKaydet(taslak()), false); assert.equal(writes.length, 0);
});
