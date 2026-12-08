import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { RequiereAdmin, RequiereStaff } from './componentes/Guardias';
import { Plantilla } from './componentes/Plantilla';
import { ProveedorSesion } from './contexto/Sesion';
import { IniciarSesion } from './paginas/IniciarSesion';
import { Inicio } from './paginas/Inicio';
import { Lugares } from './paginas/Lugares';
import { Eventos } from './paginas/Eventos';
import { EventoFormulario } from './paginas/EventoFormulario';
import { Usuarios } from './paginas/Usuarios';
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
            <Route path="lugares" element={<Lugares />} />
            <Route
              path="lugares/nuevo"
              element={
                <Pendiente
                  titulo="Nuevo lugar"
                  sprint="Sprint 2"
                  funciones={['api.lugares.crear(datos)']}
                />
              }
            />
            <Route
              path="lugares/:id"
              element={
                <Pendiente
                  titulo="Editar lugar"
                  sprint="Sprint 2"
                  funciones={['api.lugares.obtener(id)', 'api.lugares.actualizar(id, cambios)']}
                />
              }
            />
            <Route path="eventos" element={<Eventos />} />
            <Route path="eventos/nuevo" element={<EventoFormulario />} />
            <Route path="eventos/:id" element={<EventoFormulario />} />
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
                  <Usuarios />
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
