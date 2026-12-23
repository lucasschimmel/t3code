/** Who is signed in, as the sidebar footer shows them. */
export function SidebarAccountFace(props: { name: string; imageUrl?: string | undefined }) {
  return (
    <>
      <span
        aria-hidden
        className="flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/15 text-3xs font-semibold text-sidebar-foreground uppercase"
      >
        {props.imageUrl ? (
          <img src={props.imageUrl} alt="" className="size-full object-cover" />
        ) : (
          props.name.slice(0, 1)
        )}
      </span>
      <span dir="auto">{props.name}</span>
    </>
  );
}
