import { MongoMemoryServer } from 'mongodb-memory-server'

// Vitest global setup: one MongoDB in memory for the whole test run. Test files read its
// address with inject('mongoUri'). The first run downloads the MongoDB binary once.
export default async function setup(project) {
  const mongo = await MongoMemoryServer.create()
  project.provide('mongoUri', mongo.getUri())

  return async function teardown() {
    await mongo.stop()
  }
}
