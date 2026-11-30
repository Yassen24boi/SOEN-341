const path = require('path');

// Unit tests for reading text out of CV files. The PDF and Word libraries and the file system
// are faked: the real PDF library can't load inside Jest, and this way no real files are needed.
jest.mock('fs/promises', () => ({ readFile: jest.fn() }));
jest.mock('pdf-parse', () => ({ PDFParse: jest.fn() }));
jest.mock('mammoth', () => ({ extractRawText: jest.fn() }));
const fs = require('fs/promises');
const { PDFParse } = require('pdf-parse');
const mammoth = require('mammoth');
const { extractTextFromFile, extractResumeText } = require('../services/resumeText');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

// A fake PDF parser that returns `text`, or fails with `error`
function fakePdfParser({ text = '', error = null } = {}) {
    const parser = {
        getText: jest.fn(() => (error ? Promise.reject(error) : Promise.resolve({ text }))),
        destroy: jest.fn().mockResolvedValue()
    };
    PDFParse.mockImplementation(() => parser);
    return parser;
}

describe('Reading text from CV files (Task 33.2)', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        fs.readFile.mockResolvedValue(Buffer.from('fake pdf bytes'));
    });

    it('should read the text of a PDF, without page markers, and trim it', async () => {
        const parser = fakePdfParser({ text: '\n  Jane Doe\nJava developer  \n' });

        const text = await extractTextFromFile('/cvs/jane.pdf');

        expect(text).toBe('Jane Doe\nJava developer');
        expect(fs.readFile).toHaveBeenCalledWith('/cvs/jane.pdf');
        expect(PDFParse).toHaveBeenCalledWith({ data: Buffer.from('fake pdf bytes') });
        // pageJoiner '' stops "-- 1 of 1 --" markers, so a scanned PDF really comes back empty (AT-38.2)
        expect(parser.getText).toHaveBeenCalledWith({ pageJoiner: '' });
        expect(parser.destroy).toHaveBeenCalled();
    });

    it('should treat .PDF in capital letters the same way', async () => {
        fakePdfParser({ text: 'CV text' });

        await expect(extractTextFromFile('/cvs/JANE.PDF')).resolves.toBe('CV text');
    });

    it('should return empty text for a PDF with no text, like a scanned image (AT-38.2)', async () => {
        fakePdfParser({ text: '   \n\n' });

        await expect(extractTextFromFile('/cvs/scan.pdf')).resolves.toBe('');
    });

    it('should still free the PDF parser when reading fails', async () => {
        const parser = fakePdfParser({ error: new Error('Invalid PDF structure') });

        await expect(extractTextFromFile('/cvs/broken.pdf')).rejects.toThrow('Invalid PDF structure');
        expect(parser.destroy).toHaveBeenCalled();
    });

    it('should read the text of a Word (.docx) file and trim it', async () => {
        mammoth.extractRawText.mockResolvedValueOnce({ value: '  Jane Doe\nReact developer \n' });

        const text = await extractTextFromFile('/cvs/jane.docx');

        expect(text).toBe('Jane Doe\nReact developer');
        expect(mammoth.extractRawText).toHaveBeenCalledWith({ path: '/cvs/jane.docx' });
        expect(PDFParse).not.toHaveBeenCalled();
    });

    it('should return empty text for files it cannot read, like old .doc files', async () => {
        await expect(extractTextFromFile('/cvs/old.doc')).resolves.toBe('');
        expect(PDFParse).not.toHaveBeenCalled();
        expect(mammoth.extractRawText).not.toHaveBeenCalled();
    });

    it('should read uploaded CVs from the uploads folder only, even if the name tries to leave it', async () => {
        fakePdfParser({ text: 'CV text' });

        await extractResumeText('../../secrets/cv.pdf');

        expect(fs.readFile).toHaveBeenCalledWith(path.join(UPLOADS_DIR, 'cv.pdf'));
    });
});