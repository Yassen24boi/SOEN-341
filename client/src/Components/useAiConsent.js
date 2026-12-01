import {useState, useCallback } from 'react'

const STORAGE_KEY = 'careerconnect_ai_cv_consent_v1'

export function useAiConsent() {
    const [hasConsent, setHasConsent] = useState(() => {
        try{
            return window.localStorage.getItem(STORAGE_KEY) === 'true'
        } catch {
            return false
        }
    })
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [pendingAction, setPendingAction] = useState(null)

    const runWithConsent = useCallback(
        (actionFn) => {
            if (hasConsent) {
                actionFn()
                return
            }
            setPendingAction(() => actionFn)
            setIsModalOpen(true)
        },
        [hasConsent]
    )

    const acceptConsent = useCallback(() => {
        try{
            window.localStorage.setItem(STORAGE_KEY, 'true')
        } catch {
            //Ignore storage restrictions
        }
        setHasConsent(true)
        setIsModalOpen(false)
        if (pendingAction) {
            pendingAction()
            setPendingAction(null)
        }
    }, [pendingAction])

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