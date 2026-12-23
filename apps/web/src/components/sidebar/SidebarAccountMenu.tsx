import { useAtomValue } from "@effect/atom-react";
import { NAVIGATION_ENTRY_LABELS } from "@t3tools/client-runtime/navigation-entries";
import { useNavigate } from "@tanstack/react-router";
import { T, useGT, useMessages } from "gt-react";
import { BotIcon, CableIcon, ChartNoAxesColumnIcon } from "lucide-react";
import { lazy, Suspense } from "react";

import { hasCloudPublicConfig } from "../../cloud/publicConfig";
import { useHiddenNavigationEntries } from "../../hooks/useHiddenNavigationEntries";
import { useEnvironmentIdentities, usePrimaryEnvironmentId } from "../../state/environments";
import { environmentPresentations } from "../../state/presentation";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "../ui/menu";
import { SidebarMenuButton, useSidebarMobile } from "../ui/sidebar";
import { SidebarAccountFace } from "./SidebarAccountFace";

const T3ConnectAccountFace = lazy(() =>
  import("../clerk/T3ConnectAccountFace").then((module) => ({
    default: module.T3ConnectAccountFace,
  })),
);

/** Without T3 Connect there is no app account, so the agents' own sign-in names the user. */
function useLocalAccountName() {
  const primaryEnvironmentId = usePrimaryEnvironmentId();
  const environments = useEnvironmentIdentities();
  const email = useAtomValue(environmentPresentations.providersByEnvironmentAtom, (byId) =>
    primaryEnvironmentId === null
      ? undefined
      : byId
          .get(primaryEnvironmentId)
          ?.find((provider) => provider.enabled && provider.auth.email?.trim())
          ?.auth.email?.trim(),
  );
  return (
    email ??
    environments.find((environment) => environment.environmentId === primaryEnvironmentId)?.label ??
    null
  );
}

export function SidebarAccountMenu() {
  const gt = useGT();
  const m = useMessages();
  const navigate = useNavigate();
  const { isMobile, setOpenMobile } = useSidebarMobile();
  const [hiddenEntries] = useHiddenNavigationEntries();
  const name = useLocalAccountName() ?? gt`Account`;
  const open = (to: "/usage" | "/settings/providers" | "/settings/connections") => {
    if (isMobile) setOpenMobile(false);
    void navigate({ to });
  };
  return (
    <Menu>
      <MenuTrigger render={<SidebarMenuButton />}>
        {/* Clerk is only mounted when this build has T3 Connect. */}
        {hasCloudPublicConfig() ? (
          <Suspense fallback={<SidebarAccountFace name={name} />}>
            <T3ConnectAccountFace fallbackName={name} />
          </Suspense>
        ) : (
          <SidebarAccountFace name={name} />
        )}
      </MenuTrigger>
      <MenuPopup side="top" align="start" className="min-w-52">
        {hiddenEntries.includes("usage") ? null : (
          <MenuItem onClick={() => open("/usage")}>
            <ChartNoAxesColumnIcon />
            {m(NAVIGATION_ENTRY_LABELS.usage)}
          </MenuItem>
        )}
        <MenuItem onClick={() => open("/settings/providers")}>
          <BotIcon />
          <T>Agent accounts</T>
        </MenuItem>
        <MenuItem onClick={() => open("/settings/connections")}>
          <CableIcon />
          <T>Connections</T>
        </MenuItem>
      </MenuPopup>
    </Menu>
  );
}
