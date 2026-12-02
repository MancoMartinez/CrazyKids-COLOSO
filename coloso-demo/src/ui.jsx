import * as Dialog from '@radix-ui/react-dialog';
import { ArrowUpRight, ArrowRight, Check, X } from 'lucide-react';
import logo from './assets/ck-logo.png';

export function Brand({ compact = false }) {
  return (
    <a className={`brand ${compact ? 'compact' : ''}`} href="#/propuesta/inicio" aria-label="Crazy Kids, inicio">
      <img src={logo} alt="Crazy Kids" />
      <span>
        conectado<span className="brand-dot">.</span>
      </span>
    </a>
  );
}
export function Button({ children, onClick, variant = 'primary', icon = true, ...props }) {
  return (
    <button className={`button ${variant}`} onClick={onClick} {...props}>
      {children}
      {icon && <ArrowRight size={17} />}
    </button>
  );
}
export function Tag({ children, tone = 'violet' }) {
  return <span className={`tag ${tone}`}>{children}</span>;
}
export function External({ href, children }) {
  return (
    <a className="external" href={href} target="_blank" rel="noreferrer">
      {children}
      <ArrowUpRight size={14} />
    </a>
  );
}
export function CheckLine({ children }) {
  return (
    <div className="check-line">
      <Check size={16} />
      {children}
    </div>
  );
}
export function Modal({ title, children, onClose }) {
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="modal-overlay" />
        <Dialog.Content className="modal product-modal" aria-describedby={undefined}>
          <div className="modal-head">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="icon-button" aria-label="Cerrar">
              <X size={20} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
