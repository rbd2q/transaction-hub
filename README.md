# Transaction Hub

Transaction Hub is a web app for small businesses that hold money in several accounts. Customers check
balances, look up transactions and move money between their own accounts.

This repository is a technical assessment, and the company and its data are made up. Read this file first, then
[ASSESSMENT.md](ASSESSMENT.md).

## Getting started

You need Node.js 22.12 or newer (but not 23). There are no API keys, accounts or other services to set up.

```bash
npm install
npm run dev
```

Then open the URL that Vite prints (usually http://localhost:5173).

| Command              | Purpose                                |
| -------------------- | -------------------------------------- |
| `npm run dev`        | Start the app with the mock API        |
| `npm run test`       | Run all tests once                     |
| `npm run test:watch` | Run tests while you work               |
| `npm run check`      | Type check, lint, formatting and tests |
| `npm run format`     | Format all files                       |
| `npm run build`      | Create a production build              |

## How the project is organised

```
src/
  domain/         Types and rules for money, accounts, transactions, withdrawals
  lib/            API client, query client and small helpers
  components/ui/  Reusable components (see below)
  features/
    accounts/     Account switcher and balance summary
    transactions/ List, filters and details
    transfers/    Internal transfer form
  mocks/          Mock API (see below)
  styles/         Design tokens, global styles and Sass tools
  test/           Test setup
```

- Server data lives in TanStack Query. Forms use React Hook Form with Zod.
- Money is always an integer in the smallest unit of its currency. See `src/domain/money.ts`.

## Styles

Components are styled with SCSS Modules. `Pagination.tsx` has its styles in `Pagination.module.scss` next to it.

- **Components first.** `src/components/ui` has `Button`, `Input`, `Select`, `FormField`, `Dialog`, `ConfirmDialog`,
  `Alert`, `Badge`, `Table`, `Spinner` and `Skeleton`, with their variants and states. They don't set their own
  position or outer spacing. Use `className` for that.
- **Tokens instead of fixed values.** Colors, spacing, type, radii and shadows are custom properties in
  `src/styles/_tokens.scss`. A fixed value is fine where no token fits, such as the width of one element.
- **Sass tools.** `@use '@/styles/tools'` gives you the breakpoints and a few mixins, such as
  `@include tools.from(tools.$tablet)` and `@include tools.text(sm)`. Styles start with the small screen.
- Global styles are only for the reset, the tokens and defaults of the whole app.

You don't need a new UI library or design system for your work.

## The mock API

The app talks to a mock API that runs in your browser. Its contract is in [docs/api.md](docs/api.md).
Please treat `src/mocks` as a service that another team owns: read it as much as you like, but don't
change it.

Use the **Mock API** panel in the bottom left corner to choose how the network behaves, to change the
latency, or to reset the data. Data and settings are kept in local storage, so they survive a reload.

## AI tools

You are encouraged to use AI-powered development tools. AI usage is not penalized.

However, you are expected to understand, validate, and take responsibility for every change you submit.

During the technical interview, you may be asked to explain your implementation, investigate additional
issues, and adapt your solution to new requirements.

Use whatever you normally use, or nothing at all. You don't need a paid subscription, and we won't
ask for your conversations or prompts.
