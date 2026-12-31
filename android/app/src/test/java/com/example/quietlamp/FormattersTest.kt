package com.example.quietlamp.ui.theme

import org.junit.Assert.assertEquals
import org.junit.Test

class FormattersTest {

    @Test
    fun formatsMillisAcrossZeroMinutesAndHours() {
        assertEquals("00:00", formatClockMillis(-500L))
        assertEquals("00:00", formatClockMillis(0L))
        assertEquals("01:05", formatClockMillis(65_000L))
        assertEquals("1:01:01", formatClockMillis(3_661_000L))
    }

    @Test
    fun formatsCountdownSeconds() {
        assertEquals("00:00", formatCountdownSeconds(-1))
        assertEquals("00:59", formatCountdownSeconds(59))
        assertEquals("05:00", formatCountdownSeconds(300))
        assertEquals("20:00", formatCountdownSeconds(1200))
    }
}
