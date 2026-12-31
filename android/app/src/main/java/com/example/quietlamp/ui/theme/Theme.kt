package com.example.quietlamp.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

private val NightBackground = Color(0xFF0B0E14)
private val NightSurface = Color(0xFF141923)
private val NightSurfaceVariant = Color(0xFF1D2433)
private val LanternAmber = Color(0xFFF2C572)
private val LanternAmberDark = Color(0xFF1A1405)
private val LanternContainer = Color(0xFF3A2F17)
private val LanternContainerText = Color(0xFFFFE0A6)
private val MoonlightBlue = Color(0xFFA7C0E8)
private val MoonlightBlueDark = Color(0xFF0E1A2B)
private val SoftOffWhite = Color(0xFFECEFF4)
private val MutedSlateText = Color(0xFFB6C0D2)
private val SubtleOutline = Color(0xFF333D52)
private val SoftError = Color(0xFFF2B8B5)
private val OnSoftError = Color(0xFF601410)

private val QuietLampDarkColors = darkColorScheme(
    primary = LanternAmber,
    onPrimary = LanternAmberDark,
    primaryContainer = LanternContainer,
    onPrimaryContainer = LanternContainerText,
    secondary = MoonlightBlue,
    onSecondary = MoonlightBlueDark,
    secondaryContainer = NightSurfaceVariant,
    onSecondaryContainer = SoftOffWhite,
    background = NightBackground,
    onBackground = SoftOffWhite,
    surface = NightSurface,
    onSurface = SoftOffWhite,
    surfaceVariant = NightSurfaceVariant,
    onSurfaceVariant = MutedSlateText,
    outline = SubtleOutline,
    error = SoftError,
    onError = OnSoftError,
)

private val QuietLampTypography = Typography(
    headlineMedium = TextStyle(
        fontSize = 28.sp,
        lineHeight = 36.sp,
        fontWeight = FontWeight.SemiBold,
    ),
    titleLarge = TextStyle(
        fontSize = 22.sp,
        lineHeight = 30.sp,
        fontWeight = FontWeight.SemiBold,
    ),
    titleMedium = TextStyle(
        fontSize = 19.sp,
        lineHeight = 26.sp,
        fontWeight = FontWeight.Medium,
    ),
    bodyLarge = TextStyle(
        fontSize = 18.sp,
        lineHeight = 26.sp,
        fontWeight = FontWeight.Normal,
    ),
    bodyMedium = TextStyle(
        fontSize = 16.sp,
        lineHeight = 24.sp,
        fontWeight = FontWeight.Normal,
    ),
    labelLarge = TextStyle(
        fontSize = 16.sp,
        lineHeight = 22.sp,
        fontWeight = FontWeight.Medium,
    ),
    labelMedium = TextStyle(
        fontSize = 14.sp,
        lineHeight = 20.sp,
        fontWeight = FontWeight.Medium,
    ),
)

@Composable
fun QuietLampTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = QuietLampDarkColors,
        typography = QuietLampTypography,
        content = content,
    )
}
