# CodeVerse

CodeVerse is a browser IDE with local Python, Node.js, C, C++, Java, Go, and Rust execution, HTML/CSS/JS preview, Gemini-powered file operations, package registry search and installation, resizable panels, and Socket.IO real-time project collaboration.

## Run locally

Requirements:

- Node.js and npm
- Python with pip for Python execution and packages
- GCC only if you want to compile C files
- A Gemini API key

In PowerShell, from this project directory:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

Open the exact URL configured by `APP_URL` (the supplied local configuration uses `http://localhost:3000`). Do not use `127.0.0.1` unless it is also added to `APP_URL`/`CORS_ORIGINS`.

For a production build:

```powershell
npm run build
npm start
```

## Environment configuration

Create `.env` in the project root, beside `package.json`. Start by copying [.env.example](./.env.example), then set:

- `GEMINI_API_KEY`: your Gemini API key; never commit it.
- `GEMINI_MODEL`: the single Gemini model used by every AI action. There is no model fallback.
- `APP_URL`: the browser origin, including protocol and port. For deployment, use the public HTTPS origin.
- `PORT`, `HOST`, `CORS_ORIGINS`, `JSON_BODY_LIMIT`: HTTP server configuration.
- `CODEVERSE_*_COMMAND`: configured local commands for Python, Node/npm, GCC, G++, Java/Javac, Go, and Rust. A runtime must be installed on the server machine to be available.
- `CODE_EXECUTION_TIMEOUT_MS`, `PACKAGE_INSTALL_TIMEOUT_MS`, `CODEVERSE_DATA_DIR`, `TERMINAL_DISPLAY_CWD`: execution and package settings.
- `NPM_REGISTRY_URL`, `PYPI_URL`, `PACKAGE_SEARCH_RESULT_LIMIT`: package registry settings.
- `AI_MAX_ATTACHMENT_BYTES`, `GEMINI_MAX_OUTPUT_TOKENS`: AI request limits.
- `COLLAB_*`: room, participant, file, chat, activity-history, change-snippet, connection, and persistent-room storage settings. `COLLAB_ROOMS_FILE` is stored under `CODEVERSE_DATA_DIR`.

All operational URLs, commands, limits, package registries, AI model selection, and collaboration limits are read from `.env`.

## Main workflows

- **AI file changes:** open AI Assistant, choose files from the searchable Workspace files picker, drag files from Explorer into the assistant, or attach files from your computer. Describe the requested creation or modification and send. Gemini returns structured create/update operations that are applied to the workspace.
- **Packages:** open Runtime Packages, select PyPI or npm, search, and click Install on the result you choose. Searching never installs automatically; installs show a progress bar.
- **Collaboration:** click Collaborate to share the current workspace, create a password-protected room, and send its Room ID/invite link. The first password login creates a private per-browser member identity; later visits automatically restore that exact user without storing the room password. Hosts can grant Edit or Read-only access and revoke a collaborator's saved login. Other users receive live code, file, cursor, chat, participant, permission, preview, and shared execution updates. Rooms persist when every browser tab closes and through server restarts. The original host can return from the same browser and is the only person shown the permanent **Terminate Room** action. Leaving never terminates a room. The Activity view records who edited which lines, before/after snippets, file create/delete/rename events, timestamps, and file versions.
- **Execution:** Run supports configured Python, JavaScript, C, C++, Java, Go, and Rust toolchains. All workspace files are staged together so local imports, headers, and multi-file C/C++ programs work. HTML and CSS open Live Preview with referenced CSS and browser JavaScript; JSON, Markdown, and plain text are intentionally treated as non-executable files.

## Verification commands

```powershell
npm run lint
npm run build
```
