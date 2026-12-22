import { ChangeDetectionStrategy, Component, Input, OnChanges, OnDestroy, signal } from '@angular/core';
import { epostaBaglantisi, uluslararasiTelefon } from './iletisim-baglantilari';

interface IletisimSatiri {
  tur: 'telefon' | 'eposta';
  metin: string;
  href: string | null;
  arama?: string;
  eylem: string;
}

@Component({
  selector: 'app-iletisim-baglantisi',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (satir of satirlar; track satir.tur) {
      <div class="satir">
        @if (satir.href) {
          <a class="adres" [class.whatsapp]="satir.arama" [href]="satir.href" (click)="$event.stopPropagation()"
             [attr.target]="satir.arama ? '_blank' : null" rel="noopener noreferrer"
             [title]="satir.eylem" [attr.aria-label]="satir.eylem + ': ' + satir.metin">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              @if (satir.tur === 'eposta') {
                <rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>
              } @else {
                @if (satir.arama) {
                  <path d="M4 17a10 10 0 1 1 4 4l-6 1.5Z"/>
                }
                <path d="M8 7h2l1 3-1.5 1.5a9 9 0 0 0 3 3L14 13l3 1v2c0 1-1 1.5-2 1.5A11 11 0 0 1 6.5 9C6.5 8 7 7 8 7Z"
                      [attr.transform]="satir.arama ? null : 'translate(-7 -7) scale(1.6)'"/>
              }
            </svg>
            <span>{{ satir.metin }}</span>
          </a>
        } @else {
          <span>{{ satir.metin }}</span>
        }
        @if (satir.arama) {
          <a class="simge" [href]="satir.arama" (click)="$event.stopPropagation()" title="Telefonla ara" [attr.aria-label]="'Telefonla ara: ' + satir.metin">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h5l2 5-3 3a15 15 0 0 0 5 5l3-3 5 2v5a2 2 0 0 1-2 2A19 19 0 0 1 2 5a2 2 0 0 1 2-2Z"/></svg>
          </a>
        }
        <button class="simge" type="button" (click)="$event.stopPropagation(); kopyala(satir)"
                [title]="satir.tur === 'telefon' ? 'Numarayı kopyala' : 'E-posta adresini kopyala'"
                [attr.aria-label]="'Kopyala: ' + satir.metin">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            @if (kopya() === satir.tur) {
              <path stroke="#047857" d="m4 12 5 5L20 6"/>
            } @else {
              <rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1"/>
            }
          </svg>
        </button>
      </div>
    } @empty { - }
    <span role="status" [class.sr-only]="kopya() !== 'hata'">
      @if (kopya() === 'hata') { Kopyalanamadı. Metni seçerek kopyalayabilirsiniz. }
      @else if (kopya()) { Kopyalandı. }
    </span>
  `,
  styles: [`
    :host { display: block; min-width: 0; font-size: .875rem; line-height: 1.35; white-space: normal; }
    .satir, .adres, .simge { display: flex; align-items: center; gap: .25rem; }
    .satir + .satir { margin-top: .2rem; }
    .adres, .satir > span { min-width: 0; overflow-wrap: anywhere; }
    .adres { color: #1d4ed8; gap: .4rem; min-height: 2rem; font-weight: 600; }
    .adres span { min-width: 0; text-decoration: underline; text-underline-offset: 3px; text-decoration-color: color-mix(in srgb, currentColor 40%, transparent); }
    .adres:hover span { text-decoration-color: currentColor; }
    .whatsapp { color: #047857; }
    svg { flex: none; width: 1rem; height: 1rem; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
    .simge { flex: none; justify-content: center; width: 2rem; height: 2rem; padding: 0; border-radius: .5rem; color: #475569; cursor: pointer; }
    .simge:hover, .simge:focus-visible { color: #1d4ed8; background: #dbeafe; }
    a:focus-visible, button:focus-visible { outline: 2px solid #2563eb; outline-offset: 1px; }
    [role=status] { font-size: .75rem; color: #9f1239; }
    @media (pointer: coarse) { .simge { width: 2.5rem; height: 2.5rem; } .adres { min-height: 2.5rem; } }
  `]
})
export class IletisimBaglantisiComponent implements OnChanges, OnDestroy {
  @Input() telefon?: string | null;
  @Input() eposta?: string | null;

  satirlar: IletisimSatiri[] = [];
  readonly kopya = signal<IletisimSatiri['tur'] | 'hata' | null>(null);
  private zamanlayici?: ReturnType<typeof setTimeout>;

  ngOnChanges() {
    this.satirlar = [];
    this.kopya.set(null);
    const telefon = this.telefon?.trim();
    const eposta = this.eposta?.trim();
    if (telefon && telefon !== '-') {
      const numara = uluslararasiTelefon(telefon);
      const tel = numara ? 'tel:+' + numara : null;
      const whatsapp = numara && (!numara.startsWith('90') || numara.startsWith('905'));
      this.satirlar.push({
        tur: 'telefon', metin: telefon,
        href: whatsapp ? 'https://wa.me/' + numara : tel,
        arama: whatsapp && tel ? tel : undefined,
        eylem: whatsapp ? 'WhatsApp ile mesaj yaz' : 'Telefonla ara'
      });
    }
    if (eposta && eposta !== '-') {
      this.satirlar.push({ tur: 'eposta', metin: eposta, href: epostaBaglantisi(eposta), eylem: 'E-posta yaz' });
    }
  }

  async kopyala(satir: IletisimSatiri) {
    try {
      await navigator.clipboard.writeText(satir.metin);
      this.kopya.set(satir.tur);
    } catch {
      this.kopya.set('hata');
    }
    clearTimeout(this.zamanlayici);
    this.zamanlayici = setTimeout(() => this.kopya.set(null), 3000);
  }

  ngOnDestroy() {
    clearTimeout(this.zamanlayici);
  }
}
