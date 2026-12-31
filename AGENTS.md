<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Lab result colour is decided by `classifyValue` in src/lib/classify.ts whenever the printed range can be parsed; the AI's status is only a fallback. Why: the lab's own range must win, deterministically.
- AI calls (report extraction, chat) live server-side: extraction in src/lib/analysis.server.ts via the `analyzeReport` server fn; chat streams from src/routes/api/chat.ts with a bearer token. Why: keys stay on the server and chat needs a raw streamed Response.
- Safety rules for every AI prompt are in `SAFETY_RULES` (analysis.server.ts); reuse them for any new AI feature. Why: one source for medical-safety wording.
- Signed-in pages live under src/routes/_authenticated/ and read data with the browser Supabase client (RLS) via src/lib/queries.ts. Why: the session is client-side only.
- Report PDFs go to the private `lab-reports` bucket at `<user_id>/<uuid>.pdf`. Why: storage policies match on the first folder.
