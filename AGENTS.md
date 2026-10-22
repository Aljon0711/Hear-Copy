<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Application structure
- Keep the public landing page at `/`, demo sign-in at `/signin`, and the registration entry at `/signup`; the shared public header keeps entry navigation consistent.
- Public account registration remains informational while authentication is demo-only; do not imply the browser-local workspace is secure production authentication.
- Keep demo workflow eligibility in `src/lib/workflow.ts` and test it independently; reports carry optional incident/review/chat fields so existing browser-local demo data stays compatible.
- Case chat stores explicit participant IDs and is visible only to its participants in the demo UI; never automatically add the anonymous reporter.
