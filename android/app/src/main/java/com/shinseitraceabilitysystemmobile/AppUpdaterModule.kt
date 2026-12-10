package com.shinseitraceabilitysystemmobile

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

class AppUpdaterModule(
  reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

  private val executor = Executors.newSingleThreadExecutor()
  private val isDownloading = AtomicBoolean(false)

  override fun getName(): String = NAME

  @ReactMethod
  fun canInstallPackages(promise: Promise) {
    try {
      val allowed = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        reactApplicationContext.packageManager.canRequestPackageInstalls()
      } else {
        true
      }
      promise.resolve(allowed)
    } catch (error: Throwable) {
      promise.reject("APP_UPDATER_PERMISSION_CHECK_ERROR", error.message, error)
    }
  }

  @ReactMethod
  fun openInstallPermissionSettings(promise: Promise) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val intent = Intent(
          Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
          Uri.parse("package:${reactApplicationContext.packageName}"),
        ).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactApplicationContext.startActivity(intent)
      }
      promise.resolve(true)
    } catch (error: Throwable) {
      promise.reject("APP_UPDATER_SETTINGS_ERROR", error.message, error)
    }
  }

  @ReactMethod
  fun downloadAndInstall(url: String, fileName: String, promise: Promise) {
    if (url.isBlank()) {
      promise.reject("APP_UPDATER_INVALID_URL", "URL download APK tidak valid")
      return
    }

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
      !reactApplicationContext.packageManager.canRequestPackageInstalls()
    ) {
      try {
        val intent = Intent(
          Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
          Uri.parse("package:${reactApplicationContext.packageName}"),
        ).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactApplicationContext.startActivity(intent)
      } catch (_: Throwable) {
        // Ignore if settings screen cannot be launched; still notify JS to guide user.
      }
      promise.reject(
        "INSTALL_PERMISSION_REQUIRED",
        "Aktifkan izin 'Install unknown apps' untuk aplikasi ini, lalu tekan Update lagi.",
      )
      return
    }

    if (!isDownloading.compareAndSet(false, true)) {
      promise.reject("APP_UPDATER_BUSY", "Proses unduhan pembaruan sedang berjalan")
      return
    }

    executor.execute {
      var connection: HttpURLConnection? = null
      try {
        val updatesDir = File(reactApplicationContext.cacheDir, "updates").apply {
          if (!exists()) {
            mkdirs()
          } else {
            listFiles()?.forEach { it.delete() }
          }
        }

        val safeName = fileName
          .ifBlank { "app-update.apk" }
          .replace(Regex("[^A-Za-z0-9._-]"), "_")
          .let { if (it.endsWith(".apk", ignoreCase = true)) it else "$it.apk" }

        val partFile = File(updatesDir, "$safeName.part")
        val targetFile = File(updatesDir, safeName)

        connection = openConnectionWithRedirects(url)
        val statusCode = connection.responseCode
        if (statusCode !in 200..299) {
          throw IllegalStateException("Server mengembalikan status HTTP $statusCode")
        }

        val totalBytes = connection.contentLengthLong
        var downloadedBytes = 0L
        var lastProgress = -1
        var lastEmitTime = 0L

        emitProgress(0L, totalBytes, if (totalBytes > 0) 0 else -1)

        connection.inputStream.use { input ->
          FileOutputStream(partFile).use { output ->
            val buffer = ByteArray(16 * 1024)
            while (true) {
              val bytesRead = input.read(buffer)
              if (bytesRead == -1) break
              output.write(buffer, 0, bytesRead)
              downloadedBytes += bytesRead

              val progress = if (totalBytes > 0) {
                ((downloadedBytes * 100) / totalBytes).toInt().coerceIn(0, 100)
              } else {
                -1
              }

              val now = System.currentTimeMillis()
              if (progress != lastProgress || now - lastEmitTime >= 150L) {
                lastProgress = progress
                lastEmitTime = now
                emitProgress(downloadedBytes, totalBytes, progress)
              }
            }
            output.flush()
          }
        }

        if (targetFile.exists()) {
          targetFile.delete()
        }
        if (!partFile.renameTo(targetFile)) {
          partFile.copyTo(targetFile, overwrite = true)
          partFile.delete()
        }

        emitProgress(downloadedBytes, if (totalBytes > 0) totalBytes else downloadedBytes, 100)

        val apkUri = FileProvider.getUriForFile(
          reactApplicationContext,
          "${reactApplicationContext.packageName}.fileprovider",
          targetFile,
        )

        val installIntent = Intent(Intent.ACTION_VIEW).apply {
          setDataAndType(apkUri, "application/vnd.android.package-archive")
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactApplicationContext.startActivity(installIntent)
        promise.resolve(true)
      } catch (error: Throwable) {
        promise.reject(
          "APP_UPDATER_DOWNLOAD_ERROR",
          error.message ?: "Gagal mengunduh APK pembaruan",
          error,
        )
      } finally {
        connection?.disconnect()
        isDownloading.set(false)
      }
    }
  }

  private fun openConnectionWithRedirects(initialUrl: String): HttpURLConnection {
    var currentUrl = initialUrl
    repeat(MAX_REDIRECTS) {
      val conn = (URL(currentUrl).openConnection() as HttpURLConnection).apply {
        instanceFollowRedirects = false
        connectTimeout = 15_000
        readTimeout = 30_000
        setRequestProperty("User-Agent", "ShinseiTraceabilityMobile")
      }
      val code = conn.responseCode
      if (code in 300..308) {
        val location = conn.getHeaderField("Location")
        conn.disconnect()
        if (location.isNullOrBlank()) {
          throw IllegalStateException("Redirect tanpa header Location (HTTP $code)")
        }
        currentUrl = URL(URL(currentUrl), location).toString()
      } else {
        return conn
      }
    }
    throw IllegalStateException("Terlalu banyak redirect saat mengunduh APK")
  }

  private fun emitProgress(bytesDownloaded: Long, totalBytes: Long, progress: Int) {
    val event = Arguments.createMap().apply {
      putDouble("bytesDownloaded", bytesDownloaded.toDouble())
      putDouble("totalBytes", totalBytes.toDouble())
      putInt("progress", progress)
    }

    try {
      reactApplicationContext
        .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
        .emit(EVENT_PROGRESS, event)
    } catch (_: Throwable) {
      // React context may already be shutting down.
    }
  }

  @ReactMethod
  fun addListener(eventName: String) = Unit

  @ReactMethod
  fun removeListeners(count: Int) = Unit

  override fun invalidate() {
    executor.shutdownNow()
    super.invalidate()
  }

  companion object {
    private const val NAME = "AppUpdater"
    private const val EVENT_PROGRESS = "AppUpdateDownloadProgress"
    private const val MAX_REDIRECTS = 5
  }
}
