'use client';

import { createContext, useCallback, useContext, useState } from 'react';

interface ConfirmOptions {
  title?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

interface PendingConfirm extends ConfirmOptions {
  message: string;
  resolve: (value: boolean) => void;
}

interface ConfirmContextValue {
  confirm: (message: string, options?: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue>({ confirm: async () => false });

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [pending, setPending] = useState<PendingConfirm | null>(null);

  const confirm = useCallback((message: string, options?: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setPending({ message, resolve, ...options });
    });
  }, []);

  const close = (value: boolean) => {
    pending?.resolve(value);
    setPending(null);
  };

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      {pending && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-lg bg-white p-5 outline outline-1 outline-gray-200 dark:bg-gray-800 dark:outline-white/10">
            {pending.title && <h3 className="mb-2 text-base font-semibold text-gray-900 dark:text-white">{pending.title}</h3>}
            <p className="text-sm text-gray-600 dark:text-gray-300">{pending.message}</p>
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" onClick={() => close(false)} className="btn-secondary">
                {pending.cancelLabel ?? 'Cancelar'}
              </button>
              <button
                type="button"
                onClick={() => close(true)}
                className={
                  pending.danger
                    ? 'rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500'
                    : 'btn-primary'
                }
              >
                {pending.confirmLabel ?? 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  return useContext(ConfirmContext).confirm;
}
