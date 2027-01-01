// Repository runs use the same public module as the installed workspaces.
// The two publishers stage the actual file at this relative name on the host.
export { AUTOMATION_HEADER, automationFetch, automationAgent, automationHeaders } from '../../core/packages/shared/src/site-automation.ts';
