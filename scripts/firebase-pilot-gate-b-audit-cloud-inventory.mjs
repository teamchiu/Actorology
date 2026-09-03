import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const firebaseAuth = require("firebase-tools/lib/auth");
const { Client } = require("firebase-tools/lib/apiv2");
const hostingApi = require("firebase-tools/lib/hosting/api");

const projectId = "actorlogy-pilot-kr-01";
const projectNumber = "157749312265";
const appId = "1:157749312265:web:4a1035e9f5fb5dda9c31d8";
const siteId = projectId;
const quotaHeaders = { "x-goog-user-project": projectId };

function safeError(error) {
  return {
    status: Number.isInteger(error?.status) ? error.status : null,
    code: typeof error?.code === "string" ? error.code : null,
    message:
      typeof error?.message === "string"
        ? error.message.replace(/Bearer\s+\S+/gi, "Bearer [REDACTED]").slice(0, 500)
        : "UNKNOWN_ERROR",
  };
}

async function probe(run) {
  try {
    return { status: "VERIFIED", value: await run() };
  } catch (error) {
    return { status: "UNVERIFIED", error: safeError(error) };
  }
}

const account = firebaseAuth.getProjectDefaultAccount(process.cwd());
if (!account) {
  console.log(JSON.stringify({ status: "BLOCKED", reason: "NO_FIREBASE_CLI_ACCOUNT" }, null, 2));
  process.exitCode = 2;
} else {
  firebaseAuth.setActiveAccount({}, account);
  process.env.GOOGLE_CLOUD_QUOTA_PROJECT = projectId;

  const resourceManager = new Client({
    urlPrefix: "https://cloudresourcemanager.googleapis.com",
    apiVersion: "v1",
    auth: true,
  });
  const billing = new Client({
    urlPrefix: "https://cloudbilling.googleapis.com",
    apiVersion: "v1",
    auth: true,
  });
  const serviceUsage = new Client({
    urlPrefix: "https://serviceusage.googleapis.com",
    apiVersion: "v1",
    auth: true,
  });
  const identityAdmin = new Client({
    urlPrefix: "https://identitytoolkit.googleapis.com",
    apiVersion: "admin/v2",
    auth: true,
  });
  const identity = new Client({
    urlPrefix: "https://identitytoolkit.googleapis.com",
    apiVersion: "v1",
    auth: true,
  });
  const firestore = new Client({
    urlPrefix: "https://firestore.googleapis.com",
    apiVersion: "v1",
    auth: true,
  });
  const appCheck = new Client({
    urlPrefix: "https://firebaseappcheck.googleapis.com",
    apiVersion: "v1",
    auth: true,
  });
  const hosting = new Client({
    urlPrefix: "https://firebasehosting.googleapis.com",
    apiVersion: "v1beta1",
    auth: true,
  });
  const functionsV1 = new Client({
    urlPrefix: "https://cloudfunctions.googleapis.com",
    apiVersion: "v1",
    auth: true,
  });
  const functionsV2 = new Client({
    urlPrefix: "https://cloudfunctions.googleapis.com",
    apiVersion: "v2",
    auth: true,
  });
  const runV2 = new Client({
    urlPrefix: "https://run.googleapis.com",
    apiVersion: "v2",
    auth: true,
  });

  const result = {
    audit: "GATE_B_READ_ONLY_CLOUD_INVENTORY",
    observedAt: new Date().toISOString(),
    target: { projectId, projectNumber, appId, siteId },
    credentialHandling: "Firebase CLI account selected internally; access and refresh tokens are never printed or persisted by this script.",
    project: await probe(async () => {
      const response = await resourceManager.get(`/projects/${projectId}`, { headers: quotaHeaders });
      return {
        projectId: response.body.projectId,
        projectNumber: response.body.projectNumber,
        lifecycleState: response.body.lifecycleState,
      };
    }),
    billing: await probe(async () => {
      const response = await billing.get(`/projects/${projectId}/billingInfo`, { headers: quotaHeaders });
      return {
        billingEnabled: response.body.billingEnabled === true,
        billingAccountName: response.body.billingAccountName ?? null,
      };
    }),
    billingWithoutTargetQuotaHeader: await probe(async () => {
      const response = await billing.get(`/projects/${projectId}/billingInfo`, { ignoreQuotaProject: true });
      return {
        billingEnabled: response.body.billingEnabled === true,
        billingAccountName: response.body.billingAccountName ?? null,
      };
    }),
    serviceUsage: await probe(async () => {
      const serviceNames = [
        "cloudbilling.googleapis.com",
        "cloudfunctions.googleapis.com",
        "run.googleapis.com",
        "firebaseappcheck.googleapis.com",
      ];
      const services = [];
      for (const serviceName of serviceNames) {
        const response = await serviceUsage.get(
          `/projects/${projectNumber}/services/${serviceName}`,
          { headers: quotaHeaders },
        );
        services.push({ name: serviceName, state: response.body.state ?? null });
      }
      return services;
    }),
    firestoreRootCollections: await probe(async () => {
      const response = await firestore.post(
        `/projects/${projectId}/databases/(default)/documents:listCollectionIds`,
        { pageSize: 100 },
        { headers: quotaHeaders },
      );
      const collectionIds = response.body.collectionIds ?? [];
      return {
        rootCollectionCount: collectionIds.length,
        rootDocumentPresence: collectionIds.length === 0 ? "NONE" : "PRESENT_OR_REQUIRES_DEEPER_AUDIT",
        nextPageTokenPresent: Boolean(response.body.nextPageToken),
      };
    }),
    identityPlatformConfig: await probe(async () => {
      const response = await identityAdmin.get(`/projects/${projectId}/config`, { headers: quotaHeaders });
      const body = response.body;
      return {
        subtype: body.subtype ?? null,
        emailEnabled: body.signIn?.email?.enabled === true,
        passwordRequired: body.signIn?.email?.passwordRequired === true,
        phoneEnabled: body.signIn?.phoneNumber?.enabled === true,
        anonymousEnabled: body.signIn?.anonymous?.enabled === true,
      };
    }),
    identityProviders: {
      defaultSupported: await probe(async () => {
        const response = await identityAdmin.get(`/projects/${projectId}/defaultSupportedIdpConfigs`, { headers: quotaHeaders });
        return (response.body.idpConfigs ?? []).map((item) => ({ name: item.name, enabled: item.enabled === true }));
      }),
      oauth: await probe(async () => {
        const response = await identityAdmin.get(`/projects/${projectId}/oauthIdpConfigs`, { headers: quotaHeaders });
        return (response.body.oauthIdpConfigs ?? []).map((item) => ({ name: item.name, enabled: item.enabled === true }));
      }),
      saml: await probe(async () => {
        const response = await identityAdmin.get(`/projects/${projectId}/inboundSamlConfigs`, { headers: quotaHeaders });
        return (response.body.inboundSamlConfigs ?? []).map((item) => ({ name: item.name, enabled: item.enabled === true }));
      }),
    },
    authUsers: await probe(async () => {
      const response = await identity.get(`/projects/${projectId}/accounts:batchGet`, {
        headers: quotaHeaders,
        queryParams: { maxResults: "1" },
      });
      const users = response.body.users ?? [];
      return {
        firstPageCount: users.length,
        nextPageTokenPresent: Boolean(response.body.nextPageToken),
        exactZero: users.length === 0 && !response.body.nextPageToken,
      };
    }),
    functions: {
      gen1: await probe(async () => {
        const response = await functionsV1.get(`/projects/${projectId}/locations/-/functions`, {
          headers: quotaHeaders,
          queryParams: { pageSize: "1" },
        });
        return { firstPageCount: (response.body.functions ?? []).length, nextPageTokenPresent: Boolean(response.body.nextPageToken) };
      }),
      gen2: await probe(async () => {
        const response = await functionsV2.get(`/projects/${projectId}/locations/-/functions`, {
          headers: quotaHeaders,
          queryParams: { pageSize: "1" },
        });
        return { firstPageCount: (response.body.functions ?? []).length, nextPageTokenPresent: Boolean(response.body.nextPageToken) };
      }),
      cloudRun: await probe(async () => {
        const response = await runV2.get(`/projects/${projectId}/locations/-/services`, {
          headers: quotaHeaders,
          queryParams: { pageSize: "1" },
        });
        return { firstPageCount: (response.body.services ?? []).length, nextPageTokenPresent: Boolean(response.body.nextPageToken) };
      }),
    },
    hosting: {
      liveChannel: await probe(async () => {
        const channel = await hostingApi.getChannel(projectId, siteId, "live");
        return channel
          ? { exists: true, releaseName: channel.release?.name ?? null, updateTime: channel.updateTime ?? null }
          : { exists: false, releaseName: null, updateTime: null };
      }),
      releases: await probe(async () => {
        const response = await hosting.get(`/projects/-/sites/${siteId}/channels/live/releases`, {
          headers: quotaHeaders,
          queryParams: { pageSize: "10" },
        });
        const releases = response.body.releases ?? [];
        return {
          count: releases.length,
          nextPageTokenPresent: Boolean(response.body.nextPageToken),
          types: releases.map((release) => release.type ?? "TYPE_UNSPECIFIED"),
        };
      }),
      versions: await probe(async () => {
        const versions = await hostingApi.listVersions(siteId);
        return {
          count: versions.length,
          statuses: versions.map((version) => version.status ?? "STATUS_UNSPECIFIED"),
        };
      }),
    },
    appCheck: {
      services: await probe(async () => {
        const response = await appCheck.get(`/projects/${projectNumber}/services`, { headers: quotaHeaders });
        return (response.body.services ?? []).map((service) => ({
          name: service.name,
          enforcementMode: service.enforcementMode ?? null,
        }));
      }),
      recaptchaEnterprise: await probe(async () => {
        const response = await appCheck.get(
          `/projects/${projectNumber}/apps/${appId}/recaptchaEnterpriseConfig`,
          { headers: quotaHeaders },
        );
        return {
          registered: true,
          name: response.body.name ?? null,
          tokenTtl: response.body.tokenTtl ?? null,
          siteKeyPresent: Boolean(response.body.siteKey),
        };
      }),
    },
    iam: await probe(async () => {
      const response = await resourceManager.post(`/projects/${projectId}:getIamPolicy`, {}, { headers: quotaHeaders });
      const bindings = response.body.bindings ?? [];
      const targetBindings = bindings.filter((binding) => binding.role === "roles/firebaseappcheck.tokenVerifier");
      return {
        targetRole: "roles/firebaseappcheck.tokenVerifier",
        targetBindingCount: targetBindings.length,
        targetMemberCount: targetBindings.reduce((total, binding) => total + (binding.members?.length ?? 0), 0),
        allBindingCount: bindings.length,
        firebaseManagedServiceAccountBindingCount: bindings.filter((binding) =>
          (binding.members ?? []).some((member) =>
            /^serviceAccount:service-\d+@(gcp-sa-|firebase|serverless-robot-prod)/.test(member),
          ),
        ).length,
      };
    }),
  };

  console.log(JSON.stringify(result, null, 2));
}
