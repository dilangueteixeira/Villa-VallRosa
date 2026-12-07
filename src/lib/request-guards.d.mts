export type JsonBodyResult<T> = { data: T } | { response: Response };

export function readJsonBody<T>(request: Request, maxBytes: number): Promise<JsonBodyResult<T>>;
export function isUuid(value: unknown): value is string;
export function isIsoDateTime(value: unknown): value is string;
export function isSameOrigin(request: Request): boolean;
export function adminSessionCookie(token: string, maxAge: number): string;
export function readAdminSession(request: Request): string | null;
export function clearAdminSessionCookie(): string;
export function privateJson<T>(body: T, init?: ResponseInit): Response;
export function safeErrorTag(error: unknown): string;
