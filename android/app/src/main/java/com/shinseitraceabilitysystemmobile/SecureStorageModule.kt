package com.shinseitraceabilitysystemmobile

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.nio.charset.StandardCharsets
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * Stores sensitive configuration values encrypted with AES-256-GCM backed by AndroidKeyStore.
 */
class SecureStorageModule(
  reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  @ReactMethod
  fun setItem(key: String, value: String, promise: Promise) {
    try {
      val encrypted = encrypt(value)
      prefs().edit().putString(key, encrypted).apply()
      promise.resolve(true)
    } catch (error: Throwable) {
      promise.reject("SECURE_STORAGE_WRITE_ERROR", error.message, error)
    }
  }

  @ReactMethod
  fun getItem(key: String, promise: Promise) {
    try {
      val stored = prefs().getString(key, null)
      if (stored.isNullOrEmpty()) {
        promise.resolve(null)
        return
      }
      val decrypted = decrypt(stored)
      promise.resolve(decrypted)
    } catch (_: Throwable) {
      // Return null if stored payload was encrypted under an invalidated key.
      promise.resolve(null)
    }
  }

  @ReactMethod
  fun removeItem(key: String, promise: Promise) {
    try {
      prefs().edit().remove(key).apply()
      promise.resolve(true)
    } catch (error: Throwable) {
      promise.reject("SECURE_STORAGE_REMOVE_ERROR", error.message, error)
    }
  }

  private fun prefs() =
    reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  private fun getOrCreateSecretKey(): SecretKey {
    val keyStore = KeyStore.getInstance(ANDROID_KEYSTORE).apply { load(null) }
    val existing = keyStore.getKey(KEY_ALIAS, null) as? SecretKey
    if (existing != null) {
      return existing
    }

    val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, ANDROID_KEYSTORE)
    val spec = KeyGenParameterSpec.Builder(
      KEY_ALIAS,
      KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT,
    )
      .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
      .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
      .setKeySize(256)
      .build()
    generator.init(spec)
    return generator.generateKey()
  }

  private fun encrypt(plainText: String): String {
    val cipher = Cipher.getInstance(TRANSFORMATION)
    cipher.init(Cipher.ENCRYPT_MODE, getOrCreateSecretKey())
    val iv = cipher.iv
    val cipherBytes = cipher.doFinal(plainText.toByteArray(StandardCharsets.UTF_8))
    val ivB64 = Base64.encodeToString(iv, Base64.NO_WRAP)
    val cipherB64 = Base64.encodeToString(cipherBytes, Base64.NO_WRAP)
    return "$ivB64:$cipherB64"
  }

  private fun decrypt(payload: String): String {
    val parts = payload.split(":", limit = 2)
    if (parts.size != 2) {
      throw IllegalArgumentException("Invalid encrypted payload format")
    }
    val iv = Base64.decode(parts[0], Base64.NO_WRAP)
    val cipherBytes = Base64.decode(parts[1], Base64.NO_WRAP)

    val cipher = Cipher.getInstance(TRANSFORMATION)
    cipher.init(Cipher.DECRYPT_MODE, getOrCreateSecretKey(), GCMParameterSpec(128, iv))
    val plainBytes = cipher.doFinal(cipherBytes)
    return String(plainBytes, StandardCharsets.UTF_8)
  }

  companion object {
    const val NAME = "SecureStorage"
    private const val PREFS_NAME = "shinsei_secure_storage"
    private const val ANDROID_KEYSTORE = "AndroidKeyStore"
    private const val KEY_ALIAS = "shinsei_ota_secure_key"
    private const val TRANSFORMATION = "AES/GCM/NoPadding"
  }
}
