package self.hosted.kept.plugins

import android.Manifest
import android.os.Build
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import self.hosted.kept.R
import self.hosted.kept.i18n.keptString
import self.hosted.kept.notifications.DebugLog
import self.hosted.kept.notifications.KeptNotifications
import self.hosted.kept.reminders.ReminderAlarms
import self.hosted.kept.reminders.ReminderStore
import self.hosted.kept.util.jsObjectOf
import self.hosted.kept.util.respond
import org.json.JSONArray

/**
 * Notifications for the frontend. The frontend addresses this plugin by the name it
 * has in the official app, where it also does location reminders. This app has none:
 * no location permission is requested, and no place is ever looked up or watched.
 * The location methods the frontend may still call answer "not available".
 */
@CapacitorPlugin(
    name = "KeptGeofence",
    permissions = [Permission(alias = "notifications", strings = [Manifest.permission.POST_NOTIFICATIONS])]
)
class KeptGeofencePlugin : Plugin() {

    // ---------------------------------------------------------------------
    // Location: not part of this app
    // ---------------------------------------------------------------------

    @PluginMethod
    fun getPermissionStatus(call: PluginCall) = call.resolve(noLocation())

    @PluginMethod
    fun requestForegroundLocationPermission(call: PluginCall) = call.resolve(noLocation())

    @PluginMethod
    fun openBackgroundLocationSettings(call: PluginCall) = call.resolve()

    @PluginMethod
    fun syncGeofences(call: PluginCall) =
        call.resolve(jsObjectOf("registered" to JSONArray(), "failed" to JSONArray()))

    @PluginMethod
    fun getPendingTriggeredEvents(call: PluginCall) = call.resolve(jsObjectOf("events" to JSONArray()))

    @PluginMethod
    fun acknowledgeTriggeredEvents(call: PluginCall) = call.resolve()

    private fun noLocation(): JSObject =
        jsObjectOf("foregroundGranted" to false, "backgroundGranted" to false, "status" to "denied")

    // ---------------------------------------------------------------------
    // Notifications
    // ---------------------------------------------------------------------

    @PluginMethod
    fun getNotificationPermissionStatus(call: PluginCall) = call.resolve(notificationStatus())

    @PluginMethod
    fun requestNotificationPermission(call: PluginCall) {
        KeptNotifications.ensureChannels(context)
        if (Build.VERSION.SDK_INT < 33 || KeptNotifications.hasPermission(context)) {
            call.resolve(notificationStatus())
        } else {
            markNotificationsAsked()
            requestPermissionForAlias("notifications", call, "notificationPermissionResult")
        }
    }

    @PermissionCallback
    private fun notificationPermissionResult(call: PluginCall) = call.resolve(notificationStatus())

    private fun notificationStatus(): JSObject {
        val granted = KeptNotifications.hasPermission(context) && KeptNotifications.areEnabled(context)
        val label = when {
            granted -> "granted"
            Build.VERSION.SDK_INT >= 33 && !prefs().getBoolean(KEY_NOTIFICATIONS_ASKED, false) -> "notDetermined"
            else -> "denied"
        }
        return jsObjectOf("granted" to granted, "status" to label)
    }

    private fun prefs() = context.getSharedPreferences("kept_permission_requests", 0)
    private fun markNotificationsAsked() = prefs().edit().putBoolean(KEY_NOTIFICATIONS_ASKED, true).apply()

    /** Wird u. a. von der Notification-Nachbildung in kept-android-bootstrap.js genutzt. */
    @PluginMethod
    fun postNotification(call: PluginCall) = respond(call, TAG) {
        // Fork tech-kev: kein Ersatztitel, KeptNotifications zeigt dann nur den Text.
        val title = call.getString("title")?.takeIf { it.isNotBlank() }.orEmpty()
        val key = call.getString("reminderId")?.takeIf { it.isNotBlank() }?.let { "web|reminder|$it" }
            ?: call.getString("tag")?.takeIf { it.isNotBlank() }?.let { "web|tag|$it" }
            ?: "web|${System.currentTimeMillis()}"
        val deepLink = call.getString("deepLink")?.takeIf { it.startsWith("kept://") }
        val posted = KeptNotifications.post(context, key, title, call.getString("body")?.ifBlank { null }, deepLink)
        jsObjectOf("posted" to posted, "notificationKey" to key)
    }

    @PluginMethod
    fun testNotification(call: PluginCall) = respond(call, TAG) {
        val posted = KeptNotifications.post(
            context, "test|${System.currentTimeMillis()}",
            context.keptString(R.string.test_notification_title), context.keptString(R.string.test_notification_body), null
        )
        jsObjectOf("posted" to posted)
    }

    @PluginMethod
    fun getNotificationDebugStatus(call: PluginCall) = respond(call, TAG) {
        jsObjectOf(
            "enabled" to KeptNotifications.areEnabled(context),
            "permissionGranted" to KeptNotifications.hasPermission(context),
            "reminderChannelImportance" to KeptNotifications.reminderChannelImportance(context),
            "canScheduleExactAlarms" to ReminderAlarms.canScheduleExact(context),
            "scheduledReminders" to ReminderStore.all(context).count { it.dueMs != null },
            "shownNotifications" to KeptNotifications.records(context).size
        )
    }

    @PluginMethod
    fun getNotificationDebugLog(call: PluginCall) = respond(call, TAG) {
        jsObjectOf("entries" to DebugLog.entries(context))
    }

    @PluginMethod
    fun clearNotificationDebugLog(call: PluginCall) = respond(call, TAG) {
        DebugLog.clear(context)
        null
    }

    companion object {
        private const val TAG = "KeptGeofence"
        private const val KEY_NOTIFICATIONS_ASKED = "notifications_asked"
    }
}
