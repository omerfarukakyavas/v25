// Shared application models extracted from the legacy single-file component.

export interface FinansalIslem {
  id: number;
  tarih: string;
  tur: string;
  tutar: number;
  aciklama: string;
  makbuzUrl?: string;
  makbuzStopajli?: boolean;
  portalMuvekkilIdleri?: number[];
}
export type IcraKapakKalemiKodu =
  | 'asilAlacak'
  | 'takipOncesiIslemisFaiz'
  | 'isleyenFaiz'
  | 'karsiTarafVekaletUcreti'
  | 'harclar'
  | 'dosyaMasraflari'
  | 'digerFeriler';

export interface IcraKapakHesabi {
  asilAlacak?: number;
  faizBaslangicTarihi?: string;
  hesapTarihi?: string;
  yillikFaizOrani?: number;
  takipOncesiIslemisFaiz?: number;
  karsiTarafVekaletUcreti?: number;
  harclar?: number;
  dosyaMasraflari?: number;
  digerFeriler?: number;
  muhasebeyeDahilKalemler?: IcraKapakKalemiKodu[];
}
export interface EvrakGorevi { id: number; metin: string; tarih?: string; tamamlandiMi?: boolean; tamamlanmaTarihi?: string; }
export interface EvrakBaglantisi { id: number; isim: string; url: string; tarih: string; tebligTarihi?: string; sonEylemTarihi?: string; tamamlandiMi?: boolean; tamamlanmaTarihi?: string; yaziRengi?: string; ekler?: EvrakBaglantisi[]; gorevler?: EvrakGorevi[]; sablonBolumu?: string; sablonKategori?: string; portaldaGoster?: boolean; portalMuvekkilIdleri?: number[]; }
export interface DosyaNumarasi { tur: string; no: string; }
export interface ArabuluculukTaraf {
  id: number;
  tip: 'Başvurucu' | 'Diğer Taraf';
  isim: string;
  muvekkilId?: number;
  vekilMuvekkilId?: number;
  tcVergiNo?: string;
  vergiDairesi?: string;
  adres?: string;
  il?: string;
  ilce?: string;
  acikAdres?: string;
  telefon?: string;
  eposta?: string;
  vekil?: string;
  vekilTckn?: string;
  vekilTelefon?: string;
  vekilEposta?: string;
  vekilBaroBilgisi?: string;
  ekKayitlar?: MuvekkilEkKayit[];
  vekilEkKayitlar?: MuvekkilEkKayit[];
}

export interface ArabuluculukTaksit {
  id: number;
  sira: number;
  tutar?: string;
  odemeTarihi?: string;
}

export type ArabuluculukSonucu = 'Anlaşma' | 'Anlaşamama' | 'Vazgeçme';

export interface DavaTarafKaydi {
  id: number;
  isim: string;
  muvekkilId?: number;
  tcKimlikVergiNo?: string;
  vergiDairesi?: string;
  telefon?: string;
  eposta?: string;
  adres?: string;
  il?: string;
  ilce?: string;
  acikAdres?: string;
}

export type DavaDosyaTuru = 'hukuk' | 'ceza' | 'sorusturma';
export type CezaTarafRolu = 'Şüpheli' | 'Sanık' | 'Şikâyetçi' | 'Mağdur' | 'Katılan';
export interface CezaTarafKaydi extends DavaTarafKaydi {
  rol: CezaTarafRolu | '';
  muvekkilMi: boolean;
}

export type AlacakTakipDurumu = 'normal' | 'riskli' | 'tahsilBeklenmiyor';

export interface DavaDosyasi { 
  alacakTakipDurumu?: AlacakTakipDurumu;
  dosyaTuru?: DavaDosyaTuru;
  cezaTaraflari?: CezaTarafKaydi[];
  kararTarihi?: string;
  kararTuru?: string;
  baglantiliSorusturmaId?: number;
  id: number; dosyaNo: string; dosyaNumaralari?: DosyaNumarasi[]; muvekkil: string; muvekkilId?: number; muvekkiller?: DavaTarafKaydi[]; karsiTaraf: string; mahkeme: string; eskiMahkeme?: string; eskiEsasNo?: string; konu: string; durum: string; istinafMahkemesi?: string; durusmaTarihi?: string; durusmaSaati?: string; durusmaTamamlandiMi?: boolean; durusmaTamamlanmaTarihi?: string; notlar?: string; muvekkilGorusmeNotlari?: MuvekkilGorusmeNotu[]; vekaletUcreti?: number; finansalIslemler?: FinansalIslem[]; evraklar?: EvrakBaglantisi[]; baglantiliIcraId?: number; baglantiliIcraIds?: number[]; baglantiliArabuluculukIds?: number[]; baglantiliTedbirDosyalari?: string[]; baglantiliDelilTespitiDosyalari?: string[]; baglantiliNoterlikDosyalari?: string[]; muvekkilPozisyonu?: string; arsivYeri?: string; islemGecmisi?: DosyaIslemKaydi[]; takvimGecmisi?: TakvimGecmisKaydi[]; davacilar?: DavaTarafKaydi[]; davalilar?: DavaTarafKaydi[];
  iletisimNotlari?: IletisimNotu[];
  portalMuvekkilIdleri?: number[];
  portalFinansOzetiMuvekkilIdleri?: number[];
  icraDairesi?: string; alacakli?: string; borclu?: string; takipTipi?: string; takipTarihi?: string; baglantiliDavaId?: number;
  buroNo?: string; arabuluculukNo?: string; buro?: string; basvuruTuru?: string; uyusmazlikTuru?: string; basvuruKonusu?: string; taraflar?: ArabuluculukTaraf[]; toplantiTarihi?: string; toplantiSaati?: string; toplantiTamamlandiMi?: boolean; toplantiTamamlanmaTarihi?: string; toplantiYontemi?: string;
}

export interface IcraDosyasi {
  alacakTakipDurumu?: AlacakTakipDurumu;
  id: number; icraDairesi: string; dosyaNo: string; eskiMahkeme?: string; eskiEsasNo?: string; dosyaNumaralari?: DosyaNumarasi[]; muvekkilId?: number; muvekkil: string; muvekkilRolu?: 'Alacaklı' | 'Borçlu'; alacakli: string; borclu: string; takipTipi?: string; takipTarihi: string; durum: string; baglantiliDavaId?: number; notlar?: string; vekaletUcreti?: number; finansalIslemler?: FinansalIslem[]; evraklar?: EvrakBaglantisi[]; arsivYeri?: string; islemGecmisi?: DosyaIslemKaydi[]; takvimGecmisi?: TakvimGecmisKaydi[];
  kapakHesabi?: IcraKapakHesabi;
  iletisimNotlari?: IletisimNotu[];
  portalMuvekkilIdleri?: number[];
  portalFinansOzetiMuvekkilIdleri?: number[];
  karsiTaraf?: string; mahkeme?: string; konu?: string; istinafMahkemesi?: string; durusmaTarihi?: string; durusmaSaati?: string; durusmaTamamlandiMi?: boolean; durusmaTamamlanmaTarihi?: string; baglantiliIcraId?: number; muvekkilPozisyonu?: string;
  buroNo?: string; arabuluculukNo?: string; buro?: string; basvuruTuru?: string; uyusmazlikTuru?: string; basvuruKonusu?: string; taraflar?: ArabuluculukTaraf[]; toplantiTarihi?: string; toplantiSaati?: string; toplantiTamamlandiMi?: boolean; toplantiTamamlanmaTarihi?: string; toplantiYontemi?: string;
}

export interface ArabuluculukDosyasi {
  alacakTakipDurumu?: AlacakTakipDurumu;
  id: number; buroNo: string; arabuluculukNo: string; buro: string; basvuruTuru: 'Dava Şartı' | 'İhtiyari'; uyusmazlikTuru: 'Kira' | 'İşçi İşveren' | 'Ticari' | 'Boşanma' | 'Ortaklığın Giderilmesi' | 'Tüketici'; basvuruKonusu?: string; taraflar: ArabuluculukTaraf[]; toplantiTarihi?: string; toplantiSaati?: string; toplantiTamamlandiMi?: boolean; toplantiTamamlanmaTarihi?: string; toplantiYontemi?: 'Yüzyüze' | 'Videokonferans' | 'Telekonferans'; durum: string; notlar?: string; vekaletUcreti?: number; finansalIslemler?: FinansalIslem[]; evraklar?: EvrakBaglantisi[]; muvekkilId?: number; arsivYeri?: string; eskiMahkeme?: string; eskiEsasNo?: string;
  iletisimNotlari?: IletisimNotu[];
  portalMuvekkilIdleri?: number[];
  portalFinansOzetiMuvekkilIdleri?: number[];
  islemGecmisi?: DosyaIslemKaydi[]; takvimGecmisi?: TakvimGecmisKaydi[];
  dosyaNo?: string; dosyaNumaralari?: DosyaNumarasi[]; muvekkil?: string; karsiTaraf?: string; mahkeme?: string; konu?: string; istinafMahkemesi?: string; durusmaTarihi?: string; baglantiliIcraId?: number; muvekkilPozisyonu?: string; icraDairesi?: string; alacakli?: string; borclu?: string; takipTipi?: string; takipTarihi?: string; baglantiliDavaId?: number;
}

export interface MuvekkilEkKayit { id: number; baslik: string; deger: string; }
export interface Muvekkil { id: number; tip?: 'Müvekkil' | 'Şirketler' | 'Borçlular' | 'Diğer'; _isNewDiger?: boolean; adSoyad: string; tcKimlik: string; telefon: string; eposta: string; adres: string; il?: string; ilce?: string; acikAdres?: string; bankaBilgileri: string; vergiDairesi?: string; vekaletnameUrl?: string; yetkililer?: { id: number; adSoyad: string; telefon: string; eposta?: string; pozisyon: string; }[]; ekKayitlar?: MuvekkilEkKayit[]; portalAktifMi?: boolean; portalEposta?: string; portalDavetTokeni?: string; portalDavetTarihi?: string; }

export type PortalDosyaTuru = 'dava' | 'icra' | 'arabuluculuk';

export interface PortalEvrakKaydi {
  id: string;
  isim: string;
  url: string;
  tarih?: string;
}

export interface PortalFinansOzeti {
  hizmetUcreti: number;
  tahsilEdilen: number;
  kalanUcret: number;
  masrafAvansi: number;
  masrafHarcamasi: number;
  masrafBakiyesi: number;
}

export interface PortalFinansHareketi {
  id: string;
  tarih?: string;
  tur: string;
  tutar: number;
  makbuzUrl?: string;
}

export interface PortalDosyaKaydi {
  dosyaTuru?: DavaDosyaTuru;
  id: string;
  kaynakId: number;
  tur: PortalDosyaTuru;
  baslik: string;
  altBaslik: string;
  durum: string;
  taraflar: string[];
  kurum?: string;
  konu?: string;
  sonrakiTarih?: string;
  sonrakiSaat?: string;
  sonrakiIslemEtiketi?: string;
  evraklar?: PortalEvrakKaydi[];
  finansOzeti?: PortalFinansOzeti;
  finansHareketleri?: PortalFinansHareketi[];
  guncellemeTarihi: string;
}

export interface PortalProfil {
  uid: string;
  accessId: string;
  ownerUid: string;
  muvekkilId: string;
  adSoyad: string;
  email: string;
  olusturmaTarihi: string;
}

export interface MuvekkilGorusmeNotu {
  id: number;
  tarih: string;
  saat?: string;
  yontem?: string;
  notlar: string;
  kayitTarihi?: string;
}

export interface IletisimNotu {
  id: number;
  kisi: string;
  tarih: string;
  saat?: string;
  yontem?: string;
  telefon?: string;
  eposta?: string;
  notlar: string;
  baglantiUrl?: string;
  kayitTarihi?: string;
}

export type DosyaIslemKategori = 'dosya' | 'durum' | 'takvim' | 'evrak' | 'finans' | 'gorusme';
export type TakvimGecmisiDurumu = 'Planlandı' | 'Güncellendi' | 'Gerçekleşti' | 'Ajandaya Geri Alındı' | 'Kaldırıldı';

export interface DosyaIslemKaydi {
  id: number;
  tarih: string;
  kategori: DosyaIslemKategori;
  baslik: string;
  aciklama: string;
  kullanici?: string;
}

export interface TakvimGecmisKaydi {
  id: number;
  tur: 'Duruşma' | 'Toplantı';
  durum: TakvimGecmisiDurumu;
  kayitTarihi: string;
  planlananTarih?: string;
  planlananSaat?: string;
  gerceklesmeTarihi?: string;
  aciklama?: string;
}

export type OfisGoreviOncelik = 'Normal' | 'Önemli' | 'Acil';
export type OfisGoreviBagliDosyaTuru = 'dava' | 'icra' | 'arabuluculuk';

export interface OfisGorevi {
  id: number;
  baslik: string;
  aciklama?: string;
  tarih: string;
  saat?: string;
  oncelik: OfisGoreviOncelik;
  bagliDosyaTuru?: OfisGoreviBagliDosyaTuru;
  bagliDosyaId?: number;
  bagliDosyaBaslik?: string;
  bagliDosyaTaraflar?: string;
  tamamlandiMi?: boolean;
  kayitTarihi: string;
  tamamlanmaTarihi?: string;
}

export type AjandaKaynak = 'dava' | 'icra' | 'arabuluculuk' | 'ofis';
export type AjandaTur = 'durusma' | 'toplanti' | 'takip' | 'sureliIs' | 'ofisGorevi' | 'evrakGorevi';

export interface AjandaKaydi {
  id: string;
  tarih: string;
  saat?: string;
  tur: AjandaTur;
  kaynak: AjandaKaynak;
  dosya?: DavaDosyasi | IcraDosyasi | ArabuluculukDosyasi;
  ofisGorevi?: OfisGorevi;
  baslik: string;
  altBaslik: string;
  taraflar: string;
  evrakId?: number;
  gorevId?: number;
  evrakIsmi?: string;
  anaEvrakIsmi?: string;
}

export type BildirimTur = 'success' | 'error' | 'info';

export interface UygulamaBildirimi {
  id: number;
  tur: BildirimTur;
  baslik: string;
  mesaj?: string;
  geriAlEtiketi?: string;
  geriAlKalanSaniye?: number;
}

export type MobilGorunumBoyutu = 'kucuk' | 'normal' | 'buyuk' | 'cokBuyuk';

export interface UdfArabulucu {
  adSoyad: string;
  sicilNo: string;
  adres: string;
}

export interface KullaniciAyarlari {
  udfArabulucu?: UdfArabulucu;
  logoDataUrl?: string;
  logoDosyaAdi?: string;
  logoKayitTarihi?: string;
  mobilGorunumBoyutu?: MobilGorunumBoyutu;
  solMenuDarMi?: boolean;
}

export interface IliskiDosyaKaydi {
  id: string;
  tur: 'dava' | 'icra' | 'arabuluculuk';
  baslik: string;
  altBaslik: string;
  durum: string;
  referans: string;
  dosya: DavaDosyasi | IcraDosyasi | ArabuluculukDosyasi;
}

export type SayfaTipi = 'dashboard' | 'uyapAktarim' | 'klasorler' | 'davalar' | 'icralar' | 'arabuluculuk' | 'sablonlar' | 'belgeCikti' | 'muhasebe' | 'iliskiler' | 'ajanda' | 'detay' | 'icraDetay' | 'arabuluculukDetay';
export type DetaySekmesi = 'notlar' | 'iletisimNotlari' | 'muvekkilGorusmeleri' | 'evraklar' | 'finans' | 'sureliIsler' | 'gecmis';

export interface ArabuluculukDosyasi {
  sonuc?: ArabuluculukSonucu | '';
  bakanlikTarifeYili?: number;
  buroyaBasvuruTarihi?: string;
  arabulucuGorevlendirmeTarihi?: string;
  tutanakDuzenlemeTarihi?: string;
  hizmetUcretiStopajli?: boolean;
  anlasmaSartlari?: string;
  iseGirisTarihi?: string;
  istenCikisTarihi?: string;
  odemeTarihi?: string;
  odenecekToplamTutarRakamla?: string;
  odenecekToplamTutarYaziyla?: string;
  arabulucuUcretiTutari?: string;
  arabulucuUcretiOdemeTarihi?: string;
  kidemTazminatiTutari?: string;
  kidemTazminatiOdemeTarihi?: string;
  ihbarTazminatiTutari?: string;
  ihbarTazminatiOdemeTarihi?: string;
  yillikUcretliIzinTutari?: string;
  yillikUcretliIzinOdemeTarihi?: string;
  bakiyeUcretAlacagi?: string;
  bakiyeUcretAlacagiOdemeTarihi?: string;
  primAlacagi?: string;
  primAlacagiOdemeTarihi?: string;
  iseBaslatmamaVeBostaGecenSureAlacagi?: string;
  iseBaslatmamaVeBostaGecenSureOdemeTarihi?: string;
  ekOdeme?: string;
  ekOdemeOdemeTarihi?: string;
  taksitleOdeme?: boolean;
  taksitSayisi?: number;
  taksitler?: ArabuluculukTaksit[];
  driveKlasorId?: string;
  driveKlasorUrl?: string;
  driveKlasorAdi?: string;
  driveKlasorOlusturmaTarihi?: string;
}
