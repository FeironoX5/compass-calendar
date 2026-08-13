import { ObjectId } from "mongodb";
import { getUserIdMappingStore } from "@backend/auth/ports/supertokens.registry";
import { type GoogleSignInSuccess } from "@backend/auth/services/google/google.auth.types";
import { type CreateGoogleSignInResponse } from "./supertokens.middleware.types";

export async function ensureExternalUserIdMapping(
  recipeUserId: string,
): Promise<string> {
  const existingMapping = await getUserIdMappingStore().getUserIdMapping({
    userId: recipeUserId,
    userIdType: "SUPERTOKENS",
  });

  if (existingMapping.status === "OK") {
    return existingMapping.externalUserId;
  }

  const externalUserId = new ObjectId().toString();
  await getUserIdMappingStore().createUserIdMapping({
    superTokensUserId: recipeUserId,
    externalUserId,
  });

  return externalUserId;
}

export function createGoogleSignInSuccess(
  response: CreateGoogleSignInResponse,
): GoogleSignInSuccess | null {
  if (response.status !== "OK") return null;

  return {
    providerUser: response.rawUserInfoFromProvider.fromIdTokenPayload,
    oAuthTokens: response.oAuthTokens,
    createdNewRecipeUser: response.createdNewRecipeUser,
    recipeUserId: response.session?.getUserId() ?? response.user.id,
    loginMethodsLength: response.user.loginMethods.length,
  };
}
