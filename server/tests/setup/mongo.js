import { MongoMemoryReplSet } from 'mongodb-memory-server'

// Vitest global setup: one MongoDB in memory for the whole test run. It runs as a one-member
// replica set, like Atlas, so transactions work. Test files read its address with
// inject('mongoUri'). The first run downloads the MongoDB binary once.
export default async function setup(project) {
  const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
  project.provide('mongoUri', mongo.getUri())

  return async function teardown() {
    await mongo.stop()
  }
}
