import type { PartyMember } from "@guildhub/contracts";
import { FullName } from "../../../entities/character";
import { useLocale } from "../../../shared/i18n";
import { formatRelativeTime } from "../../../shared/lib";
import type { MemberToken } from "../model/map-layout";
import { MemberAvatar } from "./member-avatar";
import { PartyIcon } from "./party-icon";

interface MapTokenProps {
  readonly token: MemberToken;
  readonly member: PartyMember;
  readonly order: number;
  readonly lit: boolean;
  readonly dimmed: boolean;
  readonly onHover: (on: boolean) => void;
  readonly onSelect: () => void;
}

export function MapToken({
  token,
  member,
  order,
  lit,
  dimmed,
  onHover,
  onSelect,
}: MapTokenProps) {
  const { t, locale } = useLocale();
  const hover = (on: boolean) => () => {
    onHover(on);
  };
  return (
    <button
      type="button"
      className="party-token"
      data-lit={lit}
      data-dimmed={dimmed}
      style={{
        left: `${String(token.point.x * 100)}%`,
        top: `${String(token.point.y * 100)}%`,
        ["--order" as string]: String(order),
      }}
      aria-label={t("party.tokenLabel", {
        name: `${member.name} ${member.surname}`,
        level: member.level,
        area: token.place.dungeon
          ? t(`dungeon.${token.place.dungeon.key}`)
          : (member.focus?.area ?? ""),
      })}
      onClick={onSelect}
      onPointerEnter={hover(true)}
      onPointerLeave={hover(false)}
      onFocus={hover(true)}
      onBlur={hover(false)}
    >
      <span className="party-token-body">
        <span className="party-token-pulse" aria-hidden="true" />
        <MemberAvatar member={member} />
        <span className="party-token-tip" aria-hidden="true">
          <strong style={{ color: `var(--class-${member.classId})` }}>
            <FullName name={member.name} surname={member.surname} />
          </strong>
          <span>
            {t("party.level", { level: member.level })}
            {member.focus !== undefined && ` · ${member.focus.area}`}
          </span>
          <span className="party-token-roles">
            {member.roles.map((role) => (
              <PartyIcon key={role} icon={role} />
            ))}
          </span>
          {member.lastLoginAt !== undefined && (
            <span className="muted">
              {t("party.seen", {
                when: formatRelativeTime(member.lastLoginAt, locale),
              })}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}
