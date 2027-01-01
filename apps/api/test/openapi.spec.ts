import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA, ROUTE_ARGS_METADATA } from '@nestjs/common/constants.js';
import { ModulesContainer } from '@nestjs/core';
import { apiErrorSchema } from '@workcharter/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { IS_ADMIN_ONLY, IS_PUBLIC } from '../src/auth/decorators.js';
import { ZodPipe } from '../src/common/zod.pipe.js';
import { startApp, type TestApp } from './app.js';

// how Nest records which part of a request an argument is read from
const BODY = '3';
const QUERY = '4';

const argumentSchema = z.record(
  z.string(),
  z.object({ data: z.unknown().optional(), pipes: z.array(z.unknown()).default([]) }),
);

/** A controller class, as far as it is looked at here. */
type Controller = { name: string; prototype: object };

function jsonSchema(schema: z.ZodType) {
  const described = z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' });
  // OpenAPI 3.1 already says which dialect its schemas are written in
  delete described.$schema;
  return described;
}

const json = (schema: z.ZodType) => ({
  content: { 'application/json': { schema: jsonSchema(schema) } },
});

function operation(controller: Controller, name: string, path: string) {
  const handler: unknown = Reflect.get(controller.prototype, name);
  if (typeof handler !== 'function') return null;
  const method: unknown = Reflect.getMetadata(METHOD_METADATA, handler);
  if (typeof method !== 'number') return null;

  const has = (key: string) =>
    [handler, controller].some((target) => Reflect.getMetadata(key, target) === true);
  const args = argumentSchema.parse(
    Reflect.getMetadata(ROUTE_ARGS_METADATA, controller, name) ?? {},
  );
  const parameters: object[] = [...path.matchAll(/\{(\w+)\}/g)].map(([, parameter]) => ({
    name: parameter,
    in: 'path',
    required: true,
    schema: { type: 'string' },
  }));
  let requestBody;
  for (const [key, { data, pipes }] of Object.entries(args)) {
    const [kind] = key.split(':');
    const pipe = pipes.find((each) => each instanceof ZodPipe);
    if (kind === BODY && pipe) requestBody = { required: true, ...json(pipe.schema) };
    if (kind === QUERY && typeof data === 'string') {
      const schema = pipe ? jsonSchema(pipe.schema) : { type: 'string' };
      parameters.push({ name: data, in: 'query', schema });
    }
  }

  return {
    method: RequestMethod[method]?.toLowerCase() ?? '',
    details: {
      operationId: `${controller.name.replace('Controller', '')}.${name}`,
      ...(has(IS_ADMIN_ONLY) && { description: 'Admins only.' }),
      ...(has(IS_PUBLIC) && { security: [] }),
      ...(parameters.length > 0 && { parameters }),
      ...(requestBody && { requestBody }),
      responses: {
        '2XX': { description: 'Done' },
        default: { description: 'Refused', ...json(apiErrorSchema) },
      },
    },
  };
}

function describeApi(controllers: Controller[]) {
  const paths: Record<string, Record<string, object>> = {};
  for (const controller of controllers.toSorted((a, b) => a.name.localeCompare(b.name))) {
    for (const name of Object.getOwnPropertyNames(controller.prototype)) {
      const handler: unknown = Reflect.get(controller.prototype, name);
      if (typeof handler !== 'function' || name === 'constructor') continue;
      const path = [
        '/api/v1',
        Reflect.getMetadata(PATH_METADATA, controller),
        Reflect.getMetadata(PATH_METADATA, handler),
      ]
        .join('/')
        .replace(/\/+/g, '/')
        .replace(/\/$/, '')
        .replace(/:(\w+)/g, '{$1}');
      const found = operation(controller, name, path);
      if (found) (paths[path] ??= {})[found.method] = found.details;
    }
  }
  return {
    openapi: '3.1.0',
    info: {
      title: 'WorkCharter API',
      version: '1',
      description: 'Written from the server code by `apps/api/test/openapi.spec.ts`.',
    },
    components: {
      securitySchemes: { session: { type: 'apiKey', in: 'cookie', name: 'workcharter_session' } },
    },
    security: [{ session: [] }],
    paths,
  };
}

let server: TestApp;

beforeAll(async () => {
  server = await startApp();
});

afterAll(async () => {
  await server.stop();
});

describe('docs/openapi.json', () => {
  it('lists what the server answers to', async () => {
    const controllers = [...server.app.get(ModulesContainer).values()].flatMap((module) =>
      [...module.controllers.values()].flatMap(({ metatype }) =>
        typeof metatype === 'function' ? [metatype] : [],
      ),
    );

    await expect(`${JSON.stringify(describeApi(controllers), null, 2)}\n`).toMatchFileSnapshot(
      '../../../docs/openapi.json',
    );
  });
});
