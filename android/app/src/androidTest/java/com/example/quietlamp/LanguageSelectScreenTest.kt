package com.example.quietlamp

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import com.example.quietlamp.data.model.LanguageOption
import com.example.quietlamp.ui.screens.language.LanguageSelectScreen
import com.example.quietlamp.ui.theme.QuietLampTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class LanguageSelectScreenTest {

    @get:Rule
    val composeRule = createComposeRule()

    @Test
    fun displaysConfiguredLanguagesAndInvokesSelectionCallback() {
        var selectedCode: String? = null
        val options = listOf(
            LanguageOption(code = "ta", nativeLabel = "தமிழ்"),
            LanguageOption(code = "ml", nativeLabel = "മലയാളം"),
        )

        composeRule.setContent {
            QuietLampTheme {
                LanguageSelectScreen(
                    languages = options,
                    onSelectLanguage = { selectedCode = it },
                )
            }
        }

        composeRule.onNodeWithText("தமிழ்").assertIsDisplayed()
        composeRule.onNodeWithText("മലയാളം").assertIsDisplayed().performClick()

        assertEquals("ml", selectedCode)
    }
}
