// Yalnızca tek bir numarayı kabul et; dahili veya ikinci bir numarayı ilkine ekleme.
export function uluslararasiTelefon(telefon: string): string | null {
  const metin = telefon.trim();
  if (!/^\+?[\d ().-]+$/.test(metin)) return null;

  const numara = metin.replace(/[ ().-]/g, '');
  const ulkeKodlu = numara.startsWith('+') || numara.startsWith('00');
  const rakamlar = numara.replace(/^(\+|00)/, '');

  if (!ulkeKodlu && /^0?[23458]\d{9}$/.test(rakamlar)) {
    return '90' + rakamlar.replace(/^0/, '');
  }
  if (rakamlar.startsWith('90')) {
    const yerel = rakamlar.slice(2).replace(/^0/, '');
    return /^[23458]\d{9}$/.test(yerel) ? '90' + yerel : null;
  }
  return ulkeKodlu && /^[1-9]\d{7,14}$/.test(rakamlar) ? rakamlar : null;
}

export function ekIletisimTuru(baslik: string, deger: string) {
  if (!deger) return null;
  if (epostaBaglantisi(deger)) return 'eposta';
  if (/\b(tel|telefon|telefonu|cep|gsm|whatsapp|mobil)\b/i.test(baslik) && uluslararasiTelefon(deger)) return 'telefon';
  return null;
}

export function epostaBaglantisi(eposta: string): string | null {
  const adres = eposta.trim();
  // Tek alıcı, ek başlık veya sorgu parametresi olmadan.
  if (!/^[\p{L}\d_+'%-]+(?:\.[\p{L}\d_+'%-]+)*@[\p{L}\d-]+(?:\.[\p{L}\d-]+)+$/u.test(adres)) return null;
  const [kullanici, alan] = adres.split('@');
  if (alan.split('.').some(parca => parca.startsWith('-') || parca.endsWith('-'))) return null;
  return 'mailto:' + encodeURIComponent(kullanici) + '@' + alan;
}
