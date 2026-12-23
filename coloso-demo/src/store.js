import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { initialState, demoReducer, readStored } from './model.js';
import { userById, defaultUser } from './users.js';
import { conServidor } from './servidor/modo.js';
import { sesionServidor } from './servidor/sesion.js';

const readRole = () => {
  try {
    return sessionStorage.getItem('ck-work-role');
  } catch {
    return null;
  }
};
// Usuario de demostración activo. Si solo hay área guardada, entra el primer usuario de esa área.
const readUser = () => {
  let id = null;
  try {
    id = sessionStorage.getItem('ck-work-user');
  } catch {}
  const role = readRole();
  return userById(id)?.role === role ? id : defaultUser(role)?.id || null;
};
const remember = (role, user) => {
  try {
    if (role) {
      sessionStorage.setItem('ck-work-role', role);
      sessionStorage.setItem('ck-work-user', user);
    } else {
      sessionStorage.removeItem('ck-work-role');
      sessionStorage.removeItem('ck-work-user');
    }
  } catch {}
};

export const useStore = create(
  persist(
    (set) => ({
      tema: 'claro',
      recorridas: [],
      seccion: 0,
      scene: 'logo',
      demoStep: 0,
      scenePulse: 0,
      sound: true,
      demoRevision: 0,
      // Con servidor, el área y el usuario salen de la sesión y no se eligen en el navegador.
      opsRole: sesionServidor ? sesionServidor.usuario.role : readRole(),
      opsUser: sesionServidor ? sesionServidor.usuario.id : readUser(),
      setOpsRole: (opsRole) => {
        if (sesionServidor) return;
        set((s) => {
          const opsUser = opsRole
            ? userById(s.opsUser)?.role === opsRole
              ? s.opsUser
              : defaultUser(opsRole)?.id || null
            : null;
          remember(opsRole, opsUser);
          return { opsRole, opsUser };
        });
      },
      setOpsUser: (id) => {
        const u = userById(id);
        if (!u || sesionServidor) return;
        remember(u.role, u.id);
        set({ opsRole: u.role, opsUser: u.id });
      },
      toggleSound: () => set((s) => ({ sound: !s.sound })),
      demo: sesionServidor
        ? { ...initialState(), operations: sesionServidor.cliente.visible }
        : { ...initialState(), ...readStored('ck-demo-v1', initialState()) },
      estimate: {
        leads: '200',
        ticket: '500000',
        current: '20',
        lift: '3',
        margin: '30',
        monthly: '50000',
        investment: '',
      },
      setEstimate: (estimate) => set({ estimate }),
      alternarTema: () => set((s) => ({ tema: s.tema === 'oscuro' ? 'claro' : 'oscuro' })),
      setSeccion: (seccion) => set((s) => ({ seccion, recorridas: [...new Set([...s.recorridas, seccion])] })),
      setScene: (scene) => set({ scene }),
      dispatch: (action) => {
        if (sesionServidor) {
          // La acción viaja al servidor; el estado visible llega por la suscripción de abajo.
          const { type, kind, ...datos } = action;
          if (type === 'OPS') sesionServidor.cliente.enviar(kind, datos);
          return;
        }
        set((s) => {
          const demo = demoReducer(
            s.demo,
            action.type === 'OPS' ? { ...action, role: s.opsRole, user: s.opsUser } : action,
          );
          return {
            demo,
            demoStep: demo.step,
            demoRevision: ['RESET', 'CLEAR', 'START'].includes(action.type) ? s.demoRevision + 1 : s.demoRevision,
            scenePulse: demo.history.length !== s.demo.history.length ? s.scenePulse + 1 : s.scenePulse,
          };
        });
      },
    }),
    {
      name: conServidor ? 'coloso-preferencias' : 'crazykids-experience-v2',
      version: 1,
      migrate: (saved) => ({ ...saved, tema: 'claro' }),
      // Con servidor, en el equipo solo quedan el tema y el sonido: ningún dato del negocio.
      partialize: (s) =>
        conServidor
          ? { tema: s.tema, sound: s.sound }
          : { tema: s.tema, sound: s.sound, recorridas: s.recorridas, demo: s.demo, estimate: s.estimate },
    },
  ),
);

sesionServidor?.cliente.suscribir(({ visible }) => {
  const { demo } = useStore.getState();
  if (demo.operations !== visible) useStore.setState({ demo: { ...demo, operations: visible } });
});
