import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { RequiereAdmin, RequiereStaff } from './componentes/Guardias';
import { Plantilla } from './componentes/Plantilla';
import { ProveedorSesion } from './contexto/Sesion';
import { IniciarSesion } from './paginas/IniciarSesion';
import { Inicio } from './paginas/Inicio';
import { Lugares } from './paginas/Lugares';
import { LugarFormulario } from './paginas/LugarFormulario';
import { Eventos } from './paginas/Eventos';
import { EventoFormulario } from './paginas/EventoFormulario';
import { Usuarios } from './paginas/Usuarios';
import { CodigosQR } from './paginas/CodigosQR';
import { Estadisticas } from './paginas/Estadisticas';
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
            <Route path="lugares/nuevo" element={<LugarFormulario />} />
            <Route path="lugares/:id" element={<LugarFormulario />} />
            <Route path="eventos" element={<Eventos />} />
            <Route path="eventos/nuevo" element={<EventoFormulario />} />
            <Route path="eventos/:id" element={<EventoFormulario />} />
            <Route path="codigos-qr" element={<CodigosQR />} />
            <Route
              path="estadisticas"
              element={
                <RequiereAdmin>
                  <Estadisticas />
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
