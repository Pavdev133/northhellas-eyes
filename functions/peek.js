// temp: create one flag counter for the new camera + probe the stream URLs (removed again)
let done = null;
export async function onRequest() {
  if (!done) {
    done = (async () => {
      const lines = [];
      const body = new URLSearchParams({ lastoption: '', registeremail: '', recaptcharesponse: '', map: '0', max: '12', size: 's', columns: '4', viewers: '0', customlabel: '', bg: '111D3A', text: 'F2F5FB', border: '111D3A', labels: 'on', pageviews: '1', percent: '0', newsize: 'm', useremail: '', Skip: 'Skip' });
      try {
        const r = await fetch('https://s01.flagcounter.com/flagcounter.cgi', { method: 'POST', body, headers: { 'content-type': 'application/x-www-form-urlencoded', 'Referer': 'https://flagcounter.com/', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36' } });
        const m = (await r.text()).match(/count2\/(\w+)\/(\S*?)["'\[]/);
        lines.push('FC = ' + (m ? m[1] + ' ' + m[2] : 'FAIL ' + r.status));
      } catch (e) { lines.push('FC error ' + e); }
      for (const u of ['https://mediawp.alphastream.eu/litoxoro/litoxoro/playlist.m3u8', 'https://mediawp.alphastream.eu:1936/litoxoro/litoxoro/playlist.m3u8']) {
        try {
          const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0', 'Origin': 'https://northellaseyes.gr' } });
          lines.push(u + ' -> ' + r.status + ' acao=' + r.headers.get('access-control-allow-origin') + '\n' + (await r.text()).slice(0, 300));
        } catch (e) { lines.push(u + ' error ' + e); }
      }
      return lines.join('\n\n');
    })();
  }
  return new Response(await done, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
