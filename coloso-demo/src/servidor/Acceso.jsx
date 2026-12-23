// Página de acceso con servidor. Es lo único público: no importa modelos, usuarios ni datos del negocio.
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/archivo/standard.css';
import '../styles.css';
import '../workspace.css';
import '../marca-base.css';
import '../operations.css';
import '../taller.css';
import '../marca.css';
import './servidor.css';
import CrazyLogo from '../ui/CrazyLogo.jsx';
import SimboloEntrada from '../ui/SimboloEntrada.jsx';
import MesaTaller from '../ui/MesaTaller.jsx';
import TallerBackdrop from '../ui/TallerBackdrop.jsx';
import TallerLoader from '../ui/TallerLoader.jsx';
import LoginForm from '../ui/LoginForm.jsx';
import CambiarClave from './CambiarClave.jsx';
import { pedir } from './api.js';

document.documentElement.dataset.mode = 'demo';

function Acceso() {
  // Contraseña temporal con la que acaba de entrar: solo vive en memoria mientras elige la propia.
  const [temporal, setTemporal] = useState(null);
  const abrir = () => location.assign('/');
  return (
    <div className="spectral-demo">
      <div className="work-access">
        <TallerLoader />
        <TallerBackdrop area="access" />
        <header>
          <span className="work-brand">
            <CrazyLogo variant="symbol" tone="gradient" height={34} title="Crazy Kids" />
            <strong>COLOSO</strong>
          </span>
          <span>Crazy Kids</span>
        </header>
        <main id="main" tabIndex={-1}>
          <section className="access-hero">
            <div className="access-art" aria-hidden="true">
              <span className="access-bloque ab1" />
              <span className="access-bloque ab2" />
              <span className="access-bloque ab3" />
              <span className="access-bloque ab4" />
              <SimboloEntrada />
            </div>
            <div>
              <CrazyLogo variant="horizontal" tone="blue" height={64} className="access-logo" />
              <p className="access-kicker">COLOSO · Crazy Kids</p>
              {temporal ? (
                <>
                  <h1>Crea tu contraseña</h1>
                  <p>Entraste con una contraseña temporal. Elige la tuya para continuar.</p>
                  <CambiarClave actualInicial={temporal} alTerminar={abrir} />
                </>
              ) : (
                <>
                  <h1>Iniciar sesión</h1>
                  <p>Ingresa con tu usuario y contraseña.</p>
                  <LoginForm
                    ingresar={async (usuario, clave) => {
                      try {
                        const r = await pedir('/api/entrar', { usuario, clave }, { salirSiVence: false });
                        if (!r.bien) return r.motivo;
                        if (r.cambiar) setTemporal(clave);
                        else setTimeout(abrir);
                        return '';
                      } catch (e) {
                        return e.message;
                      }
                    }}
                  />
                </>
              )}
            </div>
          </section>
          <MesaTaller />
          <footer className="access-foot">
            <span>COLOSO · Mancomen para Crazy Kids</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<Acceso />);
