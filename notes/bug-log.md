# Bug Log

## MongoMemoryServer handshake on Windows

The test database now binds MongoMemoryServer explicitly to `127.0.0.1` and connects with `directConnection: true`, avoiding hostname resolution to IPv6 `::1` when the spawned MongoDB binary is listening on IPv4. The installed MongoDB driver also fails to build handshake metadata when its dynamic `os` adapter is loaded inside Jest, so the shared test connection supplies `runtimeAdapters.os` explicitly. A bounded server-selection timeout helps surface connection failures promptly.

## Express 5 query validation

Express 5 exposes `req.query` as a read-only getter. Query validation therefore stores the Joi-normalized result in `req.validatedQuery`; incident listing consumes this validated object so pagination defaults and converted query values are preserved without assigning to `req.query`.
