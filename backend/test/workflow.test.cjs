const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { startTestApp } = require('./test-app.cjs');
const { seedDemo } = require('../dist/database/seeds/demo');
const { assertTransition } = require('../dist/tasks/task-status');
const { overdueCondition } = require('../dist/tasks/task-access');

test('all nine status pairs for both roles', () => {
  const states = ['TODO', 'IN_PROGRESS', 'DONE'];
  for (const role of ['MANAGER', 'DEVELOPER']) {
    for (const from of states) {
      for (const to of states) {
        const change = () => assertTransition(from, to, role);
        if (from === to || (from !== 'IN_PROGRESS' && to !== 'IN_PROGRESS')) {
          assert.throws(change, error => error.getStatus() === 409);
        } else if (role === 'DEVELOPER' && from === 'DONE') {
          assert.throws(change, error => error.getStatus() === 403);
        } else {
          assert.doesNotThrow(change);
        }
      }
    }
  }
});

test('project, task, activity and dashboard API', async t => {
  const { source, api, origin } = await startTestApp(t);
  const password = randomUUID();
  await seedDemo(source, password);

  async function signIn(account) {
    const login = await api.post('/api/auth/login').set('Origin', origin)
      .send({ email: account + '@example.test', password }).expect(200);
    const cookie = login.headers['set-cookie'][0].split(';')[0];
    return {
      id: login.body.id,
      call(method, path) {
        return api[method]('/api' + path).set('Origin', origin).set('Cookie', cookie);
      },
    };
  }
  const manager = await signIn('manager');
  const ada = await signIn('ada');
  const ben = await signIn('ben');
  const get = async (user, path) => (await user.call('get', path).expect(200)).body;
  const project = async name => (await manager.call('post', '/projects').send({ name }).expect(201)).body;
  const member = (id, user) => '/projects/' + id + '/members/' + user.id;
  const newTask = (projectId, assigneeId) => ({
    projectId, assigneeId, title: 'Review milestones', description: 'Check the release plan.',
    deadline: '2021-05-01T12:00:00+02:00', priority: 'MEDIUM',
  });
  const status = (user, path, version, status) => user.call('patch', path + '/status').send({ version, status });
  const seed = await source.getRepository('Task').find({ order: { id: 'ASC' } });
  const [first, second, , fourth, fifth] = seed;
  const atlas = '/projects/' + first.projectId;
  const beacon = '/projects/' + fifth.projectId;

  await t.test('dashboard totals and project percentages match each visible task set', async () => {
    for (const [user, totals, progress] of [
      [manager, [3, 6, 2, 2, 2, 2], { Atlas: 25, Beacon: 50, Cedar: 0 }],
      [ada, [2, 3, 1, 1, 1, 1], { Atlas: 33, Cedar: 0 }],
      [ben, [2, 3, 1, 1, 1, 1], { Atlas: 0, Beacon: 50 }],
    ]) {
      const d = await get(user, '/dashboard');
      assert.deepEqual([d.totalProjects, d.totalTasks, d.pending, d.inProgress, d.completed, d.overdue], totals);
      assert.deepEqual(Object.fromEntries(d.projects.map(p => [p.name, p.completionPercentage])), progress);
      assert.deepEqual(await get(user, '/projects'), d.projects);
      assert.equal((await get(user, '/tasks?overdue=true')).total, d.overdue);
      assert.equal((await get(user, atlas)).completionPercentage, progress.Atlas);
    }
  });

  await t.test('due now is on time and a completed task is never overdue', async () => {
    // Compare all four cases against the same PostgreSQL clock instant.
    const rows = await source.query(`
      SELECT label FROM (VALUES
        ('late', CURRENT_TIMESTAMP - interval '1 second', 'TODO'),
        ('now', CURRENT_TIMESTAMP, 'IN_PROGRESS'),
        ('later', CURRENT_TIMESTAMP + interval '1 second', 'TODO'),
        ('complete', CURRENT_TIMESTAMP - interval '1 day', 'DONE')
      ) AS task(label, deadline, status)
      WHERE ${overdueCondition}
    `);
    assert.deepEqual(rows, [{ label: 'late' }]);
  });

  await t.test('anonymous and developer permissions apply on direct and nested routes', async () => {
    for (const path of ['/projects', '/tasks', '/dashboard']) await api.get('/api' + path).expect(401);
    await ada.call('post', '/projects').send({ name: 'Forbidden' }).expect(403);
    await ada.call('patch', atlas).send({ name: 'Forbidden' }).expect(403);
    await ada.call('put', member(first.projectId, ben)).expect(403);
    await ada.call('delete', member(first.projectId, ben)).expect(403);
    await ada.call('post', '/tasks').send(newTask(first.projectId, ada.id)).expect(403);
    await ada.call('patch', '/tasks/' + first.id).send({ version: 1, assigneeId: ben.id }).expect(403);
    const hidden = '/tasks/' + fourth.id;
    for (const path of [beacon, hidden, hidden + '/comments', hidden + '/history']) {
      await ada.call('get', path).expect(404);
    }
    await ada.call('post', hidden + '/comments').send({ body: 'Hidden' }).expect(404);
    await status(ada, hidden, 1, 'IN_PROGRESS').expect(404);
    assert.deepEqual(await get(manager, hidden + '/comments'), []);
    assert.deepEqual(await get(manager, hidden + '/history'), []);
    assert.equal((await get(manager, hidden)).version, 1);
  });

  await t.test('literal search, combined filters, priority ordering and stable pages', async () => {
    const results = await get(ada, '/tasks?q=ACCESS%20form');
    assert.equal(results.total, 1);
    assert.equal(results.items[0].id, second.id);
    assert.deepEqual(results.items[0].assignee, { id: ada.id, name: 'Ada' });
    assert.deepEqual(results.items[0].project, { id: first.projectId, name: 'Atlas' });
    assert.equal((await get(ada, '/tasks?assigneeId=' + ben.id)).total, 0);
    assert.equal((await get(ada, '/tasks?q=%25')).total, 0);
    const filtered = await get(manager, '/tasks?status=TODO&priority=HIGH&projectId=' +
      first.projectId + '&assigneeId=' + ben.id);
    assert.deepEqual(filtered.items.map(row => row.id), [fourth.id]);
    const sorted = await get(manager, '/tasks?sortBy=priority&order=asc');
    assert.deepEqual(sorted.items.map(row => row.priority), ['LOW', 'LOW', 'MEDIUM', 'MEDIUM', 'HIGH', 'HIGH']);
    const firstPage = await get(manager, '/tasks?pageSize=3');
    const nextPage = await get(manager, '/tasks?pageSize=3&page=2');
    assert.equal(new Set([...firstPage.items, ...nextPage.items].map(row => row.id)).size, 6);
    assert.equal(nextPage.total, 6);
    assert.deepEqual(await get(manager, '/tasks?page=9&pageSize=2'), { items: [], total: 6, page: 9, pageSize: 2 });
  });

  await t.test('invalid requests, assignments and reassignment leave data intact', async () => {
    await manager.call('get', '/tasks/bad-id').expect(400);
    await manager.call('patch', atlas).send({}).expect(400);
    await manager.call('post', '/projects').send({ name: '  ' }).expect(400);
    await manager.call('patch', atlas).send({ name: null }).expect(400);
    for (const query of ['sortBy=bad', 'page=0', 'pageSize=101', 'order=random', 'status=bad', 'unknown=1']) {
      await manager.call('get', '/tasks?' + query).expect(400);
    }
    const input = newTask(first.projectId, ada.id);
    for (const invalid of [
      { title: ' ' }, { title: 'Bad\0text' }, { priority: 'URGENT' }, { deadline: '2026-02-30T12:00:00Z' },
      { deadline: '2026-01-20T12:00:00' }, { status: 'DONE' }, { assigneeId: null },
    ]) {
      await manager.call('post', '/tasks').send({ ...input, ...invalid }).expect(400);
    }
    await manager.call('post', '/tasks').send(newTask(randomUUID(), ada.id)).expect(404);
    await manager.call('post', '/tasks').send(newTask(first.projectId, manager.id)).expect(422);
    const invalid = await manager.call('post', '/tasks').send(newTask(fifth.projectId, ada.id)).expect(422);
    assert.equal(invalid.body.code, 'INVALID_ASSIGNEE');
    assert.ok(invalid.body.fields.assigneeId);
    const path = '/tasks/' + fifth.id;
    await manager.call('patch', path).send({ version: fifth.version, assigneeId: ada.id }).expect(422);
    await manager.call('patch', path).send({ version: fifth.version }).expect(400);
    await manager.call('patch', path).send({ version: fifth.version, status: 'DONE' }).expect(400);
    assert.equal((await get(manager, path)).assigneeId, ben.id);
    assert.equal((await get(manager, '/dashboard')).totalTasks, 6);
  });

  await t.test('manager creates, edits, assigns and reassigns without losing comments', async () => {
    const created = await project('  Nimbus  ');
    assert.equal(created.name, 'Nimbus');
    assert.deepEqual(created.members, []);
    const path = '/projects/' + created.id;
    const edited = await manager.call('patch', path).send({ description: 'New project' }).expect(200);
    assert.equal(edited.body.description, 'New project');
    await manager.call('put', member(created.id, manager)).expect(422);
    for (const user of [ada, ada, ben]) await manager.call('put', member(created.id, user)).expect(204);
    assert.deepEqual((await get(ada, path)).members, [{ id: ada.id, name: 'Ada' }, { id: ben.id, name: 'Ben' }]);
    const { body: task } = await manager.call('post', '/tasks').send(newTask(created.id, ada.id)).expect(201);
    const taskPath = '/tasks/' + task.id;
    assert.equal(task.status, 'TODO');
    assert.equal(task.version, 1);
    assert.equal(task.deadline, '2021-05-01T10:00:00.000Z');
    assert.ok(task.updatedAt && task.createdAt);
    const benProject = await get(ben, path);
    assert.equal(benProject.totalTasks, 0);
    assert.equal(benProject.overdue, 0);
    assert.equal(benProject.completionPercentage, 0);
    await manager.call('delete', member(created.id, ada)).expect(409);
    const comments = taskPath + '/comments';
    await ada.call('post', comments).send({ body: '   ' }).expect(400);
    await ada.call('post', comments).send({ body: 'Test', authorId: ben.id }).expect(400);
    const comment = await ada.call('post', comments).send({ body: ' Started ' }).expect(201);
    assert.equal(comment.body.body, 'Started');
    assert.deepEqual(comment.body.author, { id: ada.id, name: 'Ada' });
    assert.equal((await get(ada, taskPath)).version, 1);
    const updated = await manager.call('patch', taskPath)
      .send({ version: 1, assigneeId: ben.id, priority: 'HIGH', title: 'Updated' }).expect(200);
    assert.equal(updated.body.version, 2);
    assert.equal(updated.body.title, 'Updated');
    assert.equal(updated.body.assignee.id, ben.id);
    assert.equal(updated.body.deadline, task.deadline);
    await manager.call('patch', taskPath).send({ version: 1, title: 'Stale' }).expect(409);
    await ada.call('post', comments).send({ body: 'Old assignee' }).expect(404);
    await ada.call('get', taskPath).expect(404);
    await manager.call('delete', member(created.id, ada)).expect(204);
    await ada.call('get', path).expect(404);
    assert.deepEqual(await get(ben, comments), [comment.body]);
    assert.deepEqual(await get(ben, taskPath + '/history'), []);
  });

  await t.test('start, complete and reopen record exactly three events and refresh counts', async () => {
    const path = '/tasks/' + first.id;
    const history = path + '/history';
    const before = await get(ada, '/dashboard');
    await status(ada, path, 1, 'DONE').expect(409);
    await status(manager, path, 1, 'DONE').expect(409);
    await status(ada, path, 1, 'TODO').expect(409);
    await ada.call('patch', path + '/status')
      .send({ version: 1, status: 'IN_PROGRESS', actorId: manager.id }).expect(400);
    assert.deepEqual(await get(ada, history), []);
    const start = await status(ada, path, 1, 'IN_PROGRESS').expect(200);
    await status(ada, path, 1, 'DONE').expect(409);
    const finish = await status(ada, path, 2, 'DONE').expect(200);
    await status(ada, path, 3, 'IN_PROGRESS').expect(403);
    const done = await get(ada, '/dashboard');
    assert.equal(done.completed, before.completed + 1);
    assert.equal(done.overdue, before.overdue - 1);
    assert.equal((await get(ada, atlas)).completionPercentage, 67);
    await manager.call('delete', member(first.projectId, ada)).expect(409);
    const reopen = await status(manager, path, 3, 'IN_PROGRESS').expect(200);
    assert.equal(reopen.body.status, 'IN_PROGRESS');
    const events = await get(ada, history);
    assert.deepEqual(events.map(e => [
      e.fromStatus, e.toStatus, e.actor.id, e.taskVersion, e.changedAt,
    ]), [
      ['DONE', 'IN_PROGRESS', manager.id, 4, reopen.body.updatedAt],
      ['IN_PROGRESS', 'DONE', ada.id, 3, finish.body.updatedAt],
      ['TODO', 'IN_PROGRESS', ada.id, 2, start.body.updatedAt],
    ]);
    assert.deepEqual(Object.keys(events[0].actor).sort(), ['id', 'name']);
    const after = await get(ada, '/dashboard');
    assert.equal(after.overdue, before.overdue);
    assert.equal(after.inProgress, before.inProgress + 1);
    assert.equal((await get(ada, atlas)).completionPercentage, 33);
    await ben.call('get', history).expect(404);
  });

  await t.test('failed history insert rolls back status, version and timestamp', async testContext => {
    const path = '/tasks/' + fourth.id;
    const before = await get(ben, path);
    // A temporary constraint forces the second write in the transaction to fail.
    await source.query('ALTER TABLE task_status_history ADD CONSTRAINT reject_test_event CHECK (false) NOT VALID');
    const log = testContext.mock.method(console, 'error', () => {});
    try {
      const failed = await status(ben, path, before.version, 'IN_PROGRESS').expect(500);
      assert.equal(failed.body.code, 'INTERNAL_ERROR');
      assert.ok(failed.body.requestId);
      assert.ok(!JSON.stringify(failed.body).includes('reject_test_event'));
      assert.deepEqual(log.mock.calls[0].arguments, ['Request failed', failed.body.requestId, 'QueryFailedError']);
    } finally {
      await source.query('ALTER TABLE task_status_history DROP CONSTRAINT reject_test_event');
    }
    assert.deepEqual(await get(ben, path), before);
    assert.deepEqual(await get(ben, path + '/history'), []);
  });

  await t.test('two competing edits with the same version produce one event', async () => {
    const path = '/tasks/' + second.id;
    const history = await get(ada, path + '/history');
    const responses = await Promise.all([
      status(ada, path, second.version, 'DONE'),
      status(manager, path, second.version, 'TODO'),
    ]);
    assert.deepEqual(responses.map(r => r.status).sort(), [200, 409]);
    const winner = responses.find(r => r.status === 200).body;
    const events = await get(manager, path + '/history');
    assert.equal(events.length, history.length + 1);
    assert.equal(events[0].toStatus, winner.status);
    assert.equal(winner.version, second.version + 1);
    assert.equal(events[0].taskVersion, winner.version);
  });
});
