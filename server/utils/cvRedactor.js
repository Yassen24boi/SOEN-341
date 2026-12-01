const EMAIL_REGEX = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi

const PHONE_REGEX = 
    /(?:(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3}[\s.-]?\d{4}(?:\s*(?:ext\.?|x)\s*\d+)?)/gi

const ADDRESS_REGEX = 
    /\b\d{1,6}\s+[A-Za-z0-9.\-'\s]{2,45}\b(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr|Lane|Ln|Court|Ct|Way|Place|Pl|Crescent|Cres|Parkway|Pkwy)\.?(?:\s*,?\s*(?:Apt|Suite|Ste|Unit|#)\s*[A-Za-z0-9-]+)?(?:\s*,?\s*[A-Za-z\s.-]+)?(?:\s*,?\s*[A-Z]{2}\s*[A-Z0-9]{3}\s*[A-Z0-9]{3}|\s*,?\s*[A-Z]{2}\s*\d{5}(?:-\d{4})?)?/gi

const LABELED_NAME_REGEX = /^(?:name|full\s*name|candidate)\s*:\s*.+$/gim
const TOP_NAME_LINE_REGEX = /^\s*[A-Z][a-z]+(?:[-'][A-Z][a-z]+)?(?:\s+[A-Z][a-z]+(?:[-'][A-Z][a-z]+)?){1,3}\s*$/m

function redactPersonalInfo(rawText = '', options = {}){
    if (typeof rawText !== 'string' || !rawText.trim()) {
        return ''
    }

    const { knownNames = [] } = options
    let sanitized = rawText

    for (const name of knownNames) {
        if (typeof name === 'string' && name.trim().length >= 2) {
            const escaped = name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            sanitized = sanitized.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), '[REDACTED_NAME]')
        }
    }

    sanitized = sanitized
        .replace(EMAIL_REGEX, '[REDACTED_EMAIL]')
        .replace(PHONE_REGEX, '[REDACTED_PHONE]')
        .replace(ADDRESS_REGEX, '[REDACTED_ADDRESS]')
        .replace(LABELED_NAME_REGEX, 'Name: [REDACTED_NAME]')

    const lines = sanitized.split('\n')
    if (lines.length > 0 && TOP_NAME_LINE_REGEX.test(lines[0])) {
        const firstLine = lines[0].trim()
        const nonNameKeywords = /\b(summary|experience|education|skills|projects|resume|curriculum)\b/i
        if (!nonNameKeywords.test(firstLine)) {
            lines[0] = '[REDACTED_NAME]'
            sanitized = lines.join('\n')
        }
    }

    return sanitized.trim()
}

module.exports = { redactPersonalInfo }