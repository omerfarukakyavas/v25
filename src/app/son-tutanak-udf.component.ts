import { ChangeDetectorRef, Component, inject, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ArabuluculukDosyasi, UdfArabulucu } from '../app.models';
import {
  tutanakAlanlari, TutanakAlanlari, tutanakEngeli, tutanakProfili, tutanakTaraflari, tutanakXml
} from './son-tutanak-udf';

@Component({
  selector: 'app-son-tutanak-udf',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './son-tutanak-udf.component.html',
  styles: [`
    label { display: grid; gap: .3rem; min-width: 0; font-size: .78rem; font-weight: 600; color: #334155; }
    input:not([type=checkbox]), textarea, select {
      width: 100%; min-width: 0; border: 1px solid #b9c9de; border-radius: .5rem; padding: .55rem .65rem;
      background: white; color: #0f172a; font-size: .875rem; font-weight: 400;
    }
    .kisa-yol { color: #075985; font-size: .78rem; font-weight: 700; text-decoration: underline; text-underline-offset: .16rem; }
    .kisa-yol:hover { color: #0c4a6e; }
    summary { cursor: pointer; color: #0f172a; font-size: .875rem; font-weight: 700; }
  `]
})
export class SonTutanakUdfComponent implements OnChanges {
  @Input({ required: true }) dosya!: ArabuluculukDosyasi;
  @Input() profil?: UdfArabulucu;
  @Input() kullaniciAdi = '';
  @Input({ required: true }) yerTutucular!: (d: ArabuluculukDosyasi) => TutanakAlanlari;
  @Input({ required: true }) kaydet!: (p: UdfArabulucu) => Promise<void>;
  @Input({ required: true }) indir!: (d: ArabuluculukDosyasi, xml: string, ad: string) => void;

  private readonly cdr = inject(ChangeDetectorRef);
  private sablon = '';
  readonly taraflar = tutanakTaraflari;
  alanlar?: TutanakAlanlari;
  cikti?: ReturnType<typeof tutanakXml>;
  engel = '';
  hata = '';
  profilMesaji = '';
  kaydediliyor = false;
  yukleniyor = false;
  anlasmaOnayi = false;

  ngOnChanges(changes: SimpleChanges) {
    if (changes['dosya']) {
      this.engel = tutanakEngeli(this.dosya);
      this.kapat();
    }
  }

  kapat() {
    this.alanlar = undefined;
    this.degisti();
    this.anlasmaOnayi = false;
    this.profilMesaji = '';
  }

  degisti() {
    this.cikti = undefined;
    this.hata = '';
  }

  async hazirla() {
    if (this.engel || this.yukleniyor) return;
    this.hata = '';
    this.yukleniyor = true;
    const dosya = this.dosya;
    try {
      if (!this.sablon) {
        const yanit = await fetch('assets/templates/son-tutanak-anlasma.xml', { cache: 'no-cache' });
        if (!yanit.ok) throw new Error();
        const xml = await yanit.text();
        if (new DOMParser().parseFromString(xml, 'application/xml').documentElement.nodeName !== 'template') throw new Error();
        this.sablon = xml;
      }
      if (dosya !== this.dosya) return;
      this.alanlar = tutanakAlanlari(dosya, this.yerTutucular(dosya), this.profil || {
        adSoyad: this.kullaniciAdi, sicilNo: '', adres: ''
      });
    } catch {
      if (dosya === this.dosya) this.hata = 'Tutanak hazırlanamadı. Bağlantınızı kontrol edip yeniden deneyin.';
    } finally {
      this.yukleniyor = false;
      this.cdr.markForCheck();
    }
  }

  async profilKaydet() {
    const alanlar = this.alanlar;
    if (!alanlar || this.kaydediliyor) return;
    const profil = tutanakProfili(alanlar);
    if (!profil.adSoyad || !profil.sicilNo || !profil.adres) {
      this.profilMesaji = 'Önce ad, sicil numarası ve adresi tamamlayın.';
      return;
    }
    this.kaydediliyor = true;
    this.profilMesaji = '';
    try {
      await this.kaydet(profil);
      if (alanlar === this.alanlar) this.profilMesaji = 'Arabulucu bilgileriniz hesabınıza kaydedildi.';
    } catch {
      if (alanlar === this.alanlar) this.profilMesaji = 'Profil kaydedilemedi. Kaydetmeden de tutanağı hazırlayabilirsiniz.';
    } finally {
      this.kaydediliyor = false;
      this.cdr.markForCheck();
    }
  }

  onizle() {
    if (!this.alanlar) return;
    this.degisti();
    try {
      const engel = tutanakEngeli(this.dosya);
      if (engel) throw new Error(engel);
      if (!this.dosya.sonuc && !this.anlasmaOnayi) throw new Error('Anlaşma sağlandığını onaylayın.');
      this.cikti = tutanakXml(this.sablon, this.alanlar);
    } catch (e) {
      this.hata = e instanceof Error ? e.message : 'Tutanak oluşturulamadı.';
    }
  }

  dosyayiIndir() {
    if (!this.cikti) return;
    try {
      this.indir(this.dosya, this.cikti.xml, this.cikti.ad);
    } catch (e) {
      this.hata = e instanceof Error ? e.message : 'UDF indirilemedi.';
    }
  }
}
