/**
 * Route API proxy d'images — résout le problème CORS Wikimedia
 * URL : /api/img?url=https://upload.wikimedia.org/...
 * 
 * Le navigateur appelle TON serveur Vercel → Vercel fetch Wikimedia
 * → plus de restriction CORS
 */

export default async function handler(req, res) {
  const { url } = req.query;

  if (!url) {
    return res.status(400).json({ error: 'URL manquante' });
  }

  // Sécurité : n'autoriser que Wikimedia
  if (!url.startsWith('https://upload.wikimedia.org/') && 
      !url.startsWith('https://commons.wikimedia.org/')) {
    return res.status(403).json({ error: 'Domaine non autorisé' });
  }

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; Historia/1.0; https://historia.vercel.app)',
        'Accept': 'image/webp,image/jpeg,image/*',
        'Referer': 'https://en.wikipedia.org/',
      },
    });

    if (!response.ok) {
      return res.status(response.status).json({ error: 'Image non disponible' });
    }

    const buffer = await response.arrayBuffer();
    const contentType = response.headers.get('content-type') || 'image/jpeg';

    // Cache 7 jours côté navigateur, 30 jours CDN Vercel
    res.setHeader('Cache-Control', 'public, max-age=604800, s-maxage=2592000');
    res.setHeader('Content-Type', contentType);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.send(Buffer.from(buffer));

  } catch (error) {
    res.status(500).json({ error: 'Erreur proxy' });
  }
}
