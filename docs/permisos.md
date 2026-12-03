# Roles y permisos

## Roles

| Rol | Quién es | Dónde trabaja |
|---|---|---|
| **Visitante** | Cualquier persona que se registra | App móvil |
| **Guía** | Personal que prepara el contenido | Panel web |
| **Administrador** | Responsable de la guía | Panel web |

Todo usuario nuevo es **visitante**. Solo un administrador puede cambiar el rol de alguien, y nadie puede cambiar el suyo. Así no hay forma de “auto-ascenderse”, ni siquiera mandando el rol al registrarse.

## Qué puede hacer cada rol

| Acción | Visitante | Guía | Admin |
|---|:-:|:-:|:-:|
| Ver lugares y eventos **publicados** (también sin sesión) | ✅ | ✅ | ✅ |
| Ver **borradores** | ❌ | ✅ | ✅ |
| Favoritos, historial y avatar propios | ✅ | ✅ | ✅ |
| Registrar visitas | ✅ | ✅ | ✅ |
| Crear y editar lugares, fotos y modelos 3D | ❌ | ✅ | ✅ |
| Crear y editar eventos | ❌ | ✅ | ✅ |
| Publicar u ocultar lugares y eventos | ❌ | ❌ | ✅ |
| Borrar lugares y eventos | ❌ | ❌ | ✅ |
| Crear, editar y borrar categorías | ❌ | ❌ | ✅ |
| Ver estadísticas | ❌ | ❌ | ✅ |
| Ver la lista de usuarios y cambiar roles | ❌ | ❌ | ✅ |
| Enviar notificaciones de eventos | ❌ | ❌ | ✅ |

**Flujo de contenido:** el guía crea o edita un lugar y queda como borrador; el administrador lo revisa y lo publica. Si un guía intenta crear algo ya publicado, la base de datos lo guarda como borrador de todos modos.

## Cómo se garantiza

La seguridad está **en la base de datos**, no en la app ni en el panel. Aunque alguien modifique la app o llame a la API directamente con la clave publicable, Postgres rechaza lo que su rol no permite.

| Mecanismo | Qué hace |
|---|---|
| **RLS (Row Level Security)** | Cada tabla tiene reglas que deciden qué filas puede ver, crear, editar o borrar cada usuario |
| **Trigger `proteger_perfil`** | Impide cambiar roles si no eres admin, y cambiar el tuyo propio |
| **Trigger `controlar_contenido`** | Pone `creado_por` real, obliga a que lo del guía nazca como borrador y bloquea `publicado` para quien no es admin |
| **Funciones `security definer`** | Las visitas y los dispositivos solo se escriben a través de funciones que validan los datos |
| **Políticas de Storage** | Solo guía o admin suben fotos y modelos; cada usuario solo sube su avatar en su carpeta |

En la app y el panel, `puede.publicar(perfil)`, `puede.verEstadisticas(perfil)`, etc. (de `@guia/compartido`) sirven **solo para mostrar u ocultar botones**.

## Qué pasa cuando algo no está permitido

| Operación | Resultado |
|---|---|
| Insertar sin permiso | Error: *No tienes permiso para hacer esto* |
| Editar o borrar sin permiso | No da error, pero **no cambia ninguna fila**. `api.lugares.eliminar()` y `api.eventos.eliminar()` lo detectan y lanzan *No se borró: no existe o no tienes permiso* |
| Publicar siendo guía | Error: *Solo un administrador puede publicar u ocultar contenido* |
| Ver estadísticas sin ser admin | Error: *Solo un administrador puede ver estadísticas* |

## Pruebas

`supabase/pruebas/pruebas_permisos.sql` comprueba **57 casos** con los cuatro tipos de usuario (anónimo, visitante, guía y admin). Se corre en el SQL Editor de Supabase y no deja datos.

**Cada vez que alguien cambie una regla o agregue una tabla, hay que volver a correrla** y, si es una tabla nueva, agregar sus pruebas.

## Cómo cambiar un permiso

Ejemplo: que el guía también pueda borrar eventos.

1. Crea una migración nueva, por ejemplo `supabase/migrations/20261201000001_guia_borra_eventos.sql`:
   ```sql
   drop policy "eventos: solo admin borra" on public.eventos;
   create policy "eventos: staff borra"
     on public.eventos for delete to authenticated
     using ((select public.es_staff()));
   ```
2. Córrela en el SQL Editor.
3. Ajusta la prueba correspondiente en `pruebas_permisos.sql` y córrela.
4. Actualiza la tabla de este documento y `compartido/src/permisos.ts`.
