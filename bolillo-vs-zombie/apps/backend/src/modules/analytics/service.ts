import { MedusaService } from "@medusajs/framework/utils"
import AnalyticsEvent from "./models/analytics-event"
import EarlyAccessRegistration from "./models/early-access-registration"
import {
  ANALYTICS_SUMMARY_EVENT_NAMES,
  type AnalyticsEventInput,
} from "./types"

class AnalyticsModuleService extends MedusaService({
  AnalyticsEvent,
  EarlyAccessRegistration,
}) {
  async recordEvent(input: AnalyticsEventInput) {
    const existing = await this.listAnalyticsEvents({
      event_id: input.event_id,
    })

    if (existing.length > 0) {
      return { event: existing[0], created: false }
    }

    try {
      const event = await this.createAnalyticsEvents(input)
      return { event, created: true }
    } catch (error) {
      const duplicate = await this.listAnalyticsEvents({
        event_id: input.event_id,
      })

      if (duplicate.length > 0) {
        return { event: duplicate[0], created: false }
      }

      throw error
    }
  }

  async getSummary(from: Date, to: Date) {
    const eventCounts = new Map<string, number>(
      ANALYTICS_SUMMARY_EVENT_NAMES.map((eventName) => [eventName, 0])
    )
    const pageViewsByPath = new Map<string, number>()
    let totalEvents = 0
    let skip = 0
    const take = 1000

    while (true) {
      const [events, count] = await this.listAndCountAnalyticsEvents(
        {
          created_at: {
            $gte: from,
            $lte: to,
          },
        },
        { take, skip }
      )

      for (const event of events) {
        eventCounts.set(
          event.event_name,
          (eventCounts.get(event.event_name) ?? 0) + 1
        )

        if (event.event_name === "page_view") {
          pageViewsByPath.set(
            event.path,
            (pageViewsByPath.get(event.path) ?? 0) + 1
          )
        }
      }

      totalEvents += events.length
      skip += events.length

      if (skip >= count || events.length === 0) {
        break
      }
    }

    const [, earlyAccessCount] =
      await this.listAndCountEarlyAccessRegistrations(
        {
          created_at: {
            $gte: from,
            $lte: to,
          },
        },
        { take: 1, skip: 0 }
      )

    eventCounts.set("early_access_registered", earlyAccessCount)
    totalEvents += earlyAccessCount

    return {
      total_events: totalEvents,
      events_by_name: Object.fromEntries(eventCounts),
      page_views_by_path: Object.fromEntries(pageViewsByPath),
    }
  }

  async registerEarlyAccess(input: {
    customer_id: string
    email: string
    first_name: string | null
    last_name: string | null
  }) {
    const existing = await this.listEarlyAccessRegistrations({
      customer_id: input.customer_id,
    })

    if (existing.length > 0) {
      return { registration: existing[0], created: false }
    }

    try {
      const registration = await this.createEarlyAccessRegistrations(input)
      return { registration, created: true }
    } catch (error) {
      const duplicate = await this.listEarlyAccessRegistrations({
        customer_id: input.customer_id,
      })

      if (duplicate.length > 0) {
        return { registration: duplicate[0], created: false }
      }

      throw error
    }
  }
}

export default AnalyticsModuleService
