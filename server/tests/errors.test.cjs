const test = require('node:test');
const assert = require('node:assert/strict');
const { errorHandler } = require('../dist/middleware/errors.js');
const { AppError } = require('../dist/utils/appError.js');

function invoke(error) {
  const response = {
    statusCode: 200,
    body: undefined,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  const originalError = console.error;
  console.error = () => {};
  try { errorHandler(error, {}, response, () => {}); }
  finally { console.error = originalError; }
  return response;
}

test('central handler returns validation and application errors without stack data', () => {
  const badRequest = invoke(new AppError(400, 'Request validation failed', { fieldErrors: { title: ['Required'] } }));
  assert.equal(badRequest.statusCode, 400);
  assert.deepEqual(badRequest.body.details.fieldErrors.title, ['Required']);
  const forbidden = invoke(new AppError(403, 'Forbidden'));
  assert.equal(forbidden.statusCode, 403);
  assert.deepEqual(forbidden.body, { error: 'Forbidden' });
});

test('central handler maps body parser and unexpected errors safely', () => {
  assert.equal(invoke({ type: 'entity.too.large' }).statusCode, 413);
  assert.equal(invoke({ type: 'entity.parse.failed' }).statusCode, 400);
  const internal = invoke(new Error('database details must not leak'));
  assert.equal(internal.statusCode, 500);
  assert.deepEqual(internal.body, { error: 'Internal server error' });
});
