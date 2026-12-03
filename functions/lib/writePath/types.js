"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CanonicalWriteError = void 0;
class CanonicalWriteError extends Error {
    constructor(code, status = 400) {
        super(code);
        this.code = code;
        this.status = status;
        this.name = 'CanonicalWriteError';
    }
}
exports.CanonicalWriteError = CanonicalWriteError;
//# sourceMappingURL=types.js.map