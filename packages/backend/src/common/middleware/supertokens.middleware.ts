import cors from "cors";
import SuperTokens from "supertokens-node";
import Dashboard from "supertokens-node/recipe/dashboard";
import Session from "supertokens-node/recipe/session";
import ThirdParty from "supertokens-node/recipe/thirdparty";
import {
  type ProviderInput,
  type TypeInput as ThirdPartyTypeInput,
} from "supertokens-node/recipe/thirdparty/types";
import UserMetadata from "supertokens-node/recipe/usermetadata";
import { APP_NAME } from "@core/constants/core.constants";
import { BaseError } from "@core/errors/errors.base";
import { Status } from "@core/errors/status.codes";
import { GOOGLE_AUTH_SCOPES } from "@backend/auth/services/google/google.auth.scopes";
import { CONFIG } from "@backend/common/constants/config.constants";
import { isGoogleConfigured } from "@backend/common/constants/config.util";
import {
  createGoogleUser,
  handleGoogleSignInUp,
} from "@backend/common/middleware/supertokens.middleware.handlers";

const createGoogleProvider = (
  clientId: string,
  clientSecret: string,
): ProviderInput => ({
  config: {
    thirdPartyId: "google",
    clients: [
      {
        clientType: "web",
        clientId,
        clientSecret,
        scope: GOOGLE_AUTH_SCOPES,
      },
    ],
  },
});

const googleThirdPartyOverride: NonNullable<ThirdPartyTypeInput["override"]> = {
  functions(originalImplementation) {
    return {
      ...originalImplementation,
      async manuallyCreateOrUpdateUser(input) {
        return createGoogleUser(
          input,
          originalImplementation.manuallyCreateOrUpdateUser.bind(
            originalImplementation,
          ),
        );
      },
    };
  },
  apis(originalImplementation) {
    return {
      ...originalImplementation,
      async signInUpPOST(input) {
        // Keep this at the API layer: Compass may need to replace the session
        // SuperTokens creates before Google sync/auth work runs.
        const signInUpPOST = originalImplementation.signInUpPOST;

        if (!signInUpPOST) {
          throw new BaseError(
            "signInUpPOST not implemented",
            "signInUpPOST not implemented",
            Status.BAD_REQUEST,
            true,
          );
        }

        return handleGoogleSignInUp(
          input,
          signInUpPOST.bind(originalImplementation),
        );
      },
    };
  },
};

const getThirdPartyRecipes = (): ReturnType<typeof ThirdParty.init>[] => {
  const clientId = CONFIG.GOOGLE_CLIENT_ID;
  const clientSecret = CONFIG.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret || !isGoogleConfigured(CONFIG)) {
    return [];
  }

  return [
    ThirdParty.init({
      signInAndUpFeature: {
        providers: [createGoogleProvider(clientId, clientSecret)],
      },
      override: googleThirdPartyOverride,
    }),
  ];
};

const getSupertokensApiDomain = () => new URL(CONFIG.BASEURL).origin;

const getSupertokensWebsiteDomain = () => new URL(CONFIG.FRONTEND_URL).origin;

const getSupertokensAllowedOrigins = () =>
  CONFIG.ORIGINS_ALLOWED.length > 0
    ? CONFIG.ORIGINS_ALLOWED
    : [getSupertokensWebsiteDomain()];

export const initSupertokens = () => {
  SuperTokens.init({
    appInfo: {
      appName: APP_NAME,
      apiBasePath: "/api",
      apiDomain: getSupertokensApiDomain(),
      websiteBasePath: "/login",
      websiteDomain: getSupertokensWebsiteDomain(),
    },
    supertokens: {
      connectionURI: CONFIG.SUPERTOKENS_URI,
      apiKey: CONFIG.SUPERTOKENS_KEY,
    },
    framework: "express",
    recipeList: [
      // see added endpoints
      // https://app.swaggerhub.com/apis/supertokens/FDI/3.0.0
      // https://supertokens.com/docs/references/fdi/introduction
      ...getThirdPartyRecipes(),
      Dashboard.init(),
      // No Session override: signout needs no Compass-side cleanup since the
      // legacy sync-metadata restart flags were retired with user.google.
      Session.init(),
      UserMetadata.init(),
    ],
  });
};

export const supertokensCors = () =>
  cors({
    origin: getSupertokensAllowedOrigins(),
    allowedHeaders: [
      "content-type",
      "st-auth-mode",
      ...SuperTokens.getAllCORSHeaders(),
    ],
    credentials: true,
  });
