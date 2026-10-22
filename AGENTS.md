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
