const { test } = require('node:test');
const assert = require('node:assert/strict');
const SwaggerParser = require('@apidevtools/swagger-parser');
const { startTestApp } = require('./test-app.cjs');

test('Swagger UI and OpenAPI describe the backend contract', async t => {
  const { api } = await startTestApp(t);
  await api.get('/api/docs').expect(200).expect('Content-Type', /html/).expect(/swagger-ui/);
  await api.get('/api/docs/swagger-ui-bundle.js').expect(200);
  const { body: spec } = await api.get('/api/docs/openapi.json').expect(200);
  const { paths, components } = spec;
  assert.equal(components.securitySchemes.session.in, 'cookie');
  assert.equal(components.securitySchemes.session.name, 'team_session');
  assert.deepEqual(spec.security, [{ session: [] }]);

  const operations = Object.entries(paths).flatMap(([path, methods]) =>
    Object.entries(methods).map(([method, operation]) => ({ path, method, operation })));
  assert.equal(operations.length, 20);
  for (const { path, method, operation } of operations) {
    const label = method + ' ' + path;
    assert.ok(operation.summary && operation.tags.length, label);
    if (path === '/api/auth/login' || path === '/api/health') {
      assert.deepEqual(operation.security, [], label);
    } else {
      assert.deepEqual(operation.security ?? spec.security, [{ session: [] }], label);
      assert.ok(operation.responses[401], label);
    }
    const status = Object.keys(operation.responses).find(key => key.startsWith('2'));
    assert.ok(status, label);
    if (status !== '204') assert.ok(operation.responses[status].content['application/json'].schema, label);
    for (const param of operation.parameters ?? []) {
      if (param.in === 'path') assert.equal(param.schema.format, 'uuid', label);
    }
  }

  const filters = paths['/api/tasks'].get.parameters;
  assert.deepEqual(filters.map(p => p.name).sort(), [
    'assigneeId', 'order', 'overdue', 'page', 'pageSize', 'priority', 'projectId', 'q', 'sortBy', 'status',
  ]);
  assert.equal(filters.find(p => p.name === 'pageSize').schema.maximum, 100);
  assert.ok(paths['/api/tasks/{id}/status'].patch.responses[409]);
  assert.ok(paths['/api/tasks'].post.responses[422]);
  assert.ok(paths['/api/projects/{id}/members/{developerId}'].put.responses[204]);
  assert.equal(components.schemas.LoginDto.properties.password.writeOnly, true);
  assert.equal(components.schemas.UpdateTaskDto.minProperties, 2);
  assert.deepEqual(components.schemas.UpdateTaskDto.required, ['version']);
  assert.deepEqual(components.schemas.ChangeStatusDto.properties.status.enum, ['TODO', 'IN_PROGRESS', 'DONE']);
  assert.ok(components.schemas.ProjectDetails.required.includes('members'));
  assert.ok(components.schemas.DashboardSummary.required.includes('overdue'));
  assert.doesNotMatch(JSON.stringify(spec), /passwordHash|tokenHash|DATABASE_URL|DEMO_PASSWORD/);
  await SwaggerParser.validate(spec);
});
