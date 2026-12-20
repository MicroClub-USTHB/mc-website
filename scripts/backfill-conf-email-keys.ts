/**
 * Sets `emailKey` on the MC Conf participants saved before it existed, so the one-registration-per-
 * inbox check sees them too. Safe to run again: it only writes the missing keys. Two participants
 * of one inbox are listed and left without a key, for the team to decide.
 *
 *   pnpm db:backfill-conf-email-keys
 */
import { ConfRegistrationModel } from "@/lib/conf/model"
import { confEmailKey } from "@/lib/conf/schema"
import { connectToDatabase } from "@/lib/mongodb"

import { run } from "./run"

run(async () => {
  await connectToDatabase()
  // Creates the new emailKey index; unlike syncIndexes, drops nothing.
  await ConfRegistrationModel.createIndexes()
  const missing = await ConfRegistrationModel.find({ emailKey: { $exists: false } })
    .select("edition email")
    .lean()

  let updated = 0
  for (const participant of missing) {
    try {
      await ConfRegistrationModel.updateOne(
        { _id: participant._id },
        { $set: { emailKey: confEmailKey(participant.email) } },
      )
      updated++
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error
      console.warn(`Same inbox as another participant, left as is: ${participant.email}`)
    }
  }
  console.info(`Checked ${missing.length} participants, updated ${updated}.`)
})
