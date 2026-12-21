import { randomBytes } from "node:crypto";
import { auth, type OAuthClientProvider } from "@modelcontextprotocol/sdk/client/auth.js";
import type {
  OAuthClientInformationMixed,
  OAuthTokens,
} from "@modelcontextprotocol/sdk/shared/auth.js";
import { clientMetadata, NOTION_MCP_URL, redirectUri, saveConnection } from "./auth";
import { decrypt, encrypt } from "./crypto";

export const OAUTH_COOKIE = "notion_oauth";

// Notion 승인 화면을 다녀오는 동안 암호화 쿠키에 보관하는 값
type Pending = {
  userId: string;
  articleId: string | null;
  state: string;
  codeVerifier: string;
  client?: OAuthClientInformationMixed;
};

function provider(pending: Pending) {
  const result: { authorizationUrl?: URL; tokens?: OAuthTokens } = {};
  const oauth: OAuthClientProvider = {
    redirectUrl: redirectUri(),
    clientMetadata: clientMetadata(),
    state: () => pending.state,
    clientInformation: () => pending.client,
    saveClientInformation: (client) => void (pending.client = client),
    tokens: () => result.tokens,
    saveTokens: (tokens) => void (result.tokens = tokens),
    redirectToAuthorization: (url) => void (result.authorizationUrl = url),
    saveCodeVerifier: (verifier) => void (pending.codeVerifier = verifier),
    codeVerifier: () => pending.codeVerifier,
  };
  return { oauth, result };
}

export async function startOAuth(userId: string, articleId: string | null) {
  const pending: Pending = {
    userId,
    articleId,
    state: randomBytes(24).toString("base64url"),
    codeVerifier: "",
  };
  const { oauth, result } = provider(pending);
  await auth(oauth, { serverUrl: NOTION_MCP_URL });
  if (!result.authorizationUrl) throw new Error("Notion 승인 주소를 만들지 못했습니다.");
  return {
    authorizationUrl: result.authorizationUrl,
    cookie: encrypt(JSON.stringify(pending)),
  };
}

/** state와 사용자가 일치할 때만 토큰을 교환해 저장한다. */
export async function finishOAuth(
  userId: string,
  cookie: string,
  state: string,
  code: string,
) {
  const pending = JSON.parse(decrypt(cookie)) as Pending;
  if (pending.userId !== userId || pending.state !== state) {
    throw new Error("OAuth state가 일치하지 않습니다.");
  }
  const { oauth, result } = provider(pending);
  await auth(oauth, { serverUrl: NOTION_MCP_URL, authorizationCode: code });
  if (!result.tokens || !pending.client) throw new Error("Notion 토큰을 받지 못했습니다.");
  await saveConnection(userId, { tokens: result.tokens, client: pending.client });
  return { articleId: pending.articleId };
}
