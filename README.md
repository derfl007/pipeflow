# Pipeflow

A local desktop pipeline observatory for GitHub, GitLab and Forgejo. Add a Git account in Settings, enter a read-only access token, and select **Browse repositories**. Check the repositories you want to monitor and save your changes. You can also add a repository by path. GitLab supports self-hosted instances and subgroup paths; Forgejo Actions availability depends on the instance.

## Run

Install Node.js, then run `npm install` and `npm start`. For browser development use `npm run dev` and open http://127.0.0.1:3000.

Create a read-only personal access token with permission to list repositories and read their Actions or pipelines. Credentials are stored in the Electron user-data directory (or `.pipeflow` in browser development), in a local file restricted to the current user where supported. They are not encrypted. Never expose the local development server to an untrusted network.

Requests are cached for at least 30 seconds, concurrent identical requests are coalesced, and polling slows when the provider reports a low remaining rate limit. The current view displays up to 30 recent runs per monitored repository. Estimated remaining time uses the median duration of completed runs on the same branch, falling back to the default branch when available. Run timestamps are approximate and the estimate may include queue time.

OAuth and encrypted credential storage are not yet implemented. The 3D view fetches up to 100 jobs for the selected run. GitLab jobs are grouped by stage; connections are illustrative because explicit job dependencies can differ. GitHub and Forgejo jobs are shown as branches because their job endpoints do not expose dependency graphs here.
