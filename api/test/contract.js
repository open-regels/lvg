// Test helper: checks a handler response against api/openapi.yaml. A response must use a
// status the operation declares, the declared content type, carry every declared header,
// and have a body that matches the schema.
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import { expect } from 'vitest';

import { contract } from '../src/core/contract.js';

const CONTRACT_ID = 'lvg-contract';

// OpenAPI 3.0 schemas carry keywords JSON Schema does not know, such as `example`, so
// strict mode is off. Formats like `date` and `uri-reference` are still checked.
const ajv = new Ajv({ strict: false, allErrors: true });
addFormats(ajv);
ajv.addSchema({ $id: CONTRACT_ID, components: contract.components });

export const resolveRef = (node) => {
  if (!node?.$ref) return node;
  const path = node.$ref.replace(/^#\//, '').split('/');
  return path.reduce((value, key) => value[key], contract);
};

// Point local refs at the registered contract, so ajv can follow them.
const rewriteRefs = (schema) =>
  JSON.parse(JSON.stringify(schema).replaceAll('"$ref":"#/', `"$ref":"${CONTRACT_ID}#/`));

/** A validator for a schema from the contract; local refs resolve against the contract. */
export const compileSchema = (schema) => ajv.compile(rewriteRefs(schema));

const findOperation = (operationId) => {
  for (const methods of Object.values(contract.paths)) {
    for (const operation of Object.values(methods)) {
      if (operation?.operationId === operationId) return operation;
    }
  }
  throw new Error(`Unknown operationId ${operationId}`);
};

const headerValue = (headers, name) => {
  const key = Object.keys(headers ?? {}).find((k) => k.toLowerCase() === name.toLowerCase());
  return key === undefined ? undefined : headers[key];
};

export function expectValidResponse(operationId, response) {
  const operation = findOperation(operationId);
  const declared = resolveRef(operation.responses[String(response.status)]);
  expect(declared, `${operationId} does not declare status ${response.status}`).toBeDefined();

  // A header the contract marks `required: false` (such as the CSV's Content-Disposition) may
  // be absent; every other declared header must be there.
  for (const [name, header] of Object.entries(declared.headers ?? {})) {
    if (resolveRef(header).required === false) continue;
    expect(headerValue(response.headers, name), `missing header ${name}`).toBeDefined();
  }

  // The media type the response actually has, among those declared (JSON or CSV).
  const gekregen = headerValue(response.headers, 'Content-Type') ?? '';
  const declaredContent = Object.entries(declared.content ?? {});
  if (declaredContent.length === 0) return;
  const [contentType, media] =
    declaredContent.find(([type]) => gekregen.startsWith(type)) ?? declaredContent[0];
  expect(gekregen).toContain(contentType);

  const validate = compileSchema(media.schema);
  const valid = validate(response.body);
  expect(valid, JSON.stringify(validate.errors, null, 2)).toBe(true);
}
