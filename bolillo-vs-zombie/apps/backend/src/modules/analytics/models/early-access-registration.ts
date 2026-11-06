import { model } from "@medusajs/framework/utils"

const EarlyAccessRegistration = model.define("early_access_registration", {
  id: model.id().primaryKey(),
  customer_id: model.text().unique(),
  email: model.text(),
  first_name: model.text().nullable(),
  last_name: model.text().nullable(),
})

export default EarlyAccessRegistration
