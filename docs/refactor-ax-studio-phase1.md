# AX Studio refactor phase 1
Base #30: 6cd214db214f556cf37d998970c11428c59a54f7. New branch targets #30, not main.
- Extract detail photo upload, style form, approval and preview into feature components; move static options and campaign reference helpers. Wizard retains existing state, effects, orchestration and actions.
- Extract AI planning and content validation into package-local collaborators. Existing controller DTOs, authorization boundary, service constructor and transactional storage methods remain unchanged.
- Update source assertions for relocated code and narrow coach browser selectors to submit controls.
- Trigger existing CI on PRs targeting the integration branch.
- No schema, API, AI model, Skill or media changes. No generated dist edits. Other refactors (shared transport, video service, SNS, CSS, dist deployment) are deferred to later phases after regression checks.
