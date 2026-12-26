import { Dialog } from './ui';

/** The older way to open a window. New code should use Dialog directly. */
export default function AppModal({ isOpen, onClose, title, children, closeOnOutsideClick = true, widthClass }) {
  return <Dialog open={isOpen} onClose={onClose} title={title} wide={!widthClass} locked={!closeOnOutsideClick && !onClose}>{children}</Dialog>;
}
