import { type Credentials, type TokenPayload } from "google-auth-library";
import {
  type APIInterface as SessionAPIInterface,
  type SessionContainerInterface,
} from "supertokens-node/recipe/session/types";
import {
  type APIInterface as ThirdPartyAPIInterface,
  type RecipeInterface as ThirdPartyRecipeInterface,
} from "supertokens-node/recipe/thirdparty/types";

export type ThirdPartySignInUpPostFn = NonNullable<
  ThirdPartyAPIInterface["signInUpPOST"]
>;
type ThirdPartySignInUpResponse = Awaited<ReturnType<ThirdPartySignInUpPostFn>>;
type ThirdPartySignInUpSuccess = Extract<
  ThirdPartySignInUpResponse,
  { status: "OK" }
>;
type GoogleThirdPartySignInUpSuccess = ThirdPartySignInUpSuccess & {
  rawUserInfoFromProvider: { fromIdTokenPayload: TokenPayload };
  oAuthTokens: Pick<Credentials, "refresh_token" | "access_token" | "scope">;
  user: { id: string; loginMethods: unknown[] };
  session?: SessionContainerInterface;
};

export type ThirdPartySignInUpInput = Parameters<ThirdPartySignInUpPostFn>[0];
export type CreateGoogleSignInResponse =
  | { status: Exclude<ThirdPartySignInUpResponse["status"], "OK"> }
  | GoogleThirdPartySignInUpSuccess;
export type CreateGoogleUserFn =
  ThirdPartyRecipeInterface["manuallyCreateOrUpdateUser"];

export type SessionSignOutPOSTFn = NonNullable<
  SessionAPIInterface["signOutPOST"]
>;
