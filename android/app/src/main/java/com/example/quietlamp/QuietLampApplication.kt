package com.example.quietlamp

import android.app.Application
import com.example.quietlamp.di.AppContainer

class QuietLampApplication : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
    }
}
