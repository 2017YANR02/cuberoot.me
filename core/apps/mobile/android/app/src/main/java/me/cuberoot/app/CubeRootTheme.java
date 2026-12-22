package me.cuberoot.app;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.os.Build;
import android.view.View;
import android.view.Window;
import android.webkit.WebView;

import androidx.annotation.Nullable;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

/** Stores the active CubeRoot theme tokens so native chrome and dialogs match the web UI. */
final class CubeRootTheme {
    private static final String PREFS = "cuberoot_appearance";

    final boolean dark;
    final int background;
    final int popover;
    final int foreground;
    final int muted;
    final int mutedForeground;
    final int primary;
    final int primaryForeground;
    final int accent;
    final int border;

    private CubeRootTheme(
        boolean dark,
        int background,
        int popover,
        int foreground,
        int muted,
        int mutedForeground,
        int primary,
        int primaryForeground,
        int accent,
        int border
    ) {
        this.dark = dark;
        this.background = background;
        this.popover = popover;
        this.foreground = foreground;
        this.muted = muted;
        this.mutedForeground = mutedForeground;
        this.primary = primary;
        this.primaryForeground = primaryForeground;
        this.accent = accent;
        this.border = border;
    }

    static CubeRootTheme load(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        boolean systemDark = (context.getResources().getConfiguration().uiMode
            & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        boolean dark = prefs.contains("dark") ? prefs.getBoolean("dark", systemDark) : systemDark;
        if (dark) {
            int bg = ensureMatchingLuminance(prefs.getInt("background", 0xFF000000), true, 0xFF000000);
            return new CubeRootTheme(
                true,
                bg,
                prefs.getInt("popover", 0xFF262626),
                prefs.getInt("foreground", 0xFFEDEDED),
                prefs.getInt("muted", 0xFF2D2B29),
                prefs.getInt("mutedForeground", 0xFFA3A3A3),
                prefs.getInt("primary", 0xFFEDEDED),
                prefs.getInt("primaryForeground", 0xFF171717),
                prefs.getInt("accent", 0xFFD97757),
                prefs.getInt("border", 0xFF3A3835)
            );
        }
        int bg = ensureMatchingLuminance(prefs.getInt("background", 0xFFFAFAFA), false, 0xFFFAFAFA);
        return new CubeRootTheme(
            false,
            bg,
            prefs.getInt("popover", 0xFFFFFFFF),
            prefs.getInt("foreground", 0xFF171717),
            prefs.getInt("muted", 0xFFF3F1EE),
            prefs.getInt("mutedForeground", 0xFF737373),
            prefs.getInt("primary", 0xFF171717),
            prefs.getInt("primaryForeground", 0xFFFAFAFA),
            prefs.getInt("accent", 0xFFC15F3C),
            prefs.getInt("border", 0xFFE5E5E5)
        );
    }

    static CubeRootTheme save(
        Context context,
        boolean dark,
        @Nullable String background,
        @Nullable String popover,
        @Nullable String foreground,
        @Nullable String muted,
        @Nullable String mutedForeground,
        @Nullable String primary,
        @Nullable String primaryForeground,
        @Nullable String accent,
        @Nullable String border
    ) {
        int bgDefault = dark ? 0xFF000000 : 0xFFFAFAFA;
        int bg = ensureMatchingLuminance(parseColor(background, bgDefault), dark, bgDefault);
        int pop = parseColor(popover, dark ? 0xFF262626 : 0xFFFFFFFF);
        int fg = parseColor(foreground, dark ? 0xFFEDEDED : 0xFF171717);
        int mut = parseColor(muted, dark ? 0xFF2D2B29 : 0xFFF3F1EE);
        int mutFg = parseColor(mutedForeground, dark ? 0xFFA3A3A3 : 0xFF737373);
        int pri = parseColor(primary, dark ? 0xFFEDEDED : 0xFF171717);
        int priFg = parseColor(primaryForeground, dark ? 0xFF171717 : 0xFFFAFAFA);
        int acc = parseColor(accent, dark ? 0xFFD97757 : 0xFFC15F3C);
        int brd = parseColor(border, dark ? 0xFF3A3835 : 0xFFE5E5E5);

        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit()
            .putBoolean("dark", dark)
            .putInt("background", bg)
            .putInt("popover", pop)
            .putInt("foreground", fg)
            .putInt("muted", mut)
            .putInt("mutedForeground", mutFg)
            .putInt("primary", pri)
            .putInt("primaryForeground", priFg)
            .putInt("accent", acc)
            .putInt("border", brd)
            .apply();

        return new CubeRootTheme(dark, bg, pop, fg, mut, mutFg, pri, priFg, acc, brd);
    }

    static void applyWindowChrome(Activity activity, @Nullable WebView webView) {
        applyWindowChrome(activity, webView, load(activity));
    }

    @SuppressWarnings("deprecation")
    static void applyWindowChrome(Activity activity, @Nullable WebView webView, CubeRootTheme theme) {
        Window window = activity.getWindow();
        if (window == null) return;
        WindowCompat.setDecorFitsSystemWindows(window, false);
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setNavigationBarContrastEnforced(false);
            window.setStatusBarContrastEnforced(false);
        }
        View decor = window.getDecorView();
        decor.setBackgroundColor(theme.background);
        window.setBackgroundDrawable(new ColorDrawable(theme.background));
        if (webView != null) {
            webView.setBackgroundColor(theme.background);
        }
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decor);
        if (controller != null) {
            controller.setAppearanceLightStatusBars(!theme.dark);
            controller.setAppearanceLightNavigationBars(!theme.dark);
        }
    }

    private static int ensureMatchingLuminance(int color, boolean dark, int fallback) {
        double lum = (0.2126 * Color.red(color) + 0.7152 * Color.green(color) + 0.0722 * Color.blue(color)) / 255.0;
        return (lum < 0.5) == dark ? color : fallback;
    }

    private static int parseColor(@Nullable String hex, int fallback) {
        if (hex == null || hex.trim().isEmpty()) return fallback;
        try {
            return Color.parseColor(hex.trim());
        } catch (IllegalArgumentException ignored) {
            return fallback;
        }
    }
}
