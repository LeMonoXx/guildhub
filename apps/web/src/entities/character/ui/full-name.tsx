interface FullNameProps {
  readonly name: string;
  readonly surname: string;
}

/** Forever only tells characters apart by name and surname together. */
export function FullName({ name, surname }: FullNameProps) {
  return (
    <>
      {name} <span className="character-surname">{surname}</span>
    </>
  );
}
