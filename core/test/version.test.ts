import { expect, test } from 'vitest'
import { SCHEMA_VERSION } from '../src/index'

test('every persisted doc starts at schema version 1', () => {
  expect(SCHEMA_VERSION).toBe(1)
})
