import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { initialState, demoReducer, readStored } from './model.js';
import { userById, defaultUser } from './users.js';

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
      opsRole: readRole(),
      opsUser: readUser(),
      setOpsRole: (opsRole) =>
        set((s) => {
          const opsUser = opsRole
            ? userById(s.opsUser)?.role === opsRole
              ? s.opsUser
              : defaultUser(opsRole)?.id || null
            : null;
          remember(opsRole, opsUser);
          return { opsRole, opsUser };
        }),
      setOpsUser: (id) => {
        const u = userById(id);
        if (!u) return;
        remember(u.role, u.id);
        set({ opsRole: u.role, opsUser: u.id });
      },
      toggleSound: () => set((s) => ({ sound: !s.sound })),
      demo: { ...initialState(), ...readStored('ck-demo-v1', initialState()) },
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
      dispatch: (action) =>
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
        }),
    }),
    {
      name: 'crazykids-experience-v2',
      version: 1,
      migrate: (saved) => ({ ...saved, tema: 'claro' }),
      partialize: (s) => ({
        tema: s.tema,
        sound: s.sound,
        recorridas: s.recorridas,
        demo: s.demo,
        estimate: s.estimate,
      }),
    },
  ),
);
