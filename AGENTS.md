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
- Keep reporter–HR conversation separate from group chat so an anonymous reporter is not exposed when HR explicitly adds the reported person or other employees; group chat remains participant-only.
- Approver designation is optional for compatibility with existing demo accounts; levels label accounts without imposing a new sequential approval chain, and approvers never approve their own reports or cases against them.
- Keep the one-document selector in a dedicated case-document component so version selection and document display stay separate from case workflow actions.
- Case workspace uses three fixed-height columns; chat owns a separately scrolling history and fixed composer, while case review and timeline use view controls rather than scrolling.
