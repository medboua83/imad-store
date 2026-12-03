// node-gyp still expects tar 7's writable extraction API. Keep this adapter
// restricted to its two extraction forms; archive validation stays in tar 8.
const tar = require("tar-modern");
const { PassThrough, Writable } = require("node:stream");
function extract(options) {
  if (!options || options.sync || options.input) throw new TypeError("Unsupported node-gyp tar options");
  if (options.file) return tar.extract(options);
  const input = new PassThrough();
  const work = tar.extract({ ...options, input });
  const sink = new Writable({
    write(chunk, encoding, callback) { input.write(chunk, encoding, callback); },
    final(callback) { input.end(); work.then(() => callback(), callback); },
    destroy(error, callback) { input.destroy(error || undefined); callback(error); },
  });
  // Attach both rejection handlers before either stream can fail.
  input.on("error", (error) => sink.destroy(error));
  work.catch((error) => sink.destroy(error));
  return sink;
}
module.exports = { extract };
