import {useState, useEffect} from 'react'

function AiConsentModal ({ isOpen, onAccept, onCancel}) {
    const [agreed, setAgreed] = useState(false)

    useEffect(() => {
        if (isOpen){
            setAgreed(false)
        }
    }, [isOpen])

    if (!isOpen) return null

    function handleConfirm() {
        if (!agreed) return
        onAccept()
    }

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby='ai-consent-title'
            style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(0, 0, 0, 0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
                zIndex: 1000
            }}
                ><div
                style={{
                    backgroundColor: '#fff',
                    borderRadius: 8,
                    maxWidth: 460,
                    width: '100%',
                    padding: 20,
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.16)',
                    display: 'grid',
                    gap: 12}}
                >
                    <h3 id="ai-consent-title" style={{margin: 0, color: 'rgba(0, 0, 0, 0.45)'}}>
                        Before Using AI CV Feedback
                    </h3>

                    <p style={{margin: 0, fontSize: 14, lineHeight: 1.5, color: 'rgba(0, 0, 0, 0.45)'}}>
                        To generate feedback, your cv is sent to an AI service. Personal contact details
                        such as your name, email address, phone number, and street address are removed before
                        sending.
                    </p>

                    <label style={{display: 'flex', alignItems: 'flex-start', gap:8, fontSize: 14, cursor: 'pointer'}}>
                        <input
                            type="checkbox"
                            checked={agreed}
                            onChange={(e) => setAgreed(e.target.checked)}
                            style={{marginTop: 3}}
                        />
                        <span style={{color: 'rgba(0, 0, 0, 0.45)'}}>I understand that my redacted CV text will be sent to an AI service and agree to continue.</span>
                    </label>

                    <div style={{display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4}}>
                        <button type="button" className="btn" onClick={onCancel}>
                            Cancel
                        </button>
                        <button type="button" className="btn primary" disabled={!agreed} onClick={handleConfirm}>
                            Agree and continue
                        </button>
                    </div>
                </div>
        </div>
        
    )
}

export default AiConsentModal