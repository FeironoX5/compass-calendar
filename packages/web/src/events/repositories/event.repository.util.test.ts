import {
  createGetEventRepository,
  createGetEventRepositorySource,
} from "./event.repository.factory";
import { RemoteEventRepository } from "./remote.event.repository";
import { describe, expect, it } from "bun:test";

describe("event repository selection", () => {
  it("always uses the Google-backed remote source", () => {
    const getSource = createGetEventRepositorySource();
    expect(getSource(false)).toBe("remote");
    expect(getSource(true)).toBe("remote");
  });

  it("always constructs a remote repository", () => {
    const getRepository = createGetEventRepository({
      createRemoteEventRepository: () => new RemoteEventRepository(),
    });

    expect(getRepository(false)).toBeInstanceOf(RemoteEventRepository);
    expect(getRepository(true)).toBeInstanceOf(RemoteEventRepository);
  });
});
