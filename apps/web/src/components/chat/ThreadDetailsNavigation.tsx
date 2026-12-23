import { NAVIGATION_ENTRY_LABELS } from "@t3tools/client-runtime/navigation-entries";
import { useNavigate } from "@tanstack/react-router";
import { useMessages } from "gt-react";

import { useHiddenNavigationEntries } from "../../hooks/useHiddenNavigationEntries";
import { useIssuesSupported, usePullRequestsSupported } from "../../state/environments";
import { readIssueListPreferences } from "../issue/issueListPreferences";
import { IssueGlyph } from "../issue/issuePresentation";
import { PullRequestGlyph } from "../pullRequest/pullRequestIcons";
import { readPullRequestListPreferences } from "../pullRequest/pullRequestListPreferences";
import { ThreadDetailsControl } from "./ThreadDetailsControl";
import {
  THREAD_DETAILS_PANEL_ICON_CLASS,
  THREAD_DETAILS_PANEL_LABEL_CLASS,
} from "./threadDetailsPanelStyles";

/** Links to the pull request and issue lists of every project. */
export function ThreadDetailsNavigation() {
  const m = useMessages();
  const navigate = useNavigate();
  const pullRequestsSupported = usePullRequestsSupported();
  const issuesSupported = useIssuesSupported();
  const [hiddenEntries] = useHiddenNavigationEntries();
  return (
    <>
      {pullRequestsSupported && !hiddenEntries.includes("pullRequests") ? (
        <ThreadDetailsControl
          onClick={() =>
            void navigate({ to: "/pull-requests", search: readPullRequestListPreferences() })
          }
        >
          <PullRequestGlyph.pullRequest className={THREAD_DETAILS_PANEL_ICON_CLASS} aria-hidden />
          <span className={THREAD_DETAILS_PANEL_LABEL_CLASS}>
            {m(NAVIGATION_ENTRY_LABELS.pullRequests)}
          </span>
        </ThreadDetailsControl>
      ) : null}
      {issuesSupported && !hiddenEntries.includes("issues") ? (
        <ThreadDetailsControl
          onClick={() => void navigate({ to: "/issues", search: readIssueListPreferences() })}
        >
          <IssueGlyph.issue className={THREAD_DETAILS_PANEL_ICON_CLASS} aria-hidden />
          <span className={THREAD_DETAILS_PANEL_LABEL_CLASS}>
            {m(NAVIGATION_ENTRY_LABELS.issues)}
          </span>
        </ThreadDetailsControl>
      ) : null}
    </>
  );
}
