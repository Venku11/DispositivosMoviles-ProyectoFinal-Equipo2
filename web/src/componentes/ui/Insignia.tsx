import type { ReactNode } from 'react';

export type TonoInsignia = 'exito' | 'aviso' | 'indigo' | 'guinda' | 'neutro' | 'ar';

/** Insignia de estado o rol. Éxito = publicado, aviso = borrador, guinda = admin, ar = realidad aumentada. */
export function Insignia({
  tono,
  children,
  className,
}: {
  tono: TonoInsignia;
  children: ReactNode;
  className?: string;
}) {
  return <span className={`insignia insignia-${tono}${className ? ` ${className}` : ''}`}>{children}</span>;
}
