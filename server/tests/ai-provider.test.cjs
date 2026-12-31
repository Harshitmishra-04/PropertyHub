const test = require('node:test');
const assert = require('node:assert/strict');
const { AiService } = require('../dist/modules/ai/service.js');

const input = { messages: [{ role: 'user', content: 'recommend properties' }] };

async function withProviderResponse(status, run) {
  const originalFetch = global.fetch;
  const originalError = console.error;
  const logs = [];
  global.fetch = async () => ({ ok: false, status });
  console.error = (line) => logs.push(String(line));
  try {
    await run(logs);
  } finally {
    global.fetch = originalFetch;
    console.error = originalError;
  }
}

test('AI 402 is returned safely and logs only sanitized provider metadata', async () => {
  await withProviderResponse(402, async (logs) => {
    const service = new AiService('test-provider-secret', 'https://provider.invalid', 'https://propertyhub.invalid', 1024);
    await assert.rejects(service.chat(input, 'safe-request-id'), (error) => {
      assert.equal(error.status, 402);
      assert.match(error.message, /billing or credit restriction/i);
      assert.doesNotMatch(error.message, /provider secret|raw provider/i);
      return true;
    });
    assert.equal(logs.length, 1);
    const record = JSON.parse(logs[0]);
    assert.equal(record.event, 'ai_provider_failure');
    assert.equal(record.requestId, 'safe-request-id');
    assert.equal(record.provider, 'openrouter');
    assert.equal(record.upstreamStatus, 402);
    assert.equal(record.category, 'billing_or_credits');
    assert.doesNotMatch(logs.join('\n'), /test-provider-secret|raw provider|recommend properties/i);
  });
});

test('AI provider auth, model and rate failures use sanitized categories', async () => {
  for (const [status, category] of [[401, 'provider_auth'], [404, 'model_or_endpoint_not_found'], [429, 'rate_limited']]) {
    await withProviderResponse(status, async (logs) => {
      const service = new AiService('test-provider-secret', 'https://provider.invalid', 'https://propertyhub.invalid', 1024);
      await assert.rejects(service.chat(input), (error) => error.status === 502);
      assert.equal(JSON.parse(logs[0]).category, category);
      assert.equal(JSON.parse(logs[0]).upstreamStatus, status);
    });
  }
});

test('AI network failures are logged without provider exception details', async () => {
  const originalFetch = global.fetch;
  const originalError = console.error;
  const logs = [];
  global.fetch = async () => { throw new Error('sensitive provider URL and credential detail'); };
  console.error = (line) => logs.push(String(line));
  try {
    const service = new AiService('test-provider-secret', 'https://provider.invalid', 'https://propertyhub.invalid', 1024);
    await assert.rejects(service.chat(input), (error) => error.status === 502);
    assert.equal(JSON.parse(logs[0]).category, 'network_error');
    assert.doesNotMatch(logs.join('\n'), /sensitive provider URL|credential detail|test-provider-secret/);
  } finally {
    global.fetch = originalFetch;
    console.error = originalError;
  }
});
