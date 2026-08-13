import { faker } from "@faker-js/faker";
import { registerUserIdMappingStore } from "@backend/auth/ports/supertokens.registry";
import { createInMemoryUserIdMappingStore } from "@backend/auth/ports/supertokens.stores";
import {
  createGoogleSignInSuccess,
  ensureExternalUserIdMapping,
} from "@backend/common/middleware/supertokens.middleware.util";
import { beforeEach, describe, expect, it } from "bun:test";

describe("supertokens.middleware.util", () => {
  beforeEach(() => {
    registerUserIdMappingStore(createInMemoryUserIdMappingStore());
  });

  describe("ensureExternalUserIdMapping", () => {
    it("returns the existing external user id mapping", async () => {
      const recipeUserId = faker.database.mongodbObjectId();
      const externalUserId = faker.database.mongodbObjectId();
      const store = createInMemoryUserIdMappingStore();
      await store.createUserIdMapping({
        superTokensUserId: recipeUserId,
        externalUserId,
      });
      registerUserIdMappingStore(store);

      await expect(ensureExternalUserIdMapping(recipeUserId)).resolves.toBe(
        externalUserId,
      );
    });

    it("creates a new external user id mapping when one does not exist", async () => {
      const recipeUserId = faker.database.mongodbObjectId();

      const externalUserId = await ensureExternalUserIdMapping(recipeUserId);

      expect(externalUserId).toMatch(/^[a-f0-9]{24}$/);
      await expect(ensureExternalUserIdMapping(recipeUserId)).resolves.toBe(
        externalUserId,
      );
    });
  });

  describe("createGoogleSignInSuccess", () => {
    it("returns null for non-OK responses", () => {
      expect(
        createGoogleSignInSuccess({
          status: "SIGN_IN_UP_NOT_ALLOWED",
        } as Parameters<typeof createGoogleSignInSuccess>[0]),
      ).toBeNull();
    });

    it("embeds reconnect fallback user id into the auth success payload", () => {
      const recipeUserId = faker.database.mongodbObjectId();
      const success = createGoogleSignInSuccess({
        status: "OK",
        rawUserInfoFromProvider: {
          fromIdTokenPayload: {
            sub: faker.string.uuid(),
            email: faker.internet.email(),
          },
        },
        oAuthTokens: {
          refresh_token: faker.string.uuid(),
          access_token: faker.internet.jwt(),
        },
        createdNewRecipeUser: false,
        user: {
          id: recipeUserId,
          loginMethods: [{}],
        },
      } as Parameters<typeof createGoogleSignInSuccess>[0]);

      expect(success).toMatchObject({
        createdNewRecipeUser: false,
        recipeUserId,
        loginMethodsLength: 1,
      });
    });
  });
});
