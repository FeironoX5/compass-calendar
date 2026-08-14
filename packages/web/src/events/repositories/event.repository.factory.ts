import { type EventRepository } from "./event.repository.types";

export type EventRepositorySource = "local" | "remote";

type EventRepositoryDependencies = {
  createRemoteEventRepository: () => EventRepository;
};

export function createGetEventRepositorySource() {
  return function getEventRepositorySource(
    _sessionExists?: boolean,
  ): EventRepositorySource {
    return "remote";
  };
}

export function createGetEventRepositoryBySource({
  createRemoteEventRepository,
}: EventRepositoryDependencies) {
  return function getEventRepositoryBySource(
    _source?: EventRepositorySource,
  ): EventRepository {
    return createRemoteEventRepository();
  };
}

export function createGetEventRepository({
  createRemoteEventRepository,
}: EventRepositoryDependencies) {
  const getEventRepositoryBySource = createGetEventRepositoryBySource({
    createRemoteEventRepository,
  });

  return function getEventRepository(
    _sessionExists?: boolean,
  ): EventRepository {
    return getEventRepositoryBySource();
  };
}
