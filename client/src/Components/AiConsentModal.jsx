import {useState, useEffect, useRef} from 'react'

function AiConsentModal ({ isOpen, onAccept, onCancel}) {
    const [agreed, setAgreed] = useState(false);
    const checkboxRef = useRef(null)
    const openerRef = useRef(null)

    useEffect(() => {
        if (!isOpen) return undefined;

        openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        checkboxRef.current?.focus();

        function handleKeyDown(event) {
            if (event.key === 'Escape') {
                event.preventDefault();
                setAgreed(false);
                onCancel();
            }
        }

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            openerRef.current?.focus();
        };
    }, [isOpen, onCancel]);

    if (!isOpen) return null

    function handleConfirm() {
        if (!agreed) return
        setAgreed(false)
        onAccept()
    }

    function handleCancel(){
        setAgreed(false)
        onCancel()
    }

    return (
    <div
      className="modal-backdrop ai-consent-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleCancel();
      }}
    >
      <div
        className="modal-card ai-consent-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-consent-title"
      >
        <h3 id="ai-consent-title" className="modal-title">
          Before Using AI CV Feedback
        </h3>

        <p className="modal-description">
          To generate feedback, CV text is sent to an AI service. Personal contact details such as
          your name, email address, phone number, and street address are removed before sending.
        </p>

        <label className="modal-checkbox-label">
          <input
            ref={checkboxRef}
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
          />
          <span>
            I understand that redacted CV text will be sent to an AI service and agree to continue.
          </span>
        </label>

        <div className="modal-actions">
          <button type="button" className="btn" onClick={handleCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={!agreed}
            onClick={handleConfirm}
          >
            Agree and continue
          </button>
        </div>
      </div>
    </div>
  );
}

export default AiConsentModal