# Smart ERP platform foundation

## Implemented frontend behavior

- Module definitions are centralized in `src/platform/platformStore.ts`.
- Module activation is restricted by the selected subscription plan and module dependencies.
- HRM is a core module and cannot be switched off in the current plan model.
- Role permissions use `<module>.<action>` keys, such as `hrm.view`, `hrm.approve`, and `tasks.update`.
- The route guard checks module activation and the current demo role before rendering a module page.
- The role switcher is intentionally exposed in the demo workspace to test access profiles. Remove it from production UI and derive the identity from the authenticated session.
- Plan switching updates the active module set immediately.
- State is persisted in browser localStorage for local MVP demonstrations only.

## Production data model recommendation

Use shared PostgreSQL tables with organization scoping. Do not trust client-side state for access control.

- `erp_module`: stable module catalogue (`code`, `name`, `version`, `status`, `metadata`).
- `erp_module_dependency`: module dependency edges.
- `subscription_plan`: commercial plan catalogue and billing terms.
- `subscription_plan_module`: modules included in each plan.
- `organization_subscription`: organization, plan, status, start/end/renewal dates, provider reference.
- `organization_module`: organization-level module entitlement/override, activation state and effective dates.
- `app_role`: organization-scoped roles; system roles may be global templates.
- `app_permission`: permission catalogue (`module_code`, `resource`, `action`).
- `role_permission`: role-to-permission mapping.
- `app_user_role`: user-to-role mapping.
- `organization_user`: membership and organization context.

Every business record and API query must be scoped to the authenticated organization. A user's effective permission is the union of assigned role permissions, intersected with active subscription entitlements. Explicit denies, if introduced, must take precedence over grants.

## Required server-side authorization order

1. Authenticate the user and resolve the organization membership from the trusted session/token.
2. Verify organization subscription status and effective dates.
3. Verify the requested module is entitled and enabled for that organization.
4. Verify the user has the required permission for the resource/action.
5. Apply record-level rules (own record, department, manager hierarchy, assigned team, etc.).
6. Execute the operation and write an audit event.

Hiding a navigation item or blocking a React route is only a usability measure, never a security boundary.

## Suggested API contract for the Spring Boot backend

- `GET /api/v1/platform/modules`
- `GET /api/v1/platform/entitlements`
- `GET /api/v1/platform/subscription`
- `GET /api/v1/platform/plans`
- `POST /api/v1/platform/subscription/change-plan`
- `GET /api/v1/access/roles`
- `POST /api/v1/access/roles`
- `PUT /api/v1/access/roles/{roleId}`
- `DELETE /api/v1/access/roles/{roleId}`
- `GET /api/v1/access/permissions`
- `PUT /api/v1/access/roles/{roleId}/permissions`
- `GET /api/v1/access/me`

Use transactions for plan changes and role-permission updates. A plan downgrade must detect currently-used modules and either schedule the downgrade or require an explicit confirmation before access is removed.

## Current boundary

This is the frontend platform-control-plane MVP. Existing HRM, task and communication pages still contain seeded/demo records and some placeholder actions. There is no Spring Boot service, database persistence, authentication, payment gateway, realtime messaging, or production-grade security in this frontend package yet.
