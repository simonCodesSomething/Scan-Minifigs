const STORAGE_KEY = "scan_minifigs_installation_v1";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SECRET_PATTERN = /^[0-9a-f]{64}$/i;

type InstallationIdentity = {
  installationId: string;
  installationSecret: string;
};

let identityPromise: Promise<InstallationIdentity> | null = null;

function isValidIdentity(value: unknown): value is InstallationIdentity {
  if (value === null || typeof value !== "object") {
    return false;
  }

  const identity = value as Partial<InstallationIdentity>;

  return (
    typeof identity.installationId === "string" &&
    identity.installationId.length === 36 &&
    UUID_PATTERN.test(identity.installationId) &&
    typeof identity.installationSecret === "string" &&
    identity.installationSecret.length === 64 &&
    SECRET_PATTERN.test(identity.installationSecret)
  );
}

async function loadOrCreateIdentity(): Promise<InstallationIdentity> {
  // Load native dependencies only when needed.
  const SecureStore = await import("expo-secure-store");
  const Crypto = await import("expo-crypto");

  const available = await SecureStore.isAvailableAsync();

  if (!available) {
    throw new Error("SecureStore is unavailable.");
  }

  const stored = await SecureStore.getItemAsync(STORAGE_KEY);

  if (stored !== null) {
    let identity: unknown;

    try {
      identity = JSON.parse(stored);
    } catch {
      throw new Error("Stored installation identity is corrupted.");
    }

    if (!isValidIdentity(identity)) {
      throw new Error("Stored installation identity is invalid.");
    }

    return identity;
  }

  // Generate a new identity only when none exists.
  const randomBytes = await Crypto.getRandomBytesAsync(32);

  const secret = Array.from(randomBytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  const identity: InstallationIdentity = {
    installationId: Crypto.randomUUID(),
    installationSecret: secret,
  };

  if (!isValidIdentity(identity)) {
    throw new Error("Generated installation identity is invalid.");
  }

  await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(identity));

  return identity;
}

export function getInstallationIdentity(): Promise<InstallationIdentity> {
  if (!identityPromise) {
    identityPromise = loadOrCreateIdentity().catch((error) => {
      identityPromise = null;
      throw error;
    });
  }

  return identityPromise;
}
