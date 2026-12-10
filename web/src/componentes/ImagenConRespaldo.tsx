import { useState } from 'react';
import { Icono } from './ui';

/**
 * Imagen con respaldo visual: si la URL falla (archivo borrado, Storage caído), en lugar del icono de
 * imagen rota del navegador se muestra un recuadro con el icono de imagen. Solo presentación.
 *
 * Props:
 * - `src`: URL de la imagen. Si cambia, se vuelve a intentar cargarla.
 * - `alt`: texto alternativo. Con `''` la imagen es decorativa y el respaldo se oculta a lectores de pantalla.
 * - `className`: se aplica tanto a la imagen como al respaldo, así ocupan el mismo espacio. Los estilos del
 *   respaldo (`.imagen-respaldo`) están en `estilos/paginas/lugares.css`.
 */
export function ImagenConRespaldo({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [fallida, setFallida] = useState<string>();

  if (fallida === src) {
    const clases = `imagen-respaldo${className ? ` ${className}` : ''}`;
    return alt === '' ? (
      <span className={clases} aria-hidden="true">
        <Icono nombre="imagen" />
      </span>
    ) : (
      <span className={clases} role="img" aria-label={`No se pudo cargar la imagen: ${alt}`}>
        <Icono nombre="imagen" />
      </span>
    );
  }

  return <img className={className} src={src} alt={alt} onError={() => setFallida(src)} />;
}
