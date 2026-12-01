const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi

const PHONE_REGEX = 
    /(?<!\d)(?:\+?1[\s.-]?)?(?:\(\d{3}\)\s?|\d{3}[\s.-]?)\d{3}[\s.-]?\d{4}(?!\d)/g;

const STREET_SUFFIX =
  '(?:Street|St|Avenue|Ave|Boulevard|Blvd|Road|Rd|Drive|Dr|Lane|Ln|Court|Ct|Place|Pl|Way|Terrace|Ter|Trail|Trl|Circle|Cir|Parkway|Pkwy)';

const ADDRESS_REGEX = new RegExp(
  `(?<![A-Za-z0-9])\\d{1,5}[ \\t]+(?:[A-Za-z0-9.'-]+(?:[ \\t]+[A-Za-z0-9.'-]+){0,5}[ \\t]+)?${STREET_SUFFIX}\\.?(?:[ \\t]*,[ \\t]*(?:Apt|Suite|Unit|#|Ste)\\.?[ \\t]*[A-Za-z0-9-]+|[ \\t]+(?:Apt|Suite|Unit|#|Ste)\\.?[ \\t]*[A-Za-z0-9-]+)?(?:[ \\t]*,[ \\t]*[A-Za-z0-9 .,'-]{2,50})?(?=$|[ \\t]*\\r?\\n)`,
  'gi'
);
const LABELED_NAME_REGEX = /^(?:full[ \t]*name|candidate[ \t]*name|name)[ \t]*[:\-][ \t]*([^\r\n]+)$/gim;

const SECTION_HEADINGS = new Set([
  'summary',
  'professional summary',
  'objective',
  'experience',
  'work experience',
  'employment',
  'education',
  'skills',
  'technical skills',
  'projects',
  'certifications',
  'awards',
  'publications',
  'references',
  'contact',
  'languages',
  'interests'
]);

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function looksLikePersonName(line) {
  const cleaned = line.trim();
  if (!cleaned || cleaned.length > 60) return false;
  if (EMAIL_REGEX.test(cleaned) || /\d/.test(cleaned) || /[@|/]/.test(cleaned)) return false;
  if (SECTION_HEADINGS.has(cleaned.toLowerCase())) return false;

  const words = cleaned.split(/\s+/);
  if (words.length < 2 || words.length > 4) return false;
  return words.every((w) => /^[A-Z][a-zA-Z.'-]*$/.test(w));
}

function redactPersonalInfo(text, options = {}){
    if (typeof text !== 'string' || !text.trim()) {
        return ''
    }

    let output = text;
    const knownNames = Array.isArray(options.knownNames) ? options.knownNames.map((n) => String(n || '').trim()).filter((n) => n.length >= 2) : [];
    

    for (const fullName of knownNames) {
        const namePattern = new RegExp(`\\b${escapeRegExp(fullName)}\\b`, 'gi');
        output = output.replace(namePattern, '[REDACTED_NAME]')
    }

    output = output.replace(LABELED_NAME_REGEX, (match, capturedName) => {
        const trimmed = String(capturedName || '').trim();
        if (!trimmed) return match;
        return match.replace(trimmed, '[REDACTED_NAME]')
    });


    const lines = output.split(/\r?\n/)
    if (lines.length > 0 && looksLikePersonName(lines[0])) {
        lines[0] = '[REDACTED NAME]';
        output = lines.join('\n');
    }

    output = output.replace(EMAIL_REGEX, '[REDACTED_EMAIL]');
    output = output.replace(PHONE_REGEX, '[REDACTED_PHONE]');
    output = output.replace(ADDRESS_REGEX, '[REDACTED_ADDRESS]');

    return output;
}

module.exports = { redactPersonalInfo }