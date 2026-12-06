import type { PartyMember } from "@guildhub/contracts";
import { CharacterLink, FullName } from "../../../entities/character";
import { MemberAvatar } from "./member-avatar";

interface MemberChipProps {
  readonly member: PartyMember;
  readonly highlighted?: boolean;
}

export function MemberChip({ member, highlighted = false }: MemberChipProps) {
  return (
    <span className="party-chip" data-highlighted={highlighted}>
      <MemberAvatar member={member} />
      <CharacterLink slug={member.slug} classId={member.classId}>
        <FullName name={member.name} surname={member.surname} />
      </CharacterLink>
    </span>
  );
}
