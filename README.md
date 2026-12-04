# Agent Lab 0.1.0

Base sintética e independiente para pruebas del Agent Control Center y Conversation Panel. No contiene datos de clientes, secretos ni código de otros repositorios.

## Stack
Node.js 22+, npm workspaces, TypeScript estricto, API HTTP nativa de Node, React y Vite.

- apps/api: servidor HTTP, GET /api/health y /health, pruebas de integración.
- apps/web: pantalla inicial, cliente de health y proxy de desarrollo.
- packages/contracts: contratos compartidos HealthResponse, ApiError y validación de health.
- .github/workflows/ci.yml: compilación y pruebas en cada push y pull request, incluidas ramas experimentales.

## Ejecución local
```powershell
npm install
npm run build
npm test
npm run dev:api
```
En otra terminal:
```powershell
npm run dev:web
```
Web: http://127.0.0.1:5174. API: http://127.0.0.1:3001/api/health. Puertos configurados para convivir con el orquestador local.

## Alcance
Este scaffold no implementa las actividades de negocio de ninguna EDT. Los DTOs de dominio, reglas, endpoints y vistas deberán añadirse en actividades independientes revisadas. No hay base de datos, autenticación ni despliegue. Las versiones directas de dependencias están fijadas; el lockfile aún no está versionado, por lo que CI utiliza npm install.
