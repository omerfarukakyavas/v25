import { Component, ElementRef, Input, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ArabuluculukTaraf, Muvekkil, MuvekkilEkKayit } from '../app.models';
import { ekIletisimTuru } from './iletisim-baglantilari';
import { IletisimBaglantisiComponent } from './iletisim-baglantisi.component';

export type EkVeriAlani = 'ekKayitlar' | 'vekilEkKayitlar';

interface EkVeriTaslagi {
  alan: EkVeriAlani;
  onceki?: MuvekkilEkKayit;
  baslik: string;
  deger: string;
  sil: boolean;
}

@Component({
  selector: 'app-arabuluculuk-taraf-karti',
  standalone: true,
  imports: [FormsModule, IletisimBaglantisiComponent],
  templateUrl: './arabuluculuk-taraf-karti.component.html',
  styleUrls: ['./arabuluculuk-taraf-karti.component.css']
})
export class ArabuluculukTarafKartiComponent {
  @Input({ required: true }) taraf!: ArabuluculukTaraf;
  @Input() tarafKarti?: Muvekkil;
  @Input() vekilKarti?: Muvekkil;
  @Input() adres = '';
  @Input({ required: true }) kaydet!: (
    taraf: ArabuluculukTaraf, alan: EkVeriAlani, kayitlar: MuvekkilEkKayit[]
  ) => Promise<boolean>;

  readonly alanlar = ['ekKayitlar', 'vekilEkKayitlar'] as const;
  readonly oneriler = ['Unvan', 'Telefon', 'E-posta'];
  readonly iletisimTuru = ekIletisimTuru;
  readonly kaydediliyor = signal(false);
  taslak: EkVeriTaslagi | null = null;
  hata = '';

  @ViewChild('ekForm')
  set ekForm(form: ElementRef<HTMLFormElement> | undefined) {
    if (form) requestAnimationFrame(() => form.nativeElement.scrollIntoView({ block: 'nearest' }));
  }

  formAc(alan: EkVeriAlani, onceki?: MuvekkilEkKayit, sil = false) {
    this.hata = '';
    this.taslak = { alan, onceki, sil, baslik: onceki?.baslik ?? '', deger: onceki?.deger ?? '' };
  }

  async onayla() {
    const form = this.taslak;
    if (!form || this.kaydediliyor()) return;
    const { alan, onceki, sil } = form;
    const baslik = form.baslik.trim();
    const deger = form.deger.trim();
    if (!sil && (!baslik || !deger)) {
      this.hata = 'Başlık ve değer alanlarını doldurun.';
      return;
    }

    const kayitlar = [...(this.taraf[alan] || [])];
    if (onceki) {
      const index = kayitlar.findIndex(k => k.id === onceki.id);
      // The file may have been refreshed while the form was open.
      if (index < 0 || kayitlar[index].baslik !== onceki.baslik || kayitlar[index].deger !== onceki.deger) {
        this.hata = 'Bu bilgi başka bir işlemde değişti. İptal edip güncel kaydı açın.';
        return;
      }
      if (sil) kayitlar.splice(index, 1);
      else kayitlar[index] = { ...onceki, baslik, deger };
    } else {
      const id = kayitlar.reduce((sonraki, k) => Math.max(sonraki, k.id + 1), Date.now());
      kayitlar.push({ id, baslik, deger });
    }

    this.hata = '';
    this.kaydediliyor.set(true);
    try {
      if (await this.kaydet(this.taraf, alan, kayitlar)) this.taslak = null;
      else this.hata = 'Bilgi kaydedilemedi. Lütfen tekrar deneyin.';
    } finally {
      this.kaydediliyor.set(false);
    }
  }
}
