import { assertOnlyKeys, requiredInteger, requiredString, requiredUuid, uuidParam } from '../validation/common.js';
import type { TeachingRouteContext } from './context.js';
import { assertQueryKeys, jsonBody } from './request.js';

export function registerSmartCubeRoutes({ routes, repository, withActor }: TeachingRouteContext): void {
  routes.get('/teaching/organizations/:orgSlug/me/training/assignments/:assignmentId/smart-cube', c => withActor(c, async (actor, requestId) => {
    assertQueryKeys(c, []);
    return c.json(await repository.smartCubeTask(
      actor, c.req.param('orgSlug'), uuidParam(c.req.param('assignmentId'), 'assignmentId'), requestId,
    ));
  }));
  routes.post('/teaching/organizations/:orgSlug/me/training/assignments/:assignmentId/smart-cube', c => withActor(c, async (actor, requestId) => {
    assertQueryKeys(c, []);
    const { value } = await jsonBody(c, 64 * 1024);
    assertOnlyKeys(value, ['taskVersion', 'solveId', 'ms', 'trace'], 'smart cube attempt');
    return c.json(await repository.smartCubeTask(
      actor, c.req.param('orgSlug'), uuidParam(c.req.param('assignmentId'), 'assignmentId'), requestId, {
        taskVersion: requiredString(value, 'taskVersion', 64),
        solveId: requiredUuid(value, 'solveId'),
        ms: requiredInteger(value, 'ms', 1, 86_400_000),
        trace: value.trace,
      },
    ));
  }));
}
