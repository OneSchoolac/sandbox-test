# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

OneSchool dashboard (`one-school-web`): React 19 + TypeScript (strict) + Vite 6,
Tailwind CSS v4, TanStack Router/Query/Table, Radix-based shadcn-style primitives.
One app serves several role "consoles" (Owner, Admin) from the same shell.

> Design-system, token, and Figma → code rules live in the workspace file
> `../../CLAUDE.md` (and the PRDs in `../../docs/prd/dashboard/`). This file covers the
> repo's commands and runtime architecture only; don't duplicate those rules here.

## Commands

```bash
yarn install
yarn dev       # Vite dev server; also regenerates src/routeTree.gen.ts
yarn build     # tsc -b && vite build — this is the type check
yarn lint      # eslint . (flat config, typescript-eslint recommended + react-hooks)
yarn preview
```

There is no test runner, Storybook, or CI. "Verified" means `yarn lint` + `yarn build`
pass. The API is reached through the Vite proxy (`/api` → `VITE_API_PROXY_TARGET`,
default `http://localhost:8000`).

- A new route file isn't in `routeTree.gen.ts` until `yarn dev` or `npx vite build` runs;
  `tsc -b` alone will then fail on `to="/new-route"` links.
- **`yarn build` currently fails on 18 pre-existing type errors**, all in
  `src/pages/Dashboard/` (WIP) and the legacy admission-forms code (`DynamicForm`,
  `FormListPage`, `types/dynamicformTypes.ts`). Treat any error outside those as yours.
  `npx vite build` alone bundles fine. Lint has 4 known warnings (fast-refresh) and 0 errors.
- No Prettier config is committed; existing code matches
  `npx prettier --trailing-comma es5 --write <files>`. Never run it over whole folders
  of code you didn't touch.

## Architecture

### Routing and the auth gate

- File-based TanStack Router: `TanStackRouterVite` (with `autoCodeSplitting`) generates
  `src/routeTree.gen.ts` from `src/routes/**`. Never edit the generated file.
- Route files are thin and render a component from `src/pages/<Domain>/<Page>/`. Tabs that
  should be linkable use `validateSearch` in the route (e.g. `/institutes/$instituteId?tab=`,
  `/account?tab=`) and the page reads them with `getRouteApi(...)`, not by importing `Route`.
- `src/routes/__root.tsx` is the single app root. It:
  1. Runs a `beforeLoad` guard: no token + non-public path → `/login`; token + public
     path → `/`. Public paths are `PUBLIC_ROUTES` in `src/utils/settings.ts`.
  2. Mounts the providers in this order: `QueryClientProvider` → react-toastify
     `ToastContainer` → `AuthProvider` → `ThemeProvider` → `Layout`.
- `src/components/Layout/index.tsx` switches between `PrivateLayout` and `PublicLayout`
  based on `AuthContext.isAuthenticated`, so pages never pick their own shell.

### Console shell (role-driven)

`PrivateLayout` renders `AppSidebar` + `SiteHeader` from a **console config**, not
hard-coded nav. Adding a screen to a console is usually one config entry + one route.

- `components/Layout/consoles/type.ts` — `ConsoleConfig`: subtitle, nav groups (items
  with icon, `to`, optional badge), search placeholder, optional `search` function and
  `notifications`, footer status card, signed-in user.
- `consoles/owner.ts` (Owner console) and `consoles/admin.ts` (Admin, per PRD nav map).
  Nav items without `to` render disabled ("Coming soon").
- `consoles/index.ts` → `useConsole()`: the console of the active membership in `me`
  (see §Auth).
- Teacher and guardian consoles (`consoles/teacher.ts`, `guardian.ts`, placeholder nav) set
  `multiInstitute`: one account can hold several `(institute, role)` memberships
  (docs/auth/02 §Memberships). `components/Layout/membership/` maps `me.memberships` for
  `InstituteSwitcher` (top-bar account menu) and `AccountAvatar` (round photo + institute
  crest). A switch can change console. `consoles/student.ts` is placeholder nav.
- `SiteHeader` shows a live `GlobalSearch` (combobox, ⌘K) and `NotificationsMenu` only when
  the config supplies `search` / `notifications`; otherwise inert placeholders.
  `consoles/ownerData.ts` builds the Owner search index from the page stores (mock).

### Owner console pages (mock data)

| Route | Page | Notes |
| --- | --- | --- |
| `/institutes` | `pages/Institutes/InstitutesPage` | list, filters, row ⋯ menu |
| `/institutes/$instituteId` | `pages/Institutes/InstituteDetailPage` | 6 tabs via `?tab=` |
| `/admission-forms` | `pages/AdmissionForms/AdmissionFormsPage` | form builder (see below) |
| `/subjects` | `pages/Subjects/SubjectsPage` | add/edit/remove, CSV import |
| `/payments` | `pages/Payments/PaymentsPage` | record, verify, reminders, export |
| `/account` | `pages/Account/AccountPage` | profile, security, notifications, sessions |

There is no Owner API yet. Each domain has a **module store** (`store.ts`,
`useSyncExternalStore`) holding mock data from `data.ts` so edits made in one dialog show
everywhere for the session. `pages/Institutes/shared/` holds the institutes store,
profiles, plan catalogue, the shared dialogs and the row actions menu (used by both the
list and detail page). When the API lands, replace a store with React Query hooks behind
the same function names. Downloads/SMS/email actions are toast-only until then.

**Overlay pattern:** a page (or `InstituteDialogs` provider) keeps
`{ dialog, open, session }` state and renders one dialog at a time with
`key={session}` (fresh form state per open; pass `key` explicitly, never via spread).
Dialogs use `components/DialogShell`; drawers use `common/Sheet`.

### Admin academic pages

`/students`, `/students/$studentId`, `/teachers`, `/teachers/$teacherId` (`?tab=service|logins`)
and `/classes` (`?tab=subjects`) live in `src/pages/Academic/` (PRD
`docs/prd/dashboard/06-academic.md`: unbuilt frames and endpoint map; open backend issues in
`docs/handoff/2026-12-01-backend.md`).

- All three use the backend API (ARD 0004 §2–4): `api/services/schoolService.ts` +
  `api/hooks/useSchool.ts` (`schoolKeys`, `useSchoolMutation`). There is no mock store.
- `Academic/shared/school.ts` → `useClassStructure()` joins years, departments, class levels,
  the current year's sections and teacher profiles. **Heads of department and class teachers
  are teacher profile ids** (`*_teacher_profile_id`), not login memberships; a teacher's login
  is optional (`teacher.account`). Sections belong to an academic year; with no current year
  the Classes page offers "Set up year".
- `GET /students` filters by class, section, group and status (`enrolled`, `alumni`,
  `transferred`, …) and returns tab `counts` and `genders`; `useStudentRoster` pages on the
  server. Sections carry `student_count`. Teacher list rows carry `subject_count`,
  `assignment_count` and `marks_entry`; the page also has `counts` and `designations`.
- Overlays use `shared/useDialogState` plus a `*Dialogs` host per domain.

### Shared building blocks (`src/components`)

- Page layout: `Page`, `Page/PageHeader`, `StatCard`, `DataTable` (+ `DataTablePagination`,
  `DataTableHeading`/`DataTableSummary`), `FilterTabs`, `FilterSelect` (counts, short
  labels, icon), `SearchInput`, `ChipGroup`, `ChoiceCards`, `ProgressBar`.
- Status/identity: `StatusBadge`, `InitialsAvatar`; all palette colours go through
  `lib/tones.ts` (`toneClass`, `toneDotClass`, `toneTextClass`, `toneSurfaceClass`).
- Forms: `FormFields/FormTextField|FormSelectField|FormTextareaField|FormPasswordField`
  (bound to the surrounding react-hook-form `FormProvider`), `CheckboxField`,
  `RadioField`, `PasswordInput`, `PasswordStrength` (rules in `lib/password.ts`),
  `OtpInput`. With custom controls use `<FormField control={form.control} name=…>` —
  `FormField<Values>` without `control` widens `field.value` to a union.

### Form engine (admission form definitions)

New, typed engine used by the Owner form builder; meant to replace `DynamicForm`.

- Model: `src/types/formBuilder.ts` — `AdmissionFormDefinition` → sections → fields with
  localized labels (`{ en, bn? }`), 11 field types, options, validation rules,
  `showForClasses` / `showWhen` visibility, layout settings, versioning
  (`publishedSections` for "what changed").
- `components/FormEngine/`: `fieldTypes.ts` (registry — add a type here first),
  `answers.ts` (runtime zod schema per visible field, visibility rules, defaults),
  `FieldControl.tsx`, `FormRenderer.tsx` (stepped or single-page applicant form),
  `utils.ts` (keys, diff, clone), `legacyAdapter.ts` (↔ the current
  `admissionFormCreationSchema` API contract; reports fields the API can't store).

### Admin admission forms (legacy, `/applications/*`)

- `pages/Applications/FormListPage/utils.ts` defines `admissionFormCreationSchema` (zod);
  `src/types/dynamicformTypes.ts` infers builder types from it. ⚠️ It imports from
  `@/pages/Applications/FormsPage/utils`, a path that doesn't exist (real file:
  `FormListPage/utils`). Fixing the path surfaces ~15 real type errors in this code.
- `components/AdmissionFormBuilder/` (drag-and-drop) and `components/DynamicForm/` use the
  legacy slate palette and `any`; don't copy them into new screens.
- Data flows `admissionFormService` → `useAdmissionFormApi` (query key `["admission-forms"]`).

### Auth

Specs: `../../docs/prd/identity/` (screens) and `../../docs/auth/` (contract). Backed by
the real API in `oneschool-dashboard-backend` (sessions in an HttpOnly cookie; JS never
sees a token).

- `src/api/clients/apiClient.ts` — the only axios instance: `baseURL: "/api/v1"`,
  `withCredentials`. A 401 outside `/auth/*` sets `me` to `null`, and the router guard
  soft-redirects to `/login?redirect=`. In dev, `vite.config.ts` proxies `/api` to
  `VITE_API_PROXY_TARGET` (default `http://localhost:8000`), so the SPA and API share an
  origin. The backend's `APP_ORIGIN` must equal the SPA origin, or unsafe requests get
  403 `origin_mismatch`.
- `src/api/hooks/useMe.ts` — `meQuery` (`GET /auth/me`, `null` when signed out),
  `can(me, permission)`, `homeFor(me)`. `src/types/auth.ts` mirrors the backend `Role`
  and `Permission` enums by hand; keep them in sync.
- `src/api/queryClient.ts` is a singleton passed to the router as context.
  `__root.tsx` `beforeLoad` runs `ensureQueryData(meQuery)` and applies `PUBLIC_ROUTES` /
  `PUBLIC_ROUTES_ALLOW_SIGNED_IN` from `utils/settings.ts`. Protected routes call
  `requirePermission(context.me, "…")` (`utils/guards.ts`), which renders `NoAccess`.
- `src/hooks/useAuth.ts` (via `AuthContext`): `me`, `status`, `can`, `signIn` (Owner,
  Admin and Teacher always get the sign-in code step), `submitSignInCode`, `switchTo`
  (`POST /auth/switch`, then clears the query cache), `logout`.
- `src/api/services/identityService.ts` — `/auth/*` calls; failures throw
  `ApiError { status, error, retryAfter, fields, details }`, with copy in
  `pages/Auth/errors.ts`. `accountService.ts` (`/me/*`, `/auth/sessions*`) and
  `usersService.ts` (`/users`, `/platform/institutes/{id}/users`).
- Console: `useConsole()` picks the console from `me.role` (staff → admin console). Nav
  items carry `requires?: Permission` and are filtered by `me.permissions`.
  `Layout/membership/` derives the institute switcher from `me.memberships`.
- Public pages: `/login`, `/forgot-password`, `/signup` (`?step=verify&email=`),
  `/set-password?token=` (invite or admin reset link), `/join?token=`, and
  `/confirm-email?token=` (email change link). `/register` redirects to `/signup`.
- Account (`/account`, every role): data from `/me/profile`, `/auth/sessions` and
  `/me/notifications` (Owner only) through `pages/Account/AccountPage/store.ts`. The
  role's `editable` list locks fields.
- Admin › Users (`/users`): `pages/Users/UsersPage` + `components/UserAccounts/`. The
  UserAccounts store uses the API for `/users` and for UUID institute ids; the Owner's
  Institutes pages still use mock slug ids, so their Users tab shows seeded demo data.
- Still mock: "View as user" impersonation (`identityService.startImpersonation`,
  `Layout/impersonation/`), which ships in R2.2.
- Dev sign-in: run the backend with `USE_CONSOLE_SMS_EMAIL=true`. Codes and links appear
  in the API log (`[code] login …`). Seed the Owner with
  `python -m src.cli create-owner --email … --name …`.

### API layer (three tiers)

```
src/api/clients/   apiClient (same-origin, cookie session, 401 → me = null)
src/api/services/  plain request functions returning response data
src/api/hooks/     React Query hooks wrapping services
```

Components call hooks or service functions, never axios directly.

### Dashboard (WIP)

`src/pages/Dashboard/` is incomplete: `index.tsx` imports `ActivityCard`, `ResultCard` and
`UpcomingCard`, which don't exist, and links to a `/coming-soon` route that doesn't exist.
The `/` route still renders a placeholder.

## Conventions that bite

- `@/` → `src`. Imports are case-sensitive on Linux even though macOS forgives them: use
  `common/Card`, not `common/card`. (`common/skeleton.tsx` really is lowercase.)
- `verbatimModuleSyntax`, `noUnusedLocals` and `noUnusedParameters` are on. Use
  `import type` for type-only imports.
- Keep component files exporting components only (fast-refresh lint); put schemas,
  constants and helpers in `schema.ts` / `data.ts` / `utils.ts` / `lib/*`.
- Pass TanStack Table a memoized `data` array. A fresh `rows.slice(...)` each render makes
  the table reset its page index and re-render forever (froze the page on any keystroke).
- `Button` has `shrink-0`; add `min-w-0 shrink` when a button must shrink in a flex row.
- Toasts come from `react-toastify` (mounted). `sonner` is installed but not mounted.
- New drawers use `common/Sheet`. `react-modern-drawer` is legacy.
- Import bundled assets (`import logo from "@/assets/..."`). `/src/assets/...` string URLs
  break the production build.
- Dark mode: `--primary` is navy in both themes, so primary buttons are low-contrast on
  dark backgrounds; accents that must stay visible use `ring` (`bg-ring`, `text-ring`).
