import supertokens from "supertokens-node";
import Session from "supertokens-node/recipe/session";
import { type SessionContainerInterface } from "supertokens-node/recipe/session/types";
import { type RecipeInterface as ThirdPartyRecipeInterface } from "supertokens-node/recipe/thirdparty/types";
import { googleAuthService } from "@backend/auth/services/google/google.auth.service";
import { type GoogleSignInSuccess } from "@backend/auth/services/google/google.auth.types";
import {
  createGoogleSignInSuccess,
  ensureExternalUserIdMapping,
} from "@backend/common/middleware/supertokens.middleware.util";
import userService from "@backend/user/services/user.service";
import {
  type CreateGoogleSignInResponse,
  type CreateGoogleUserFn,
  type ThirdPartySignInUpInput,
  type ThirdPartySignInUpPostFn,
} from "./supertokens.middleware.types";

async function replaceSessionWithCompassUser(
  input: { options: { req: unknown; res: unknown } },
  currentSession: SessionContainerInterface,
  compassUserId: string,
) {
  const compassSession = await Session.createNewSession(
    input.options.req,
    input.options.res,
    "public",
    supertokens.convertToRecipeUserId(compassUserId),
  );

  await Session.revokeSession(currentSession.getHandle());

  return compassSession;
}

// If this Google account already maps to a Compass user, swap the temporary SuperTokens session for theirs and remap `success` (recipeUserId).
async function maybeRemapGoogleSignInToCompassSession(
  input: ThirdPartySignInUpInput,
  response: Awaited<ReturnType<ThirdPartySignInUpPostFn>>,
  success: GoogleSignInSuccess,
): Promise<{
  response: Awaited<ReturnType<ThirdPartySignInUpPostFn>>;
  success: GoogleSignInSuccess;
}> {
  const connectedCompassUserId = await userService.getCanonicalCompassUserId({
    email: success.providerUser.email,
    googleUserId: success.providerUser.sub,
  });

  if (
    input.session ||
    !connectedCompassUserId ||
    response.status !== "OK" ||
    response.session.getUserId() === connectedCompassUserId
  ) {
    return { response, success };
  }

  const session = await replaceSessionWithCompassUser(
    input,
    response.session,
    connectedCompassUserId,
  );

  const responseWithCompassSession = { ...response, session };
  const successAfterSessionRemap = createGoogleSignInSuccess(
    responseWithCompassSession as CreateGoogleSignInResponse,
  );
  if (!successAfterSessionRemap) {
    throw new Error(
      "Missing Google sign-in success after Compass session replacement",
    );
  }

  return {
    response: responseWithCompassSession,
    success: successAfterSessionRemap,
  };
}

export async function createGoogleUser(
  input: Parameters<CreateGoogleUserFn>[0],
  originalCreateGoogleUser: CreateGoogleUserFn,
): Promise<
  Awaited<ReturnType<ThirdPartyRecipeInterface["manuallyCreateOrUpdateUser"]>>
> {
  const response = await originalCreateGoogleUser(input);

  if (response.status !== "OK") {
    return response;
  }

  await ensureExternalUserIdMapping(response.recipeUserId.getAsString());

  return response;
}

export async function handleGoogleSignInUp(
  input: ThirdPartySignInUpInput,
  originalSignInUpPOST: ThirdPartySignInUpPostFn,
): Promise<Awaited<ReturnType<ThirdPartySignInUpPostFn>>> {
  const response = await originalSignInUpPOST(input);
  const success = createGoogleSignInSuccess(
    response as CreateGoogleSignInResponse,
  );

  if (!success) {
    return response;
  }

  const remapped = await maybeRemapGoogleSignInToCompassSession(
    input,
    response,
    success,
  );

  await googleAuthService.handleGoogleAuth(remapped.success, {
    hasExistingSession: Boolean(input.session),
  });

  return remapped.response;
}
