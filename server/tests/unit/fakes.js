// Tiny hand-written test doubles (no extra library): a spy remembers how it was called.
function spy(impl = () => undefined) {
  const fn = (...args) => {
    fn.calls.push(args); // every call's arguments, in order
    return impl(...args);
  };
  fn.calls = [];
  return fn;
}

// A fake Express response that records the status code and JSON body the handler sends.
function fakeRes() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; },
  };
}

module.exports = { spy, fakeRes };
