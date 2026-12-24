package self.hosted.kept

import android.app.Application
import self.hosted.kept.network.NativeHttp
import self.hosted.kept.notifications.KeptNotifications
import self.hosted.kept.plugins.LanguageListeners
import self.hosted.kept.widget.WidgetUpdates

class KeptApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        KeptNotifications.ensureChannels(this)
        NativeHttp.install(this)
        WidgetUpdates.register()
        // Widgets und Benachrichtigungskanäle folgen der Sprache des Frontends.
        LanguageListeners.add { context ->
            KeptNotifications.ensureChannels(context)
            WidgetUpdates.redrawAll(context)
        }
    }
}
