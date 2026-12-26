# Stable channel of dev-digest-ai-marketplace

This branch holds only a catalog. Each plugin in it is pinned to a verified release by tag and commit SHA. The plugins
themselves, the documents and the site are on [`main`](https://github.com/Donetello/dev-digest-ai-marketplace).

```bash
claude plugin marketplace add https://github.com/Donetello/dev-digest-ai-marketplace.git#stable --scope project
claude plugin install sdd-engineering@dev-digest-ai-marketplace-stable --scope project
```

When this branch moves, and how to change channels:
[docs/RELEASES.md](https://github.com/Donetello/dev-digest-ai-marketplace/blob/main/docs/RELEASES.md#channels).
