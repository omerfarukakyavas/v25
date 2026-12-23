// Isolated UI fixture. This entry is excluded from normal builds and never initializes Firebase.
import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from '../src/app/app.component';
import type { ArabuluculukDosyasi, DavaDosyasi, Muvekkil, OfisGorevi } from '../src/app.models';
import type { User } from 'firebase/auth';
import type { TarifeSatiri } from '../src/app/arabuluculuk-tarife';

AppComponent.prototype.ngOnInit = function () {
  this.authInitialized = true;
  this.user = { uid: 'offline-ui-test', email: 'yerel-test@example.invalid' } as User;
  this.aktifSayfa = 'davalar';
  this.davalar = [{
    id: 1001, dosyaTuru: 'sorusturma', mahkeme: 'Örnek Cumhuriyet Başsavcılığı',
    dosyaNo: 'SORUŞTURMA: 2026/123', dosyaNumaralari: [{ tur: 'SORUŞTURMA', no: '2026/123' }],
    muvekkil: 'Çağrı Şen (Örnek)', karsiTaraf: 'Şikâyetçi: Ece Işık (Örnek)', konu: 'Yalnızca arayüz testi', durum: 'Derdest',
    cezaTaraflari: [
      { id: 1, isim: 'Çağrı Şen (Örnek)', rol: 'Şüpheli', muvekkilMi: true },
      { id: 2, isim: 'Ece Işık (Örnek)', rol: 'Şikâyetçi', muvekkilMi: false }
    ], finansalIslemler: [], evraklar: [], takipTarihi: '2026-09-07'
  }];
  document.title = 'YEREL TEST - Ceza ve Soruşturma';
  if (new URLSearchParams(location.search).has('evrak')) {
    this.aktifSayfa = 'ajanda';
    const tarih = this.gunBazliIsoTarih(new Date());
    this.davalar[0].evraklar = [
      { id: 20, isim: 'Örnek ara karar', url: 'https://example.invalid/karar', tarih: '',
        gorevler: [{ id: 30, metin: 'Müvekkilden bilgi iste' }, { id: 31, metin: 'İstinaf dilekçesini hazırla', tarih }],
        ekler: [{ id: 21, isim: 'Örnek bilirkişi raporu', url: 'https://example.invalid/rapor', tarih: '', sonEylemTarihi: tarih,
          gorevler: [{ id: 32, metin: 'Rapora itirazları incele' }] }]
      }
    ];
    document.title = 'YEREL TEST - Evrak Görevleri';
  }
  if (new URLSearchParams(location.search).has('iletisim')) {
    this.muvekkiller = [
      { id: 1, tip: 'Müvekkil', adSoyad: 'Çağrı Şen (Örnek)', telefon: '0500 000 00 01', eposta: 'cagri@example.invalid', tcKimlik: '', adres: '', bankaBilgileri: '' },
      { id: 2, tip: 'Diğer', adSoyad: 'Av. Ece Işık (Örnek)', telefon: '0500 000 00 02', eposta: 'ece@example.invalid', tcKimlik: '', adres: '', bankaBilgileri: '' },
      { id: 3, tip: 'Şirketler', adSoyad: 'Örnek Şirket A.Ş.', telefon: '0 (212) 000 00 03', eposta: 'iletisim+ornek@example.invalid', tcKimlik: '', adres: '', bankaBilgileri: '',
        yetkililer: [{ id: 1, adSoyad: 'Örnek Yetkili', pozisyon: 'Müdür', telefon: '+90 500 000 00 04', eposta: 'yetkili@example.invalid' }],
        ekKayitlar: [{ id: 1, baslik: 'Ek telefon', deger: '0500 000 00 05' }] }
    ];
    this.arabuluculukDosyalar = [{
      id: 2001, buroNo: '2026/12', arabuluculukNo: '2026/345', buro: 'Örnek Büro', basvuruTuru: 'İhtiyari', uyusmazlikTuru: 'Ticari', durum: 'Müzakere',
      taraflar: [
        { id: 1, tip: 'Başvurucu', isim: 'Çağrı Şen (Örnek)', muvekkilId: 1, telefon: '0500 000 00 09', vekilMuvekkilId: 2, vekil: 'Av. Ece Işık (Örnek)' },
        { id: 2, tip: 'Diğer Taraf', isim: 'Örnek Şirket A.Ş.' }
      ], finansalIslemler: [], evraklar: [], iletisimNotlari: []
    }];
    this.seciliArabuluculuk = this.arabuluculukDosyalar[0];
    this.aktifSayfa = 'arabuluculukDetay';
    this.aktifDetaySekmesi = 'iletisimNotlari';
    document.title = 'YEREL TEST - İletişim Kişileri';
  }
  if (new URLSearchParams(location.search).has('takvim')) {
    const tarih = this.gunBazliIsoTarih(new Date());
    this.aktifSayfa = 'dashboard';
    this.davalar.push({
      id: 1002, dosyaTuru: 'hukuk', mahkeme: 'Örnek Hukuk Mahkemesi', dosyaNo: '2026/456', muvekkil: 'Deniz (Örnek)', karsiTaraf: 'Örnek Şirket', konu: 'Örnek duruşma', durum: 'Derdest', durusmaTarihi: tarih, durusmaSaati: '09:30',
      evraklar: [{ id: 41, isim: 'Örnek ara karar', url: '', tarih, sonEylemTarihi: tarih, gorevler: [{ id: 42, metin: 'Belgeleri hazırla', tarih }] }]
    });
    this.arabuluculukDosyalar = [{
      id: 2001, buroNo: '2026/12', arabuluculukNo: '2026/345', buro: 'Örnek Büro', basvuruTuru: 'İhtiyari', uyusmazlikTuru: 'Ticari', durum: 'Müzakere',
      taraflar: [{ id: 1, tip: 'Başvurucu', isim: 'Örnek Başvurucu' }, { id: 2, tip: 'Diğer Taraf', isim: 'Örnek Şirket' }], toplantiTarihi: tarih, toplantiSaati: '14:00'
    }];
    this.ofisGorevleri = [{ id: 301, baslik: 'Örnek ofis görevi', tarih, saat: '16:30', oncelik: 'Normal', kayitTarihi: new Date().toISOString() }];
    this.icralar = [{ id: 3001, icraDairesi: 'Örnek İcra Dairesi', dosyaNo: '2026/789', muvekkil: 'Örnek Alacaklı', alacakli: 'Örnek Alacaklı', borclu: 'Örnek Borçlu', durum: 'Açık', takipTipi: 'İlamlı', takipTarihi: tarih }];
    document.title = 'YEREL TEST - Genel Özet Takvimi';
  }
  if (new URLSearchParams(location.search).has('muhasebe')) {
    this.aktifSayfa = 'muhasebe';
    this.davalar[0].vekaletUcreti = 10000;
    this.icralar = [{ id: 3001, icraDairesi: 'Örnek İcra Dairesi', dosyaNo: '2026/789', muvekkil: 'Örnek Alacaklı', alacakli: 'Örnek Alacaklı', borclu: 'Örnek Borçlu', durum: 'Açık', takipTarihi: '2026-12-09', vekaletUcreti: 5000 }];
    this.arabuluculukDosyalar = [{ id: 2001, buroNo: '2026/12', arabuluculukNo: '2026/345', buro: 'Örnek Büro', basvuruTuru: 'İhtiyari', uyusmazlikTuru: 'Ticari', durum: 'Müzakere',
      taraflar: [{ id: 1, tip: 'Başvurucu', isim: 'Örnek Başvurucu' }, { id: 2, tip: 'Diğer Taraf', isim: 'Örnek Şirket' }], vekaletUcreti: 12000, hizmetUcretiStopajli: true }];
    document.title = 'YEREL TEST - Alacak Takibi';
  }
  const tarifeTesti = new URLSearchParams(location.search).has('tarife');
  if (tarifeTesti || new URLSearchParams(location.search).has('arabuluculuk-tarih')) {
    this.muvekkiller = [{ id: 1, adSoyad: 'Örnek Başvurucu', tip: 'Müvekkil' }] as Muvekkil[];
    this.arabuluculukDosyalar = [{
      id: 2001, buroNo: '2026/12', arabuluculukNo: '2026/345', buro: 'Örnek Büro',
      basvuruTuru: 'Dava Şartı', uyusmazlikTuru: 'Ticari', durum: 'Müzakere', muvekkilId: 1,
      buroyaBasvuruTarihi: '2026-11-30', arabulucuGorevlendirmeTarihi: '2026-12-01', tutanakDuzenlemeTarihi: '',
      toplantiTarihi: '2026-12-15', toplantiSaati: '14:00',
      taraflar: [{ id: 1, tip: 'Başvurucu', isim: 'Örnek Başvurucu' }, { id: 2, tip: 'Diğer Taraf', isim: 'Örnek Şirket' }],
      finansalIslemler: [], evraklar: []
    }];
    this.seciliArabuluculuk = this.arabuluculukDosyalar[0];
    this.aktifSayfa = 'arabuluculukDetay';
    if (tarifeTesti) {
      this.muvekkiller.push({ id: 2, adSoyad: 'T.C. Adalet Bakanlığı', tip: 'Şirketler', tcKimlik: '', telefon: '', eposta: '', adres: '', bankaBilgileri: '' });
      this.seciliArabuluculuk.muvekkilId = 2;
      this.seciliArabuluculuk.tutanakDuzenlemeTarihi = '2026-12-15';
      this.tarifeDurumu = 'hazir';
      Object.assign(this, {
        arabuluculukTarifesiniKaydet: async (anahtar: string, satirlar: TarifeSatiri[]) => {
          this.arabuluculukTarifeleri = { ...this.arabuluculukTarifeleri, [anahtar]: satirlar };
        }
      });
    }
    this.arabuluculukFormAc(this.seciliArabuluculuk);
    document.title = tarifeTesti ? 'YEREL TEST - Tarife' : 'YEREL TEST - Ortak Arabuluculuk Tarihi';
  }
  if (new URLSearchParams(location.search).has('udf')) {
    const sablonlar = new Map<string, string>();
    this.udfDepo.oku = async tur => sablonlar.get(tur) ?? null;
    this.udfDepo.kaydet = async (tur, metin) => {
      if (metin === null) sablonlar.delete(tur);
      else sablonlar.set(tur, metin);
    };
    this.arabuluculukDosyalar = [{
      id: 2003, buroNo: '2026/12', arabuluculukNo: '2026/345', buro: 'Örnek İlçe',
      basvuruTuru: 'Dava Şartı', uyusmazlikTuru: 'Ticari', durum: 'İmza', sonuc: 'Anlaşma',
      basvuruKonusu: 'Örnek mal teslimi', anlasmaSartlari: 'Teslim tarihi ve ödeme planı',
      buroyaBasvuruTarihi: '2026-11-30', tutanakDuzenlemeTarihi: '2026-12-15',
      toplantiTarihi: '2026-12-15', toplantiYontemi: 'Telekonferans',
      taraflar: [
        { id: 1, tip: 'Diğer Taraf', isim: 'Örnek Şirket A.Ş.', vekil: 'Av. Örnek Vekil', vekilTelefon: '0500 000 00 01' },
        { id: 2, tip: 'Başvurucu', isim: 'Örnek Başvurucu', eposta: 'ornek@example.invalid' }
      ], finansalIslemler: [], evraklar: []
    }];
    this.seciliArabuluculuk = this.arabuluculukDosyalar[0];
    if (new URLSearchParams(location.search).get('udf') === 'anlasamama') {
      this.seciliArabuluculuk.sonuc = 'Anlaşamama';
      this.seciliArabuluculuk.taraflar.push({ id: 3, tip: 'Diğer Taraf', isim: 'İkinci Örnek Şirket' });
    }
    this.aktifSayfa = 'arabuluculukDetay';
    this.aktifDetaySekmesi = 'evraklar';
    this.kullaniciAyarlari.udfArabulucu = { adSoyad: 'Örnek Arabulucu', sicilNo: '00000', adres: 'Örnek Mahallesi' };
    Object.assign(this, { udfProfilKaydet: async (p: typeof this.kullaniciAyarlari.udfArabulucu) => {
      this.kullaniciAyarlari.udfArabulucu = p;
    } });
    document.title = 'YEREL TEST - Son Tutanak UDF';
  }
  if (new URLSearchParams(location.search).has('klasorler')) {
    this.aktifSayfa = 'klasorler';
    this.solMenuDarMi = true;
    this.arsivKlasorleri = ['Karışık Klasör', 'Boş Klasör'];
    this.davalar[0].arsivYeri = 'Karışık Klasör';
    this.davalar.push({ id: 1002, dosyaTuru: 'hukuk', mahkeme: 'Örnek Hukuk Mahkemesi', dosyaNo: '2026/456',
      dosyaNumaralari: [{ tur: 'ESAS', no: '2026/456' }, { tur: 'KARAR', no: '2026/789' }],
      muvekkil: 'Deniz Öztürk (Örnek)', karsiTaraf: 'Örnek Şirket', konu: 'Alacak', durum: 'Kapalı', arsivYeri: 'Karışık Klasör' });
    this.icralar = [{ id: 1001, icraDairesi: 'Örnek İcra Dairesi', dosyaNo: '2026/55', durum: 'Açık',
      muvekkil: 'Örnek Alacaklı', takipTarihi: '2026-12-09',
      alacakli: 'Örnek Alacaklı', borclu: 'Örnek Borçlu', arsivYeri: 'Karışık Klasör' }];
    this.arabuluculukDosyalar = [{ id: 1001, buroNo: '2026/66', arabuluculukNo: '2026/77', buro: 'Örnek Büro',
      basvuruTuru: 'İhtiyari', uyusmazlikTuru: 'Ticari', durum: 'Müzakere', arsivYeri: 'Karışık Klasör',
      taraflar: [{ id: 1, tip: 'Başvurucu', isim: 'Örnek Başvurucu' }, { id: 2, tip: 'Diğer Taraf', isim: 'Örnek Şirket' }] }];
    document.title = 'YEREL TEST - Klasör İçeriği';
  }
  if (new URLSearchParams(location.search).has('klasor-secimi')) {
    this.arsivKlasorleri = ['Masada', 'İcra 10', 'Çantada', 'Arabuluculuk 4', 'Işık', 'İcra 2'];
    this.davalar[0].arsivYeri = 'Masada';
    this.arabuluculukDosyalar = [{ id: 2001, buroNo: '2026/12', arabuluculukNo: '2026/345', buro: 'Örnek Büro', muvekkilId: 1,
      basvuruTuru: 'İhtiyari', uyusmazlikTuru: 'Ticari', durum: 'Müzakere', arsivYeri: 'Masada',
      taraflar: [{ id: 1, tip: 'Başvurucu', isim: 'Örnek Başvurucu' }, { id: 2, tip: 'Diğer Taraf', isim: 'Örnek Şirket' }] }];
    this.icralar = [{ id: 3001, icraDairesi: 'Örnek İcra Dairesi', dosyaNo: '2026/789', muvekkilId: 1,
      muvekkil: 'Örnek Alacaklı', alacakli: 'Örnek Alacaklı', borclu: 'Örnek Borçlu', durum: 'Aktif',
      muvekkilRolu: 'Alacaklı', takipTipi: 'İlamsız', takipTarihi: '2026-12-10', arsivYeri: 'Masada' }];
    this.seciliArabuluculuk = this.arabuluculukDosyalar[0];
    this.aktifSayfa = 'arabuluculukDetay';
    const tur = new URLSearchParams(location.search).get('klasor-secimi');
    if (tur === 'dava') this.dosyaFormunuAc(this.davalar[0]);
    else if (tur === 'icra') this.icraFormunuAc(this.icralar[0]);
    else this.arabuluculukFormAc(this.seciliArabuluculuk);
    document.title = 'YEREL TEST - Klasör Seçimi';
  }
  const banner = document.createElement('div');
  banner.textContent = 'YEREL TEST: Örnek veriler. Firebase bağlantısı yok. Sayfa yenilenince sıfırlanır.';
  Object.assign(banner.style, { position: 'fixed', bottom: '0', left: '0', right: '0', zIndex: '99999', background: '#fef3c7', color: '#111827', padding: '6px', textAlign: 'center', fontSize: '12px' });
  document.body.appendChild(banner);
};
AppComponent.prototype.davaKaydetCloud = async function (dosya: DavaDosyasi) {
  const copy = structuredClone(dosya);
  this.davalar = [...this.davalar.filter(d => d.id !== copy.id), copy];
  if (this.seciliDava?.id === copy.id) this.seciliDava = copy;
  return true;
};
const tailwind = document.createElement('script');
AppComponent.prototype.alacakTakibiniKaydetCloud = async function () {
  // The component applies the confirmed update locally; this fixture never writes to Firebase.
};
AppComponent.prototype.ofisGoreviKaydetCloud = async function (gorev: OfisGorevi) {
  const copy = structuredClone(gorev);
  this.ofisGorevleri = [...this.ofisGorevleri.filter(g => g.id !== copy.id), copy];
  return true;
};
AppComponent.prototype.arabuluculukKaydetCloud = async function (dosya: ArabuluculukDosyasi) {
  const copy = structuredClone(dosya);
  this.arabuluculukDosyalar = [...this.arabuluculukDosyalar.filter(d => d.id !== copy.id), copy];
  if (this.seciliArabuluculuk?.id === copy.id) this.seciliArabuluculuk = copy;
  return true;
};
AppComponent.prototype.arsivKlasorleriKaydetCloud = async function () { return true; };
tailwind.src = 'https://cdn.tailwindcss.com/3.4.17';
document.head.appendChild(tailwind);
bootstrapApplication(AppComponent);
