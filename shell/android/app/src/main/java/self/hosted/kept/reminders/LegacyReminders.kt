package self.hosted.kept.reminders

import android.content.Context
import org.json.JSONObject

/**
 * Older plugin interface (syncTimeReminders) that the frontend only uses without
 * "durableActions". Its reminders share the same planner but live in their own
 * pseudo workspace, which the server reminder sync uses as well.
 */
object LegacyReminders {
    const val WORKSPACE = "__legacy"
    const val TIME_GENERATION = "time"

    fun isLegacy(schedule: ReminderSchedule) = schedule.workspaceId == WORKSPACE

    fun timeSchedule(json: JSONObject): ReminderSchedule? {
        val id = json.optString("id").ifBlank { return null }
        val fireAt = json.optLong("fireAtMs", -1).takeIf { it > 0 } ?: return null
        return ReminderSchedule(
            workspaceId = WORKSPACE,
            generation = TIME_GENERATION,
            syncId = id,
            reminderId = id.toLongOrNull() ?: id.hashCode().toLong(),
            noteId = null,
            title = json.optString("title").ifBlank { "Reminder" },
            body = json.optString("body").ifBlank { null },
            deepLink = json.optString("deepLink").ifBlank { null },
            timezone = "UTC",
            repeatRuleJson = null,
            scheduleVersion = 1,
            anchorMs = fireAt,
            dueMs = fireAt,
            location = null
        )
    }

    /** Ersetzt alle Termine einer Legacy-Generation durch [schedules]. */
    fun replace(context: Context, generation: String, schedules: List<ReminderSchedule>, nowMs: Long = System.currentTimeMillis()) {
        val removed = ReminderStore.transaction(context) { store ->
            val old = store.values.filter { it.workspaceId == WORKSPACE && it.generation == generation }.map { it.key }
            old.forEach(store::remove)
            schedules.forEach { store[it.key] = it }
            old.filterNot { key -> schedules.any { it.key == key } }
        }
        removed.forEach { ReminderAlarms.cancel(context, it) }
        schedules.forEach { schedule ->
            val due = schedule.dueMs ?: return@forEach
            if (due > nowMs) ReminderAlarms.arm(context, schedule, due)
        }
    }

    fun remove(context: Context, generation: String, id: String) {
        val key = ReminderSchedule.key(WORKSPACE, generation, id)
        ReminderStore.transaction(context) { it.remove(key) }
        ReminderAlarms.cancel(context, key)
    }
}
