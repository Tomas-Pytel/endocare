export class ApiError extends Error {
  constructor(public readonly status: number) {
    super(`API request failed with status ${status}.`);
    this.name = "ApiError";
  }
}

const defaultWriteMessages: Record<number, string> = {
  400: "Skontrolujte zadané údaje.",
  403: "Na túto akciu nemáte oprávnenie.",
  404: "Záznam sa nenašiel.",
  409: "Akciu sa nepodarilo vykonať.",
};

function translateWriteError(
  error: unknown,
  messageOverrides: Partial<Record<number, string>> = {},
): never {
  if (!(error instanceof ApiError)) {
    throw error;
  }

  const messages = { ...defaultWriteMessages, ...messageOverrides };
  throw new Error(
    messages[error.status] ?? "Akciu sa nepodarilo vykonať.",
  );
}

export async function handleWrite<T>(
  request: Promise<T>,
  messageOverrides?: Partial<Record<number, string>>,
): Promise<T> {
  try {
    return await request;
  } catch (error) {
    translateWriteError(error, messageOverrides);
  }
}

function redirectOnUnauthorized(response: Response): void {
  if (response.status === 401 && typeof window !== "undefined") {
    window.location.replace("/prihlasenie");
  }
}

export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(path, {
    method: "GET",
    credentials: "include",
  });

  redirectOnUnauthorized(response);

  if (!response.ok) {
    throw new ApiError(response.status);
  }

  return (await response.json()) as T;
}

export async function apiSend<T>(
  method: "POST" | "PUT",
  path: string,
  body?: unknown,
): Promise<T> {
  const response = await fetch(path, {
    method,
    credentials: "include",
    ...(body === undefined
      ? {}
      : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
  });

  redirectOnUnauthorized(response);

  if (!response.ok) {
    throw new ApiError(response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
