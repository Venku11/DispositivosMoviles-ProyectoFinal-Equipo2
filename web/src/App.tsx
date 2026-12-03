import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { RequiereAdmin, RequiereStaff } from './componentes/Guardias';
import { Plantilla } from './componentes/Plantilla';
import { ProveedorSesion } from './contexto/Sesion';
import { IniciarSesion } from './paginas/IniciarSesion';
import { Inicio } from './paginas/Inicio';
import { Pendiente } from './paginas/Pendiente';
import { Restablecer } from './paginas/Restablecer';
import { SinAcceso } from './paginas/SinAcceso';

export default function App() {
  return (
    <ProveedorSesion>
      <BrowserRouter>
        <Routes>
          <Route path="/iniciar-sesion" element={<IniciarSesion />} />
          <Route path="/restablecer" element={<Restablecer />} />
          <Route path="/sin-acceso" element={<SinAcceso />} />

          <Route element={<RequiereStaff><Plantilla /></RequiereStaff>}>
            <Route index element={<Inicio />} />
            <Route
              path="lugares"
              element={
                <Pendiente
                  titulo="Lugares"
                  sprint="Sprint 2"
                  funciones={[
                    'api.lugares.listar({ estado, categoriaId, busqueda })',
                    'api.lugares.obtener(id)',
                    'api.lugares.crear(datos) / actualizar(id, cambios)',
                    'api.lugares.publicar(id, true|false)  // solo admin',
                    'api.lugares.eliminar(id)  // solo admin',
                    'api.lugares.agregarFoto(lugarId, url) / eliminarFoto(fotoId)',
                    'api.archivos.subirFotoLugar(lugarId, archivo, nombre, tipo)',
                    'api.archivos.subirModelo(lugarId, archivo)',
                    'api.categorias.listar()',
                  ]}
                />
              }
            />
            <Route
              path="eventos"
              element={
                <Pendiente
                  titulo="Eventos"
                  sprint="Sprint 2"
                  funciones={[
                    'api.eventos.proximos({ incluirPasados: true })',
                    'api.eventos.crear(datos) / actualizar(id, cambios)',
                    'api.eventos.publicar(id)  // solo admin',
                    'api.eventos.notificar(id)  // solo admin: manda la notificación push',
                    'api.eventos.eliminar(id)  // solo admin',
                    'api.archivos.subirFotoEvento(eventoId, archivo)',
                  ]}
                />
              }
            />
            <Route
              path="estadisticas"
              element={
                <RequiereAdmin>
                  <Pendiente
                    titulo="Estadísticas"
                    sprint="Sprint 3"
                    funciones={[
                      'api.estadisticas.resumen()',
                      'api.estadisticas.lugares(desde?, hasta?)  // más visitados',
                      'api.estadisticas.porDia(30)',
                    ]}
                  />
                </RequiereAdmin>
              }
            />
            <Route
              path="usuarios"
              element={
                <RequiereAdmin>
                  <Pendiente
                    titulo="Usuarios"
                    sprint="Sprint 2"
                    funciones={['api.usuarios.listar()', "api.usuarios.cambiarRol(id, 'guia')"]}
                  />
                </RequiereAdmin>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ProveedorSesion>
  );
}
