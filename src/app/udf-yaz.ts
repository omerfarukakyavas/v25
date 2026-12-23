export async function udfDuzeniYukle() {
  const yanit = await fetch('assets/templates/son-tutanak-anlasma.xml', { cache: 'no-cache' });
  if (!yanit.ok) throw new Error('UDF şablonu yüklenemedi.');
  const xml = await yanit.text();
  if (new DOMParser().parseFromString(xml, 'application/xml').documentElement.nodeName !== 'template') {
    throw new Error('UDF şablonu okunamadı.');
  }
  return xml;
}

// Keep the native page settings, title images, header and footer. User text belongs
// only in the CDATA pool; UYAP references its UTF-16 ranges from each styled run.
export function udfYaz(sablon: string, metin: string) {
  const xml = sablon.replace(/\r\n?/g, '\n');
  const bas = xml.indexOf('</header>') + '</header>'.length;
  const son = xml.indexOf('<footer ');
  const icerik = /<content><!\[CDATA\[[\s\S]*?\]\]><\/content>/;
  const resimler = xml.match(/<image [^>]+\/>/g);
  if (!icerik.test(xml) || bas < 10 || son < bas || resimler?.length !== 2) throw new Error('UDF şablonu okunamadı.');
  if (!xml.slice(0, bas).includes('startOffset="0" length="1"')) throw new Error('UDF biçim bilgisi tutarsız.');
  const duz = metin.replace(/\r\n?/g, '\n').trim().replace(/\n{3,}/g, '\n\n');
  if (duz.includes(']]>') || duz.length > 200000) throw new Error('UDF metnini kontrol edin. En çok 200.000 karakter kullanılabilir.');
  let havuz = '\n';
  const aralik = (s: string) => {
    const offset = havuz.length;
    havuz += s;
    return 'startOffset="' + offset + '" length="' + s.length + '"';
  };
  const stil = (s: string, ozellik = '') => '<content resolver="hvl-default" ' + ozellik + ' ' + aralik(s) + ' />';
  const konum = /startOffset="\d+" length="\d+"/;
  const resim = (i: number) => resimler[i].replace(konum, aralik('¸'));
  const kalin = 'bold="true"';
  const govde = duz.split('\n').map((satir, i) => {
    let bicim = '';
    let icerik: string;
    if (i === 0) {
      bicim = ' Alignment="1"';
      icerik = resim(0) + stil(satir, kalin + ' underline="true"') + resim(1);
    } else if (i === 1 && satir) {
      bicim = ' Alignment="1"';
      icerik = stil(satir, kalin);
    } else if (!satir) {
      icerik = '';
    } else if (/^(ARABULUCU$|TARAF \d+ |ANLAŞMA ŞARTLARI$|SONUÇ\s*:)/.test(satir)) {
      icerik = stil(satir, kalin + ' underline="true"');
    } else if (satir.endsWith('  (İmza)') && satir.includes(':')) {
      bicim = ' SpaceBelow="6.0"';
      const j = satir.indexOf(':') + 1;
      icerik = stil(satir.slice(0, j), kalin) + stil(satir.slice(j, -8)) + stil('  (İmza)', 'italic="true"');
    } else {
      const j = satir.indexOf(':') + 1;
      if (j && j < 70 && !/[:/]/.test(satir[j])) {
        icerik = stil(satir.slice(0, j), kalin) + (j < satir.length ? stil(satir.slice(j)) : '');
      } else {
        bicim = ' Alignment="3"';
        icerik = stil(satir);
      }
    }
    return '<paragraph' + bicim + '>' + icerik + stil('\n') + '</paragraph>';
  }).join('');
  const alt = xml.slice(son).replace(konum, aralik('\n'));
  const sonuc = xml.slice(0, bas) + govde + alt;
  return { xml: sonuc.replace(icerik, () => '<content><![CDATA[' + havuz + '\n]]></content>'), metin: duz };
}
