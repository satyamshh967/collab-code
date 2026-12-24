// Yjs needs WebCrypto, which this jsdom lacks, so it is set before Yjs loads
globalThis.crypto = require('crypto').webcrypto;
const Y = require('yjs');
const { MonacoBinding } = require('./y-monaco');

const fakeModel = () => ({
  getValue: () => '',
  setEOL: jest.fn(),
  applyEdits: jest.fn(),
  getPositionAt: () => ({ lineNumber: 1, column: 1 }),
  onDidChangeContent: () => ({ dispose() {} }),
  onWillDispose: () => ({ dispose() {} })
});

test('every client uses \\n, and \\r\\n from older rooms is cleaned up', () => {
  const doc = new Y.Doc();
  const text = doc.getText('monaco');
  const model = fakeModel();
  const binding = new MonacoBinding(text, model);
  expect(model.setEOL).toHaveBeenCalledWith(0);

  const saved = new Y.Doc();
  saved.getText('monaco').insert(0, '\r\na\r\n\r\nb\n');
  Y.applyUpdate(doc, Y.encodeStateAsUpdate(saved));
  expect(text.toString()).toBe('\na\n\nb\n');
  binding.destroy();
});
