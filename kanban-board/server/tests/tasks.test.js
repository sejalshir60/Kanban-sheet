const helpers = require('./helpers');
const request = require('supertest');
const app = require('../src/app');

beforeAll(helpers.connect);
afterEach(helpers.clear);
afterAll(helpers.close);

let token;

beforeEach(async () => {
  ({ token } = await helpers.registerUser(request, app));
});

const authed = (req) => req.set('Authorization', `Bearer ${token}`);
const createTask = (body) => authed(request(app).post('/api/tasks')).send(body);

describe('auth protection', () => {
  it('blocks task routes without a token', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/tasks', () => {
  it('creates a task with defaults (todo, medium)', async () => {
    const res = await createTask({ title: 'Write report' });

    expect(res.status).toBe(201);
    expect(res.body.task.title).toBe('Write report');
    expect(res.body.task.status).toBe('todo');
    expect(res.body.task.priority).toBe('medium');
    expect(res.body.task.dueDate).toBeNull();
  });

  it('stores priority and due date', async () => {
    const res = await createTask({ title: 'Deploy', priority: 'high', dueDate: '2030-01-15' });

    expect(res.status).toBe(201);
    expect(res.body.task.priority).toBe('high');
    expect(res.body.task.dueDate).toContain('2030-01-15');
  });

  it('rejects a missing title with 400', async () => {
    const res = await createTask({ description: 'no title' });
    expect(res.status).toBe(400);
    expect(res.body.details[0].field).toBe('title');
  });

  it('rejects an invalid status and priority with 400', async () => {
    const res = await createTask({ title: 'x', status: 'blocked', priority: 'urgent' });
    expect(res.status).toBe(400);
    expect(res.body.details.length).toBe(2);
  });

  it('ignores a user field sent by the client', async () => {
    const res = await createTask({ title: 'x', user: '507f1f77bcf86cd799439011' });
    expect(res.status).toBe(201);
    expect(res.body.task.user).not.toBe('507f1f77bcf86cd799439011');
  });
});

describe('GET /api/tasks', () => {
  beforeEach(async () => {
    await createTask({ title: 'Fix login bug', priority: 'high', status: 'in-progress' });
    await createTask({ title: 'Write docs', priority: 'low' });
    await createTask({ title: 'Release v1', priority: 'medium', status: 'done' });
  });

  it('lists all of the user’s tasks', async () => {
    const res = await authed(request(app).get('/api/tasks'));
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(3);
  });

  it('filters by status', async () => {
    const res = await authed(request(app).get('/api/tasks?status=done'));
    expect(res.body.tasks.map((t) => t.title)).toEqual(['Release v1']);
  });

  it('filters by priority', async () => {
    const res = await authed(request(app).get('/api/tasks?priority=high'));
    expect(res.body.tasks.map((t) => t.title)).toEqual(['Fix login bug']);
  });

  it('searches by title, case-insensitively', async () => {
    const res = await authed(request(app).get('/api/tasks?search=DOCS'));
    expect(res.body.tasks.map((t) => t.title)).toEqual(['Write docs']);
  });

  it('treats regex characters in search as plain text', async () => {
    const res = await authed(request(app).get('/api/tasks?search=.*'));
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(0);
  });

  it('sorts by priority, high first', async () => {
    const res = await authed(request(app).get('/api/tasks?sort=priority'));
    expect(res.body.tasks.map((t) => t.priority)).toEqual(['high', 'medium', 'low']);
  });

  it('rejects an invalid filter value with 400', async () => {
    const res = await authed(request(app).get('/api/tasks?status=nope'));
    expect(res.status).toBe(400);
  });
});

describe('PUT /api/tasks/:id', () => {
  it('updates fields', async () => {
    const { body } = await createTask({ title: 'Old title' });
    const res = await authed(request(app).put(`/api/tasks/${body.task._id}`)).send({
      title: 'New title',
      priority: 'high',
    });

    expect(res.status).toBe(200);
    expect(res.body.task.title).toBe('New title');
    expect(res.body.task.priority).toBe('high');
  });

  it('can clear the due date with null', async () => {
    const { body } = await createTask({ title: 'x', dueDate: '2030-01-15' });
    const res = await authed(request(app).put(`/api/tasks/${body.task._id}`)).send({ dueDate: null });

    expect(res.status).toBe(200);
    expect(res.body.task.dueDate).toBeNull();
  });

  it('rejects an empty update body with 400', async () => {
    const { body } = await createTask({ title: 'x' });
    const res = await authed(request(app).put(`/api/tasks/${body.task._id}`)).send({});
    expect(res.status).toBe(400);
  });
});

describe('PATCH /api/tasks/:id/status', () => {
  it('moves a task between columns', async () => {
    const { body } = await createTask({ title: 'Move me' });
    const id = body.task._id;

    let res = await authed(request(app).patch(`/api/tasks/${id}/status`)).send({ status: 'in-progress' });
    expect(res.status).toBe(200);
    expect(res.body.task.status).toBe('in-progress');

    res = await authed(request(app).patch(`/api/tasks/${id}/status`)).send({ status: 'done' });
    expect(res.body.task.status).toBe('done');
  });

  it('rejects an invalid status with 400', async () => {
    const { body } = await createTask({ title: 'x' });
    const res = await authed(request(app).patch(`/api/tasks/${body.task._id}/status`)).send({ status: 'archived' });
    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/tasks/:id', () => {
  it('deletes a task', async () => {
    const { body } = await createTask({ title: 'Delete me' });
    const id = body.task._id;

    const res = await authed(request(app).delete(`/api/tasks/${id}`));
    expect(res.status).toBe(200);

    const after = await authed(request(app).get(`/api/tasks/${id}`));
    expect(after.status).toBe(404);
  });
});

describe('error handling', () => {
  it('returns 400 for a malformed id', async () => {
    const res = await authed(request(app).get('/api/tasks/not-an-id'));
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/invalid/i);
  });

  it('returns 404 for a well-formed id that does not exist', async () => {
    const res = await authed(request(app).get('/api/tasks/507f1f77bcf86cd799439011'));
    expect(res.status).toBe(404);
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await authed(request(app).post('/api/tasks'))
      .set('Content-Type', 'application/json')
      .send('{ bad json');
    expect(res.status).toBe(400);
  });

  it('returns 404 for an unknown route', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
  });
});

describe('data isolation between users', () => {
  it('does not let one user read, edit or delete another user’s task', async () => {
    const { body } = await createTask({ title: 'Private task' });
    const id = body.task._id;

    const other = await helpers.registerUser(request, app, { email: 'other@example.com' });
    const asOther = (req) => req.set('Authorization', `Bearer ${other.token}`);

    expect((await asOther(request(app).get(`/api/tasks/${id}`))).status).toBe(404);
    expect((await asOther(request(app).put(`/api/tasks/${id}`)).send({ title: 'hacked' })).status).toBe(404);
    expect((await asOther(request(app).delete(`/api/tasks/${id}`))).status).toBe(404);

    const list = await asOther(request(app).get('/api/tasks'));
    expect(list.body.count).toBe(0);
  });
});

describe('GET /api/tasks/stats', () => {
  it('counts tasks per status and overdue tasks', async () => {
    await createTask({ title: 'a' });
    await createTask({ title: 'b', status: 'in-progress' });
    await createTask({ title: 'c', status: 'done', dueDate: '2000-01-01' });
    await createTask({ title: 'd', dueDate: '2000-01-01' }); // overdue and not done

    const res = await authed(request(app).get('/api/tasks/stats'));
    expect(res.status).toBe(200);
    expect(res.body.stats).toEqual({
      todo: 2,
      'in-progress': 1,
      done: 1,
      total: 4,
      overdue: 1,
    });
  });
});
