# Agent Lab — development conventions
- Work only on the branch and exact paths explicitly authorized for the current activity.
- Keep contracts shared; API and web must depend on contracts, not on each other.
- Keep the existing health endpoint and tests passing.
- Add behavior tests for domain features. Do not weaken CI or prior acceptance checks.
- Do not add credentials, real customer data, external services or deployment without explicit scope.
- Run npm run build and npm test where available. Report evidence honestly.
- Keep activities small and independent. Human acceptance is separate from green CI.
