import React, { useState, useCallback, useEffect } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
    id: number;
    message: string;
    type: ToastType;
}

let toasts: ToastMessage[] = [];
let listeners: React.Dispatch<React.SetStateAction<ToastMessage[]>>[] = [];

const toastStore = {
    addToast: (message: string, type: ToastType = 'info') => {
        const newToast = { id: Date.now(), message, type };
        toasts = [...toasts, newToast];
        listeners.forEach(listener => listener(toasts));

        setTimeout(() => {
            toastStore.removeToast(newToast.id);
        }, 1500);
    },
    removeToast: (id: number) => {
        toasts = toasts.filter(t => t.id !== id);
        listeners.forEach(listener => listener(toasts));
    },
    subscribe: (listener: React.Dispatch<React.SetStateAction<ToastMessage[]>>) => {
        listeners.push(listener);
        return () => {
            listeners = listeners.filter(l => l !== listener);
        };
    },
    getSnapshot: () => toasts,
};

export const useToaster = () => {
    const [state, setState] = useState(toastStore.getSnapshot());

    useEffect(() => {
        const unsubscribe = toastStore.subscribe(setState);
        return () => unsubscribe();
    }, []);

    const addToast = useCallback((message: string, type: ToastType = 'info') => {
        toastStore.addToast(message, type);
    }, []);

    const removeToast = useCallback((id: number) => {
        toastStore.removeToast(id);
    }, []);

    return { toasts: state, addToast, removeToast };
};