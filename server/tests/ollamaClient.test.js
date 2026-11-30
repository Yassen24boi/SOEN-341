const { askOllama } = require('../services/ollamaClient');

// Unit tests for the Ollama helper used by both AI features.
// `fetch` is faked, so these tests never need Ollama running.
const SCHEMA = { type: 'object', properties: { answer: { type: 'string' } }, required: ['answer'] };

function ollamaReply(body, ok = true, status = 200) {
    return { ok, status, json: async () => body };
}

describe('askOllama - talking to the local AI', () => {
    const realFetch = global.fetch;

    beforeEach(() => {
        global.fetch = jest.fn();
    });

    afterAll(() => {
        global.fetch = realFetch;
    });

    it('should return the text of a successful answer', async () => {
        fetch.mockResolvedValueOnce(ollamaReply({ message: { role: 'assistant', content: '{"answer":"hi"}' } }));

        const answer = await askOllama('You are helpful.', 'Say hi', SCHEMA);

        expect(answer).toBe('{"answer":"hi"}');
    });

    it('should send the model, the answer shape, the settings and both messages to /api/chat', async () => {
        fetch.mockResolvedValueOnce(ollamaReply({ message: { content: '{}' } }));

        await askOllama('System rules', 'User question', SCHEMA);

        const [url, options] = fetch.mock.calls[0];
        const body = JSON.parse(options.body);
        expect(url).toMatch(/\/api\/chat$/);
        expect(options.method).toBe('POST');
        expect(body.model).toBe(process.env.OLLAMA_MODEL || 'qwen2.5:7b');
        expect(body.stream).toBe(false);
        expect(body.format).toEqual(SCHEMA);
        expect(body.options).toEqual({ temperature: 0.2, num_ctx: 16384 });
        expect(body.messages).toEqual([
            { role: 'system', content: 'System rules' },
            { role: 'user', content: 'User question' }
        ]);
    });

    it('should set a time limit on the request so it can never hang forever', async () => {
        fetch.mockResolvedValueOnce(ollamaReply({ message: { content: '{}' } }));

        await askOllama('System', 'User', SCHEMA);

        const { signal } = fetch.mock.calls[0][1];
        expect(signal).toBeInstanceOf(AbortSignal);
        expect(signal.aborted).toBe(false);
    });

    it('should fail when Ollama answers with an error status (e.g. the model is not downloaded)', async () => {
        fetch.mockResolvedValueOnce(ollamaReply({ error: 'model not found' }, false, 404));

        await expect(askOllama('System', 'User', SCHEMA)).rejects.toThrow('Ollama returned status 404');
    });

    it('should fail when Ollama is not running (network error)', async () => {
        fetch.mockRejectedValueOnce(new TypeError('fetch failed'));

        await expect(askOllama('System', 'User', SCHEMA)).rejects.toThrow('fetch failed');
    });

    it('should fail when the request times out', async () => {
        fetch.mockRejectedValueOnce(new DOMException('The operation was aborted due to timeout', 'TimeoutError'));

        await expect(askOllama('System', 'User', SCHEMA)).rejects.toThrow('timeout');
    });

    it('should return an empty answer when the reply has no message content', async () => {
        fetch.mockResolvedValueOnce(ollamaReply({ done: true }));

        await expect(askOllama('System', 'User', SCHEMA)).resolves.toBe('');
    });
});