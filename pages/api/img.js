export default async function handler(req, res) {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'URL manquante' });
  if (!url.startsWith('https://upload.wikimedia.org/')) return res.status(403).json({ error: 'Non autorisé' });

  const fileMatch = url.match(/\/([^/]+\.(?:jpg|jpeg|png|gif|svg|webp))(?:\/\d+px-[^/]+)?$/i);
  if (!fileMatch) return res.status(400).json({ error: 'Fichier invalide' });

  const fileName = fileMatch[1];

  // Tentative 1 : API Wikimedia officielle
  try {
    const apiUrl = `https://en.wikipedia.org/w/api.php?action=query&titles=File:${encodeURIComponent(fileName)}&prop=imageinfo&iiprop=url&iiurlwidth=400&format=json&origin=*`;
    const apiRes = await fetch(apiUrl, {
      headers: { 'User-Agent': 'Historia/1.0 (educational project)', 'Accept': 'application/json' }
    });
    const data = await apiRes.json();
    const pages = data?.query?.pages;
    const thumbUrl = pages ? Object.values(pages)[0]?.imageinfo?.[0]?.thumburl : null;

    if (thumbUrl) {
      const img = await fetch(thumbUrl, { headers: { 'User-Agent': 'Historia/1.0' } });
      if (img.ok) {
        const buf = await img.arrayBuffer();
        res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
        res.setHeader('Content-Type', img.headers.get('content-type') || 'image/jpeg');
        res.setHeader('Access-Control-Allow-Origin', '*');
        return res.send(Buffer.from(buf));
      }
    }
  } catch(e) {}

  // Tentative 2 : URL directe avec User-Agent Googlebot
  try {
    const img = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
        'Accept': 'image/*',
        'Referer': 'https://en.wikipedia.org/',
      }
    });
    if (img.ok) {
      const buf = await img.arrayBuffer();
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
      res.setHeader('Content-Type', img.headers.get('content-type') || 'image/jpeg');
      res.setHeader('Access-Control-Allow-Origin', '*');
      return res.send(Buffer.from(buf));
    }
    return res.status(img.status).json({ error: 'Image non disponible', status: img.status });
  } catch(e) {
    return res.status(500).json({ error: e.message });
  }
}
