import { createContext, useContext } from 'react';

export const ToastContext = createContext(null);

/** { done(text), failed(text) } */
export const useToast = () => useContext(ToastContext);
