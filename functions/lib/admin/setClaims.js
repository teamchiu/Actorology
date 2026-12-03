"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const admin = __importStar(require("firebase-admin"));
/**
 * A-03: Manual Claim Assignment Script
 * Usage: node lib/admin/setClaims.js <uid> <role>
 */
if (!admin.apps.length) {
    // Respect the active emulator environment or default to production
    const projectId = process.env.GCLOUD_PROJECT || process.env.FIREBASE_CONFIG ? JSON.parse(process.env.FIREBASE_CONFIG || '{}').projectId : 'team-chiu-os';
    admin.initializeApp({
        projectId: projectId
    });
}
const uid = process.argv[2];
const role = process.argv[3];
if (!uid || !role) {
    console.log('Usage: node lib/admin/setClaims.js <uid> <staff|trainer|null>');
    process.exit(1);
}
async function setRole() {
    try {
        const claims = role === 'null' ? null : { role };
        await admin.auth().setCustomUserClaims(uid, claims);
        console.log('Successfully updated role claims for the requested account.');
        // Verification check
        const user = await admin.auth().getUser(uid);
        console.log('Role claim verification completed.', { hasClaims: Boolean(user.customClaims) });
    }
    catch (error) {
        console.error('Error setting claims:', error);
    }
}
setRole();
//# sourceMappingURL=setClaims.js.map