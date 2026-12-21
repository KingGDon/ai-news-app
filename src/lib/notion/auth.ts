import type { OAuthClientProvider } from "@modelcontextprotocol/sdk/client/auth.js";
import type {
  OAuthClientInformationMixed,
  OAuthClientMetadata,
  OAuthTokens,
} from "@modelcontextprotocol/sdk/shared/auth.js";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { notionConnections } from "@/db/schema";
import { decrypt, encrypt } from "./crypto";

export const NOTION_MCP_URL = "https://mcp.notion.com/mcp";

/** Notion 연결이 없거나 만료되어 사용자가 다시 승인해야 한다. */
export class NotionAuthRequired extends Error {}

export function redirectUri() {
  const uri = process.env.NOTION_OAUTH_REDIRECT_URI;
  if (!uri) throw new Error("NOTION_OAUTH_REDIRECT_URI 환경변수가 설정되지 않았습니다.");
  return uri;
}

// 호스팅 MCP 서버는 동적 클라이언트 등록(DCR)을 쓰므로 client id/secret을 미리 발급받지 않는다.
export function clientMetadata(): OAuthClientMetadata {
  return {
    client_name: "AI 뉴스 수집기",
    redirect_uris: [redirectUri()],
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: "none",
  };
}

// refresh token을 갱신하려면 발급받은 client 정보가 필요하므로 함께 암호화해 둔다.
type Stored = { tokens: OAuthTokens; client: OAuthClientInformationMixed };

export async function saveConnection(userId: string, { tokens, client }: Stored) {
  const values = {
    accessToken: encrypt(tokens.access_token),
    refreshToken: encrypt(JSON.stringify({ tokens, client })),
    tokenExpiresAt: tokens.expires_in
      ? new Date(Date.now() + tokens.expires_in * 1000)
      : null,
  };
  await db
    .insert(notionConnections)
    .values({ userId, ...values })
    .onConflictDoUpdate({
      target: notionConnections.userId,
      set: { ...values, updatedAt: new Date() },
    });
}

async function loadConnection(userId: string): Promise<Stored | null> {
  const [row] = await db
    .select({ secret: notionConnections.refreshToken })
    .from(notionConnections)
    .where(eq(notionConnections.userId, userId))
    .limit(1);
  return row?.secret ? (JSON.parse(decrypt(row.secret)) as Stored) : null;
}

/** 저장된 토큰으로 MCP에 접속하는 provider. 만료되면 SDK가 갱신해 saveTokens를 호출한다. */
export async function storedAuthProvider(userId: string): Promise<OAuthClientProvider> {
  let stored = await loadConnection(userId);
  if (!stored) throw new NotionAuthRequired();

  return {
    redirectUrl: redirectUri(),
    clientMetadata: clientMetadata(),
    clientInformation: () => stored?.client,
    tokens: () => stored?.tokens,
    async saveTokens(tokens) {
      if (!stored) throw new NotionAuthRequired();
      // 새 refresh token이 없으면 기존 것을 유지한다.
      stored = { ...stored, tokens: { ...stored.tokens, ...tokens } };
      await saveConnection(userId, stored);
    },
    async invalidateCredentials(scope) {
      if (scope === "verifier" || scope === "discovery") return;
      stored = null;
      await db.delete(notionConnections).where(eq(notionConnections.userId, userId));
    },
    // 서버에서는 브라우저를 열 수 없으므로 호출자에게 재연결이 필요하다고 알린다.
    redirectToAuthorization() {
      throw new NotionAuthRequired();
    },
    saveCodeVerifier() {},
    codeVerifier() {
      throw new NotionAuthRequired();
    },
  };
}
