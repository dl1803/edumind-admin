export function TableEmail({ email }: { email?: string | null }) {
  if (!email) return <span className="text-neutral-600">—</span>;

  const at = email.indexOf("@");
  return (
    <span className="block text-xs leading-[18px] text-neutral-600 [overflow-wrap:anywhere]" title={email}>
      {at > 0 ? <>{email.slice(0, at)}<wbr />{email.slice(at)}</> : email}
    </span>
  );
}
