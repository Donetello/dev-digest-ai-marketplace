# Orders

A small Node.js service (ES modules, no dependencies). `src/` holds the code, `test/` the tests.

- `src/orders.js` is pure: no I/O, no HTTP. `src/server.js` is the only file that knows about HTTP.
- Check: `npm test`.
