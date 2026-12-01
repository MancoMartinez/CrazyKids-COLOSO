import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'

const sube = {
  oculto: { opacity: 0, y: 18 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: .7, delay: .45 + i * .13, ease: [.16, 1, .3, 1] },
  }),
}

export default function Portada() {
  const nav = useNavigate()
  return (
    <div className="portada">
      <div className="p-top">
        <motion.span className="sello" variants={sube} initial="oculto" animate="visible" custom={0}>
          Crazy Kids <b>·</b> Documento de decisión
        </motion.span>
        <motion.span className="sello" variants={sube} initial="oculto" animate="visible" custom={0}>
          Septiembre 2026
        </motion.span>
      </div>

      <div className="p-medio">
        <motion.h1 variants={sube} initial="oculto" animate="visible" custom={1}>
          Nacen menos niños.
          <span className="brillo">El mercado crece igual.</span>
        </motion.h1>
        <motion.p variants={sube} initial="oculto" animate="visible" custom={2}>
          Ese cruce decide de dónde sale el crecimiento de Crazy Kids. No de más bebés.
          De retener mejor a cada mayorista que ya escribe al WhatsApp. Nueve capas lo sustentan.
        </motion.p>
      </div>

      <motion.div className="p-bot" variants={sube} initial="oculto" animate="visible" custom={3}>
        <div className="p-cifras">
          <div><span className="v">433.678</span><span className="k">Nacimientos 2025</span></div>
          <div><span className="v">−4,5%</span><span className="k">Frente a 2024</span></div>
          <div><span className="v">USD 1,40 mm</span><span className="k">Mercado ropa infantil</span></div>
        </div>
        <button className="entrar" type="button" onClick={() => nav('/partida')}>
          Entrar por la capa 01 <span className="fl">→</span>
        </button>
      </motion.div>

      <style>{`
        .portada {
          position: relative; z-index: 2; min-height: 100svh;
          display: flex; flex-direction: column; justify-content: space-between;
          padding: 26px clamp(20px,4vw,52px) 30px; color: #EFEDFA;
        }
        .p-top { display: flex; justify-content: space-between; gap: 16px; }
        .sello {
          font-family: var(--font-sans); font-variation-settings: "wdth" 74, "wght" 640;
          font-size: 11px; letter-spacing: .2em;
          text-transform: uppercase; color: #8C87B5;
        }
        .sello b {
          font-weight: 500; color: transparent;
          background: var(--grad-h); -webkit-background-clip: text; background-clip: text;
        }
        .p-medio { max-width: 900px; }
        .p-medio h1 {
          font-family: var(--font-serif); font-weight: 400;
          font-variation-settings: "opsz" 144, "wght" 430, "SOFT" 16, "WONK" 1;
          font-size: clamp(38px, 7.6vw, 92px); line-height: .96;
          letter-spacing: -.04em; margin: 0;
        }
        .p-medio h1 .brillo {
          display: block; font-style: italic; color: transparent;
          font-variation-settings: "opsz" 144, "wght" 400, "SOFT" 70, "WONK" 1;
          background: var(--grad-h); -webkit-background-clip: text; background-clip: text;
        }
        .p-medio p {
          max-width: 480px; margin: 22px 0 0; color: #8C87B5;
          font-size: clamp(15px, 1.6vw, 17.5px); line-height: 1.55;
        }
        .p-bot { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; flex-wrap: wrap; }
        .p-cifras { display: flex; gap: clamp(20px, 4vw, 48px); }
        .p-cifras div { display: flex; flex-direction: column; gap: 2px; }
        .p-cifras .v {
          font-family: var(--font-serif); font-size: clamp(20px, 2.6vw, 30px);
          font-variation-settings: "opsz" 144, "wght" 380, "SOFT" 10, "WONK" 0;
          line-height: 1; font-variant-numeric: tabular-nums; letter-spacing: -.025em;
        }
        .p-cifras .k {
          font-family: var(--font-sans); font-variation-settings: "wdth" 76, "wght" 600;
          font-size: 10.5px; letter-spacing: .16em;
          text-transform: uppercase; color: #8C87B5;
        }
        .entrar {
          display: inline-flex; align-items: center; gap: 11px; cursor: pointer;
          font-family: var(--font-sans); font-variation-settings: "wdth" 78, "wght" 640;
          font-size: 11px; letter-spacing: .16em;
          text-transform: uppercase; color: #EFEDFA;
          border: 1px solid rgb(239 237 250 / .2);
          padding: 11px 20px; background: rgb(239 237 250 / .04);
          transition: border-color .3s, background .3s, transform .3s;
        }
        .entrar:hover { border-color: rgb(251 121 190 / .55); background: rgb(251 121 190 / .1); transform: translateY(-2px); }
        .entrar .fl { animation: corre 1.9s ease-in-out infinite; }
        @keyframes corre { 0%,100% { transform: translateX(0); } 50% { transform: translateX(4px); } }
        @media (max-width: 700px) { .p-cifras { gap: 18px; } }
      `}</style>
    </div>
  )
}
