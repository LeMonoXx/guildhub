import type { HistoryEvent } from "@guildhub/contracts";
import { CharacterLink } from "./character-link";
import { FullName } from "./full-name";

export function HistoryName({
  event,
}: {
  readonly event: Pick<HistoryEvent, "slug" | "name" | "surname" | "classId">;
}) {
  return (
    <CharacterLink slug={event.slug} classId={event.classId}>
      <FullName name={event.name} surname={event.surname} />
    </CharacterLink>
  );
}
