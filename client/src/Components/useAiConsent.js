import {useState, useCallback } from 'react'

const STORAGE_PREFIX = 'careerconnect_ai_cv_consent_v1';

export function getAiConsentStorageKey(userId) {
  const normalizedId = userId ? String(userId).trim() : '';
  return `${STORAGE_PREFIX}:${normalizedId || 'anon'}`;
}

function readConsent(storageKey) {
  try {
    return window.localStorage.getItem(storageKey) === 'true';
  } catch {
    return false;
  }
}

function writeConsent(storageKey) {
  try {
    window.localStorage.setItem(storageKey, 'true');
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function useAiConsent(userId) {
    const storageKey = getAiConsentStorageKey(userId);
    const [hasConsent, setHasConsent] = useState(() => readConsent(storageKey));
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [pendingAction, setPendingAction] = useState(null)

    const runWithConsent = useCallback(
        (actionFn) => {
            if (readConsent(storageKey)){
                if (!hasConsent) setHasConsent(true);
                if(typeof actionFn === 'function') actionFn();
                return
            } 
            
            setPendingAction(() => (typeof actionFn === 'function' ? actionFn : null));
            setIsModalOpen(true);
        },
        [hasConsent, storageKey]
    );

    const acceptConsent = useCallback(() => {
        writeConsent(storageKey)
        setHasConsent(true)
        setIsModalOpen(false)
        const actionToRun = pendingAction;
        setPendingAction(null);
        if (typeof actionToRun === 'function') {
            actionToRun()
        }
    }, [pendingAction, storageKey])

    const cancelConsent = useCallback(() => {
        setIsModalOpen(false)
        setPendingAction(null)
    }, [])

    return {
        hasConsent,
        isModalOpen,
        runWithConsent,
        acceptConsent,
        cancelConsent
    }
}