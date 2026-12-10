// Código QR de un lugar (Sprint 3). El contenido del QR es exactamente lugar.codigo_qr
// (por ejemplo, UPIIT-3F9A1C2B); la app lo busca con api.lugares.porCodigoQR.
import { QRCodeSVG } from 'qrcode.react';

export function CodigoQR({
  valor,
  tamano = 160,
  titulo,
}: {
  valor: string;
  tamano?: number;
  titulo?: string;
}) {
  return (
    <QRCodeSVG
      className="qr-imagen"
      value={valor}
      size={tamano}
      level="Q" // tolera hasta ~25 % del código dañado o sucio (útil en papel impreso)
      marginSize={2}
      bgColor="#FFFFFF"
      fgColor="#000000"
      title={titulo}
    />
  );
}

function cargarImagen(url: string): Promise<HTMLImageElement> {
  return new Promise((resolver, rechazar) => {
    const imagen = new Image();
    imagen.onload = () => resolver(imagen);
    imagen.onerror = () => rechazar(new Error('No se pudo preparar la imagen del código QR.'));
    imagen.src = url;
  });
}

// Recorta el texto con "…" si no cabe en el ancho disponible.
function ajustarTexto(ctx: CanvasRenderingContext2D, texto: string, ancho: number): string {
  if (ctx.measureText(texto).width <= ancho) return texto;
  let recortado = texto;
  while (recortado.length > 1 && ctx.measureText(`${recortado}…`).width > ancho) {
    recortado = recortado.slice(0, -1);
  }
  return `${recortado.trimEnd()}…`;
}

function nombreArchivo(nombre: string, codigo: string): string {
  const base = nombre
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `qr-${base || 'lugar'}-${codigo}.png`;
}

/**
 * Descarga un PNG grande (1000 px) del QR ya dibujado en pantalla, con el nombre
 * del lugar y el código debajo, listo para pegar en un documento o mandar a imprimir.
 */
export async function descargarQRComoPNG(
  svg: SVGSVGElement,
  nombre: string,
  codigo: string,
): Promise<void> {
  const lado = 1000;
  const pie = 180;
  const texto = new XMLSerializer().serializeToString(svg);
  const url = URL.createObjectURL(new Blob([texto], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const imagen = await cargarImagen(url);
    const lienzo = document.createElement('canvas');
    lienzo.width = lado;
    lienzo.height = lado + pie;
    const ctx = lienzo.getContext('2d');
    if (!ctx) throw new Error('Tu navegador no permite generar la imagen.');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(imagen, 0, 0, lado, lado);

    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(ajustarTexto(ctx, nombre, lado - 80), lado / 2, lado + 70);
    ctx.font = '38px ui-monospace, Consolas, monospace';
    ctx.fillText(codigo, lado / 2, lado + 135);

    const blob = await new Promise<Blob | null>((resolver) => lienzo.toBlob(resolver, 'image/png'));
    if (!blob) throw new Error('No se pudo generar la imagen del código QR.');

    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(blob);
    enlace.download = nombreArchivo(nombre, codigo);
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  } finally {
    URL.revokeObjectURL(url);
  }
}
