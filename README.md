# acollier

> acollier.ca

My portfolio site, built in Astro and React with Netlify functions. Case studies and the assistant's prompts are stored in a dedicated content repo.

## Deploys

Changes to `main` (protected) trigger production deploys. PRs open deploy previews. There's also a webhook in the content repo to trigger deploys.

The build clones the content repo, so Netlify needs `CONTENT_REPO_URL`, `CONTENT_REPO_USER` and `CONTENT_REPO_TOKEN`.

## Requirements

- [mise](https://mise.jdx.dev) (or any Node version manager that reads `.nvmrc`)
- ollama (for local chat, optional)

The Node version is pinned in `.nvmrc` and the pnpm version in `package.json`'s `packageManager` field. mise only reads them once enabled:

```bash
mise settings add idiomatic_version_file_enable_tools node
mise settings add idiomatic_version_file_enable_tools pnpm
```

Packages allowed to run build scripts are listed under `allowBuilds` in each `pnpm-workspace.yaml`.

## Setup

```bash
# install the pinned Node and pnpm versions
mise install

# install the functions and tooling, then the site
pnpm install
pnpm --dir astro install

# get the content, unless there's a checkout of it at ../acollier-content
node --env-file=.env scripts/fetch-content.js

# dev server at localhost:4321, including the functions
pnpm dev
```

See [`astro/README.md`](./astro/README.md) for the site's layout, its tests, and how to set up the chat locally.

### Encoding `.webm`

I've included a script to convert videos to `.webm`. To use it, install `ffmpeg`. Then run:

```bash
# make sure output path ends with `.webm` extension
$ sh scripts/encode-webm.sh <./path/to/input.file> <./path/to/output.webm>
```
