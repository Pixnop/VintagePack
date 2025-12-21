import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { fileid } = req.query;

  if (!fileid || typeof fileid !== 'string') {
    return res.status(400).json({ error: 'fileid is required' });
  }

  try {
    const downloadUrl = `https://mods.vintagestory.at/download?fileid=${fileid}`;

    // Fetch with redirect following
    const response = await fetch(downloadUrl, {
      redirect: 'follow',
    });

    if (!response.ok) {
      return res.status(response.status).json({ error: 'Download failed' });
    }

    // Get filename from Content-Disposition header or URL
    const contentDisposition = response.headers.get('content-disposition');
    let filename = `mod-${fileid}.zip`;

    if (contentDisposition) {
      const match = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      if (match && match[1]) {
        filename = match[1].replace(/['"]/g, '');
      }
    }

    // Set response headers
    res.setHeader('Content-Type', response.headers.get('content-type') || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    const contentLength = response.headers.get('content-length');
    if (contentLength) {
      res.setHeader('Content-Length', contentLength);
    }

    // Stream the response
    const arrayBuffer = await response.arrayBuffer();
    res.send(Buffer.from(arrayBuffer));
  } catch (error) {
    console.error('Download proxy error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
