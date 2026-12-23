import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import CambiarClave from './CambiarClave.jsx';

export default function MiCuenta() {
  const [abierta, setAbierta] = useState(false),
    [lista, setLista] = useState(false);
  return (
    <Dialog.Root
      open={abierta}
      onOpenChange={(si) => {
        setAbierta(si);
        setLista(false);
      }}
    >
      <Dialog.Trigger className="wk-btn quiet">Mi contraseña</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="cuenta-fondo" />
        <Dialog.Content className="cuenta-dialogo" aria-describedby={undefined}>
          <Dialog.Title>Cambiar mi contraseña</Dialog.Title>
          {lista ? (
            <>
              <p role="status">Contraseña cambiada. Tus otras sesiones abiertas se cerraron.</p>
              <Dialog.Close className="wk-btn primary">Listo</Dialog.Close>
            </>
          ) : (
            <CambiarClave alTerminar={() => setLista(true)} cancelar={() => setAbierta(false)} />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
