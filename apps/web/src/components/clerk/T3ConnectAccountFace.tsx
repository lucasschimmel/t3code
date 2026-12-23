import { useUser } from "@clerk/react";

import { SidebarAccountFace } from "../sidebar/SidebarAccountFace";

/** The T3 Connect account, or `fallbackName` while signed out. Needs Clerk's provider. */
export function T3ConnectAccountFace(props: { fallbackName: string }) {
  const { user } = useUser();
  return user ? (
    <SidebarAccountFace
      name={user.fullName ?? user.primaryEmailAddress?.emailAddress ?? props.fallbackName}
      imageUrl={user.imageUrl}
    />
  ) : (
    <SidebarAccountFace name={props.fallbackName} />
  );
}
