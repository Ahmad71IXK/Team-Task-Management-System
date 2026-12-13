const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { PGlite } = require('@electric-sql/pglite');
const { PGLiteSocketServer } = require('@electric-sql/pglite-socket');
const { DataSource } = require('typeorm');
const { options } = require('../dist/database/options');

test('initial PostgreSQL schema', async (t) => {
  const db = await PGlite.create();
  const server = new PGLiteSocketServer({ db, host: '127.0.0.1', port: 0 });
  let source;
  t.after(async () => {
    if (source?.isInitialized) await source.destroy();
    await server.stop();
    await db.close();
  });
  await server.start();
  source = new DataSource({
    ...options, host: '127.0.0.1', port: Number(server.getServerConn().split(':')[1]),
    username: 'postgres', database: 'postgres', poolSize: 1,
  });
  await source.initialize();
  assert.equal((await source.runMigrations()).length, 1);
  assert.equal((await source.runMigrations()).length, 0);

  const users = source.getRepository('User');
  const projects = source.getRepository('Project');
  const members = source.getRepository('ProjectMember');
  const tasks = source.getRepository('Task');
  const history = source.getRepository('TaskHistory');
  const user = await users.save({
    name: 'Ada', email: 'ada@example.test', role: 'DEVELOPER', passwordHash: randomUUID(),
  });
  const project = await projects.save({ name: 'Atlas' });
  const other = await projects.save({ name: 'Beacon' });
  const membership = { projectId: project.id, developerId: user.id };
  await members.insert(membership);
  const input = {
    title: 'Review', description: 'Review the schema', priority: 'HIGH',
    deadline: new Date(), projectId: project.id, assigneeId: user.id,
  };
  const task = await tasks.save({ ...input });
  await t.test('keys, defaults and joined membership', async () => {
    assert.equal(task.status, 'TODO');
    assert.equal(task.version, 1);
    const row = await tasks.findOneOrFail({
      where: { id: task.id }, relations: { membership: { developer: true }, project: true },
    });
    assert.equal(row.project.name, 'Atlas');
    assert.equal(row.membership.developer.id, user.id);
    assert.equal(row.membership.developer.passwordHash, undefined);
    await assert.rejects(members.insert(membership), { code: '23505' });
    await assert.rejects(tasks.insert({ ...input, priority: 'INVALID' }), { code: '22P02' });
  });
  await t.test('project membership is required on insert, edit and removal', async () => {
    const fk = { code: '23503', constraint: 'tasks_assignee_membership_fk' };
    await assert.rejects(tasks.insert({ ...input, projectId: other.id }), fk);
    await assert.rejects(tasks.update(task.id, { projectId: other.id }), fk);
    await assert.rejects(members.delete(membership), { ...fk, code: '23001' });
  });
  await t.test('comments and history are independent rows', async () => {
    const comments = source.getRepository('TaskComment');
    await comments.insert({ taskId: task.id, authorId: user.id, body: 'Started' });
    const event = {
      taskId: task.id, actorId: user.id, taskVersion: 2,
      fromStatus: 'TODO', toStatus: 'IN_PROGRESS',
    };
    await assert.rejects(history.insert({ ...event, toStatus: 'DONE' }), { code: '23514' });
    await source.transaction(async (manager) => {
      await manager.update('Task', task.id, { status: event.toStatus });
      await manager.insert('TaskHistory', event);
    });
    await assert.rejects(history.insert(event), { code: '23505' });
    assert.equal((await tasks.findOneByOrFail({ id: task.id })).version, 2);
    assert.equal(await history.count(), 1);
    assert.equal(await comments.count(), 1);
  });
  await source.undoLastMigration();
  assert.equal((await source.runMigrations()).length, 1);
  assert.equal(await users.count(), 0);
});
