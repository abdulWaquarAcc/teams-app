import { randomUUID } from 'node:crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  UpdateCommand,
  DeleteCommand,
  ScanCommand,
  BatchWriteCommand,
} from '@aws-sdk/lib-dynamodb';

const TABLE = process.env.TABLE_NAME;
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const CATEGORIES = ['Design Systems', 'Engineering', 'AI & Data', 'Marketing', 'Cloud Infra'];
const STATUSES = ['Active', 'Pending', 'Completed', 'On Hold'];
const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// CORS headers are added by API Gateway (configured on the HTTP API).
const respond = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: body === undefined ? '' : JSON.stringify(body),
});

class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

function parseBody(event) {
  if (!event.body) throw new HttpError(400, 'Request body is required');
  const raw = event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body;
  try {
    const parsed = JSON.parse(raw);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error();
    return parsed;
  } catch {
    throw new HttpError(400, 'Request body must be a JSON object');
  }
}

function validate(input) {
  const errors = [];
  const str = (v) => (typeof v === 'string' ? v.trim() : '');

  const name = str(input.name);
  const client = str(input.client);
  if (!name) errors.push('name is required');
  if (!client) errors.push('client is required');

  const budget = input.budget;
  if (typeof budget !== 'number' || !Number.isFinite(budget) || budget < 0) {
    errors.push('budget must be a number >= 0');
  }

  const dueDate = str(input.dueDate);
  if (!DATE_RE.test(dueDate) || Number.isNaN(Date.parse(dueDate))) {
    errors.push('dueDate must be a valid date in YYYY-MM-DD format');
  }

  const category = input.category ?? CATEGORIES[0];
  const status = input.status ?? 'Active';
  const priority = input.priority ?? 'Medium';
  if (!CATEGORIES.includes(category)) errors.push(`category must be one of: ${CATEGORIES.join(', ')}`);
  if (!STATUSES.includes(status)) errors.push(`status must be one of: ${STATUSES.join(', ')}`);
  if (!PRIORITIES.includes(priority)) errors.push(`priority must be one of: ${PRIORITIES.join(', ')}`);

  if (input.notes !== undefined && typeof input.notes !== 'string') errors.push('notes must be a string');

  if (errors.length) throw new HttpError(400, errors.join('; '));

  return { name, client, category, status, priority, budget, dueDate, notes: str(input.notes) };
}

async function listItems() {
  const items = [];
  let ExclusiveStartKey;
  do {
    const res = await ddb.send(new ScanCommand({ TableName: TABLE, ExclusiveStartKey }));
    items.push(...(res.Items ?? []));
    ExclusiveStartKey = res.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return items;
}

async function createItem(event) {
  const fields = validate(parseBody(event));
  const now = new Date().toISOString();
  const item = { id: randomUUID(), ...fields, createdAt: now, updatedAt: now };
  await ddb.send(new PutCommand({ TableName: TABLE, Item: item }));
  return respond(201, item);
}

async function getItem(id) {
  const res = await ddb.send(new GetCommand({ TableName: TABLE, Key: { id } }));
  if (!res.Item) throw new HttpError(404, 'Item not found');
  return respond(200, res.Item);
}

async function updateItem(id, event) {
  const f = validate(parseBody(event));
  try {
    const res = await ddb.send(
      new UpdateCommand({
        TableName: TABLE,
        Key: { id },
        ConditionExpression: 'attribute_exists(id)',
        UpdateExpression:
          'SET #name = :name, #client = :client, category = :category, #status = :status, priority = :priority, budget = :budget, dueDate = :dueDate, notes = :notes, updatedAt = :updatedAt',
        ExpressionAttributeNames: { '#name': 'name', '#client': 'client', '#status': 'status' },
        ExpressionAttributeValues: {
          ':name': f.name,
          ':client': f.client,
          ':category': f.category,
          ':status': f.status,
          ':priority': f.priority,
          ':budget': f.budget,
          ':dueDate': f.dueDate,
          ':notes': f.notes,
          ':updatedAt': new Date().toISOString(),
        },
        ReturnValues: 'ALL_NEW',
      })
    );
    return respond(200, res.Attributes);
  } catch (err) {
    if (err.name === 'ConditionalCheckFailedException') throw new HttpError(404, 'Item not found');
    throw err;
  }
}

async function deleteItem(id) {
  await ddb.send(new DeleteCommand({ TableName: TABLE, Key: { id } }));
  return respond(204);
}

async function bulkDelete(event) {
  const { ids } = parseBody(event);
  if (!Array.isArray(ids) || ids.length === 0 || !ids.every((i) => typeof i === 'string' && i)) {
    throw new HttpError(400, 'ids must be a non-empty array of strings');
  }
  const unique = [...new Set(ids)];

  for (let i = 0; i < unique.length; i += 25) {
    let requests = unique.slice(i, i + 25).map((id) => ({ DeleteRequest: { Key: { id } } }));
    for (let attempt = 0; requests.length && attempt < 5; attempt++) {
      const res = await ddb.send(new BatchWriteCommand({ RequestItems: { [TABLE]: requests } }));
      requests = res.UnprocessedItems?.[TABLE] ?? [];
      if (requests.length) await new Promise((r) => setTimeout(r, 100 * 2 ** attempt));
    }
    if (requests.length) throw new HttpError(500, 'Some items could not be deleted, please retry');
  }
  return respond(200, { deleted: unique.length });
}

export const handler = async (event) => {
  try {
    const id = event.pathParameters?.id;
    switch (event.routeKey) {
      case 'GET /items':
        return respond(200, await listItems());
      case 'POST /items':
        return await createItem(event);
      case 'POST /items/bulk-delete':
        return await bulkDelete(event);
      case 'GET /items/{id}':
        return await getItem(id);
      case 'PUT /items/{id}':
        return await updateItem(id, event);
      case 'DELETE /items/{id}':
        return await deleteItem(id);
      default:
        throw new HttpError(404, 'Route not found');
    }
  } catch (err) {
    if (err instanceof HttpError) return respond(err.statusCode, { message: err.message });
    console.error(err);
    return respond(500, { message: 'Internal server error' });
  }
};
