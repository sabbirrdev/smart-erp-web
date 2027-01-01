# Platform Control Plane

Manages workspace module registry, RBAC permission evaluation, and relational master-data synchronization backed by the Spring Boot + PostgreSQL APIs.

Permission key format: `<module-code-lowercase>.<action>`. Supported actions: `view`, `create`, `update`, `delete`, `approve`, `manage`. Backend JWT + RBAC endpoints enforce all authorization checks.
