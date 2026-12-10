import '@angular/compiler';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChangeDetectorRef, SimpleChange, createEnvironmentInjector, runInInjectionContext } from '@angular/core';
import { ArsivKlasorSeciciComponent } from '../src/app/arsiv-klasor-secici.component.ts';
import { AppComponent } from '../src/app/app.component.ts';

globalThis.window = { location: { search: '', origin: 'http://localhost', href: 'http://localhost/' }, setTimeout, clearTimeout };
const injector = createEnvironmentInjector([{ provide: ChangeDetectorRef, useValue: { detectChanges() {} } }]);
const app = () => runInInjectionContext(injector, () => new AppComponent());
const names = ['Masada', 'İcra 10', 'Çantada', 'Arabuluculuk 4', 'Işık', 'İcra 2'];
function picker() {
  const p = new ArsivKlasorSeciciComponent();
  p.secenekler = [...names];
  p.secili = 'Masada';
  return p;
}

test('creation order is preserved and Turkish alphabetical sorting never changes the source list', () => {
  const p = picker(), before = [...p.secenekler];
  assert.deepEqual(p.eslesenKlasorler, names);
  p.siralama = 'ad';
  assert.deepEqual(p.eslesenKlasorler, ['Arabuluculuk 4', 'Çantada', 'Işık', 'İcra 2', 'İcra 10', 'Masada']);
  assert.deepEqual(p.secenekler, before);
  p.siralama = 'olusturma';
  assert.deepEqual(p.eslesenKlasorler, before);
});

test('search is Turkish-aware, supports multiple words and composes with both sort orders', () => {
  const p = picker();
  for (const [query, expected] of [[' İCRA ', ['İcra 10', 'İcra 2']], ['IŞIK', ['Işık']], ['ÇANTADA', ['Çantada']], ['4 ARABULUCULUK', ['Arabuluculuk 4']], ['missing', []]]) {
    p.arama = query;
    assert.deepEqual(p.eslesenKlasorler, expected);
  }
  p.arama = 'icra'; p.siralama = 'ad';
  assert.deepEqual(p.eslesenKlasorler, ['İcra 2', 'İcra 10']);
});

test('searching and sorting do not emit a selection or discard a selected folder outside the results', () => {
  const p = picker(), selections = [], orders = [];
  p.seciliChange.subscribe(value => selections.push(value));
  p.siralamaChange.subscribe(value => orders.push(value));
  p.arama = 'icra'; p.siralamaSec('ad');
  assert.equal(p.secili, 'Masada');
  assert.equal(p.arama, 'icra');
  assert.deepEqual(selections, []);
  assert.deepEqual(orders, ['ad']);
  assert.equal(p.eslesenKlasorler.includes(p.secili), false);
  p.arama = 'no match';
  assert.deepEqual(p.eslesenKlasorler, []);
  assert.equal(p.secili, 'Masada');
});

test('only explicit valid selection or clear emits a value; invalid input is ignored', () => {
  const p = picker(), selections = [], orders = [];
  p.seciliChange.subscribe(value => selections.push(value));
  p.siralamaChange.subscribe(value => orders.push(value));
  p.sec('unregistered'); p.siralamaSec('invalid');
  assert.deepEqual(selections, []); assert.deepEqual(orders, []);
  p.arama = 'icra'; p.sec('İcra 2');
  assert.deepEqual(selections, ['İcra 2']); assert.equal(p.arama, '');
  p.sec(''); assert.deepEqual(selections, ['İcra 2', '']);
});

test('new selection resets the search, ordinary list refresh keeps it, and a new picker starts clean', () => {
  const p = picker(); p.arama = 'icra';
  p.ngOnChanges({ secenekler: new SimpleChange([], [...names], false) });
  assert.equal(p.arama, 'icra');
  p.secili = 'Yeni Klasör'; p.secenekler.push(p.secili);
  p.ngOnChanges({ secili: new SimpleChange('Masada', p.secili, false) });
  assert.equal(p.arama, '');
  assert.ok(p.eslesenKlasorler.includes(p.secili));
  const fresh = new ArsivKlasorSeciciComponent();
  assert.equal(fresh.arama, ''); assert.deepEqual(fresh.eslesenKlasorler, []);
});

test('saved, inferred and legacy selected folders remain available in their existing order', () => {
  const a = app(); a.arsivKlasorleri = ['Masada', 'İcra 2', 'Çantada'];
  a.davalar = [{ id: 1, arsivYeri: 'masada' }, { id: 2, arsivYeri: 'Eski Klasör' }];
  const before = structuredClone([a.arsivKlasorleri, a.davalar]);
  const p = picker(); p.secenekler = a.getArsivKlasorSecenekleri('Özel Klasör');
  assert.deepEqual(p.secenekler, ['Masada', 'İcra 2', 'Çantada', 'Eski Klasör', 'Özel Klasör']);
  p.siralama = 'ad'; p.arama = 'klasör';
  assert.deepEqual(p.eslesenKlasorler, ['Eski Klasör', 'Özel Klasör']);
  assert.deepEqual([a.arsivKlasorleri, a.davalar], before);
});

test('sorting preference survives reconstruction without changing folder management order or cloud data', t => {
  const store = new Map(), writes = [];
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => store.get(key) ?? null, setItem: (key, value) => { store.set(key, value); writes.push(key); }
  } });
  t.after(() => original ? Object.defineProperty(globalThis, 'localStorage', original) : delete globalThis.localStorage);
  const a = app(); a.arsivKlasorleri = [...names];
  assert.equal(a.arsivKlasorSecimSiralama, 'olusturma');
  a.arsivKlasorSecimSiralamasiniDegistir('ad');
  assert.equal(app().arsivKlasorSecimSiralama, 'ad');
  assert.equal(a.klasorSiralama, 'olusturma');
  assert.deepEqual(a.arsivKlasorleri, names);
  a.arsivKlasorSecimSiralamasiniDegistir('invalid');
  assert.equal(a.arsivKlasorSecimSiralama, 'ad'); assert.equal(writes.length, 1);
  a.arsivKlasorSecimSiralamasiniDegistir('olusturma');
  assert.equal(app().arsivKlasorSecimSiralama, 'olusturma');
  store.set('v25-arsiv-klasor-secim-siralama', 'invalid');
  assert.equal(app().arsivKlasorSecimSiralama, 'olusturma');
});

test('unavailable browser storage does not prevent sorting', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('Storage blocked'); } });
  t.after(() => original ? Object.defineProperty(globalThis, 'localStorage', original) : delete globalThis.localStorage);
  const a = app();
  assert.equal(a.arsivKlasorSecimSiralama, 'olusturma');
  assert.doesNotThrow(() => a.arsivKlasorSecimSiralamasiniDegistir('ad'));
  assert.equal(a.arsivKlasorSecimSiralama, 'ad');
});

for (const [type, open, close, field] of [
  ['dava', 'dosyaFormunuAc', 'davaFormKapat', 'islemGorenDava'],
  ['icra', 'icraFormunuAc', 'icraFormKapat', 'islemGorenIcra'],
  ['arabuluculuk', 'arabuluculukFormAc', 'arabuluculukFormKapat', 'islemGorenArabuluculuk']
]) {
  test(`${type}: picker changes only the draft, cancel preserves source and newly added folder is selectable`, async () => {
    const a = app(), source = { id: 1, arsivYeri: 'Masada', notlar: 'Korunacak not', finansalIslemler: [] };
    a.arsivKlasorleri = [...names]; a.arsivKlasorleriKaydetCloud = async () => true;
    a[open](source);
    const p = picker(); p.secenekler = a.getArsivKlasorSecenekleri(a[field].arsivYeri);
    p.seciliChange.subscribe(value => { a[field].arsivYeri = value; });
    p.arama = 'icra'; p.sec('İcra 2');
    assert.equal(a[field].arsivYeri, 'İcra 2');
    assert.equal(source.arsivYeri, 'Masada');
    a[close](); a[open](source);
    assert.equal(a[field].arsivYeri, 'Masada');
    a.yeniArsivKlasoru = 'Yeni Klasör';
    await a.arsivKlasoruEkle(type);
    assert.equal(a[field].arsivYeri, 'Yeni Klasör');
    assert.equal(a.getArsivKlasorSecenekleri().at(-1), 'Yeni Klasör');
    assert.equal(source.arsivYeri, 'Masada');
    assert.equal(a[field].notlar, 'Korunacak not');
  });
}
