package me.cuberoot.app;

import android.app.Activity;
import android.app.Dialog;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.ClipDrawable;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.LayerDrawable;
import android.graphics.drawable.RippleDrawable;
import android.text.method.LinkMovementMethod;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;

import androidx.annotation.Nullable;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import java.util.List;

/** Unified CubeRoot native dialogs and bottom sheets matching the shared Apple-style language. */
final class CubeRootSheetDialog {
    private CubeRootSheetDialog() {}

    static Dialog showAlertCard(
        Activity activity,
        CharSequence title,
        CharSequence message,
        boolean linkify,
        @Nullable CharSequence primaryLabel,
        @Nullable Runnable onPrimary,
        @Nullable CharSequence secondaryLabel,
        @Nullable Runnable onSecondary,
        @Nullable Runnable onCancel
    ) {
        CubeRootTheme theme = CubeRootTheme.load(activity);
        Dialog dialog = createDialog(activity, false);
        LinearLayout card = createSurface(activity, theme, 24);
        int padH = dp(activity, 22);
        int padTop = dp(activity, 22);
        int padBottom = dp(activity, 18);
        card.setPadding(padH, padTop, padH, padBottom);

        TextView titleView = new TextView(activity);
        titleView.setText(title);
        titleView.setTextColor(theme.foreground);
        titleView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        titleView.setTypeface(Typeface.DEFAULT_BOLD);
        titleView.setLineSpacing(0, 1.25f);
        card.addView(titleView);

        ScrollView scroller = new ScrollView(activity);
        scroller.setOverScrollMode(View.OVER_SCROLL_IF_CONTENT_SCROLLS);
        LinearLayout.LayoutParams scrollParams = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f
        );
        scrollParams.topMargin = dp(activity, 10);
        scrollParams.bottomMargin = dp(activity, 20);
        scroller.setLayoutParams(scrollParams);

        TextView bodyView = new TextView(activity);
        bodyView.setText(message);
        bodyView.setTextColor(theme.mutedForeground);
        bodyView.setLinkTextColor(theme.accent);
        bodyView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14.5f);
        bodyView.setLineSpacing(0, 1.45f);
        if (linkify) {
            bodyView.setMovementMethod(LinkMovementMethod.getInstance());
        }
        scroller.addView(bodyView);
        card.addView(scroller);

        LinearLayout actions = createActionColumn(activity);
        boolean[] handled = { false };
        if (primaryLabel != null && onPrimary != null) {
            actions.addView(createPillButton(activity, primaryLabel, theme.primary, theme.primaryForeground, true, () -> {
                handled[0] = true;
                dialog.dismiss();
                onPrimary.run();
            }));
        }
        if (secondaryLabel != null) {
            TextView secondary = createPillButton(activity, secondaryLabel, theme.muted, theme.foreground, false, () -> {
                handled[0] = true;
                dialog.dismiss();
                if (onSecondary != null) onSecondary.run();
            });
            LinearLayout.LayoutParams secParams = (LinearLayout.LayoutParams) secondary.getLayoutParams();
            if (primaryLabel != null) secParams.topMargin = dp(activity, 10);
            actions.addView(secondary);
        }
        card.addView(actions);

        dialog.setOnCancelListener(d -> {
            if (!handled[0] && onCancel != null) {
                handled[0] = true;
                onCancel.run();
            }
        });
        presentCard(activity, dialog, card);
        return dialog;
    }

    static final class ProgressHandle {
        final Dialog dialog;
        private final TextView messageView;
        private final ProgressBar bar;

        ProgressHandle(Dialog dialog, TextView messageView, ProgressBar bar) {
            this.dialog = dialog;
            this.messageView = messageView;
            this.bar = bar;
        }

        void update(CharSequence text, int percent) {
            messageView.setText(text);
            bar.setIndeterminate(percent <= 0);
            if (percent > 0) bar.setProgress(Math.min(100, percent));
        }

        void dismiss() {
            if (dialog.isShowing()) dialog.dismiss();
        }
    }

    static ProgressHandle showProgressCard(
        Activity activity,
        CharSequence title,
        CharSequence initialMessage,
        CharSequence cancelLabel,
        Runnable onCancel
    ) {
        CubeRootTheme theme = CubeRootTheme.load(activity);
        Dialog dialog = createDialog(activity, false);
        LinearLayout card = createSurface(activity, theme, 24);
        int pad = dp(activity, 22);
        card.setPadding(pad, pad, pad, dp(activity, 18));

        TextView titleView = new TextView(activity);
        titleView.setText(title);
        titleView.setTextColor(theme.foreground);
        titleView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 17.5f);
        titleView.setTypeface(Typeface.DEFAULT_BOLD);
        card.addView(titleView);

        TextView messageView = new TextView(activity);
        messageView.setText(initialMessage);
        messageView.setTextColor(theme.mutedForeground);
        messageView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14.5f);
        LinearLayout.LayoutParams msgParams = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT
        );
        msgParams.topMargin = dp(activity, 8);
        messageView.setLayoutParams(msgParams);
        card.addView(messageView);

        ProgressBar bar = new ProgressBar(activity, null, android.R.attr.progressBarStyleHorizontal);
        bar.setMax(100);
        bar.setProgress(0);
        bar.setIndeterminate(true);
        bar.setIndeterminateTintList(ColorStateList.valueOf(theme.accent));
        GradientDrawable track = new GradientDrawable();
        track.setColor(theme.muted);
        track.setCornerRadius(dp(activity, 999));
        GradientDrawable fill = new GradientDrawable();
        fill.setColor(theme.accent);
        fill.setCornerRadius(dp(activity, 999));
        ClipDrawable progressClip = new ClipDrawable(fill, Gravity.START, ClipDrawable.HORIZONTAL);
        LayerDrawable barLayers = new LayerDrawable(new Drawable[]{ track, progressClip });
        barLayers.setId(0, android.R.id.background);
        barLayers.setId(1, android.R.id.progress);
        bar.setProgressDrawable(barLayers);
        LinearLayout.LayoutParams barParams = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, dp(activity, 6)
        );
        barParams.topMargin = dp(activity, 16);
        barParams.bottomMargin = dp(activity, 20);
        bar.setLayoutParams(barParams);
        card.addView(bar);

        boolean[] handled = { false };
        TextView cancelBtn = createPillButton(activity, cancelLabel, theme.muted, theme.foreground, false, () -> {
            handled[0] = true;
            dialog.dismiss();
            onCancel.run();
        });
        card.addView(cancelBtn);

        dialog.setOnCancelListener(d -> {
            if (!handled[0]) {
                handled[0] = true;
                onCancel.run();
            }
        });
        presentCard(activity, dialog, card);
        return new ProgressHandle(dialog, messageView, bar);
    }

    interface DeviceSelectListener {
        void onSelect(int index);
    }

    static final class DevicePickerSheet {
        final Dialog dialog;
        private final Activity activity;
        private final CubeRootTheme theme;
        private final TextView titleView;
        private final ProgressBar spinner;
        private final TextView emptyView;
        private final LinearLayout listContainer;
        private final DeviceSelectListener onSelect;

        DevicePickerSheet(
            Activity activity,
            CubeRootTheme theme,
            Dialog dialog,
            TextView titleView,
            ProgressBar spinner,
            TextView emptyView,
            LinearLayout listContainer,
            DeviceSelectListener onSelect
        ) {
            this.activity = activity;
            this.theme = theme;
            this.dialog = dialog;
            this.titleView = titleView;
            this.spinner = spinner;
            this.emptyView = emptyView;
            this.listContainer = listContainer;
            this.onSelect = onSelect;
        }

        void setTitle(CharSequence title, boolean scanning) {
            titleView.setText(title);
            spinner.setVisibility(scanning ? View.VISIBLE : View.GONE);
        }

        void setEmptyMessage(CharSequence text) {
            emptyView.setText(text);
        }

        void setDevices(List<String> names) {
            listContainer.removeAllViews();
            emptyView.setVisibility(names.isEmpty() ? View.VISIBLE : View.GONE);
            for (int i = 0; i < names.size(); i++) {
                final int index = i;
                String name = names.get(i);
                LinearLayout row = new LinearLayout(activity);
                row.setOrientation(LinearLayout.HORIZONTAL);
                row.setGravity(Gravity.CENTER_VERTICAL);
                row.setMinimumHeight(dp(activity, 52));
                row.setPadding(dp(activity, 16), dp(activity, 12), dp(activity, 16), dp(activity, 12));
                row.setBackground(createRoundedRipple(theme.muted, theme.foreground, dp(activity, 14)));
                row.setClickable(true);
                row.setFocusable(true);

                View dot = new View(activity);
                GradientDrawable dotDrawable = new GradientDrawable();
                dotDrawable.setShape(GradientDrawable.OVAL);
                dotDrawable.setColor(theme.accent);
                dot.setBackground(dotDrawable);
                LinearLayout.LayoutParams dotParams = new LinearLayout.LayoutParams(dp(activity, 8), dp(activity, 8));
                dotParams.setMarginEnd(dp(activity, 12));
                dot.setLayoutParams(dotParams);
                row.addView(dot);

                TextView label = new TextView(activity);
                label.setText(name);
                label.setTextColor(theme.foreground);
                label.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15.5f);
                label.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.NORMAL));
                row.addView(label);

                row.setOnClickListener(v -> onSelect.onSelect(index));
                LinearLayout.LayoutParams rowParams = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT
                );
                if (i > 0) rowParams.topMargin = dp(activity, 8);
                row.setLayoutParams(rowParams);
                listContainer.addView(row);
            }
        }

        void dismiss() {
            if (dialog.isShowing()) dialog.dismiss();
        }
    }

    static DevicePickerSheet showDevicePickerSheet(
        Activity activity,
        CharSequence scanningTitle,
        CharSequence emptyHint,
        CharSequence cancelLabel,
        DeviceSelectListener onSelect,
        Runnable onCancel
    ) {
        CubeRootTheme theme = CubeRootTheme.load(activity);
        Dialog dialog = createDialog(activity, true);
        LinearLayout sheet = createSurface(activity, theme, 26);
        int padH = dp(activity, 20);
        sheet.setPadding(padH, dp(activity, 12), padH, dp(activity, 18));

        View grabber = new View(activity);
        GradientDrawable grabberBg = new GradientDrawable();
        grabberBg.setColor(theme.border);
        grabberBg.setCornerRadius(dp(activity, 999));
        grabber.setBackground(grabberBg);
        LinearLayout.LayoutParams grabberParams = new LinearLayout.LayoutParams(dp(activity, 36), dp(activity, 4));
        grabberParams.gravity = Gravity.CENTER_HORIZONTAL;
        grabberParams.bottomMargin = dp(activity, 16);
        grabber.setLayoutParams(grabberParams);
        sheet.addView(grabber);

        LinearLayout header = new LinearLayout(activity);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);
        TextView titleView = new TextView(activity);
        titleView.setText(scanningTitle);
        titleView.setTextColor(theme.foreground);
        titleView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        titleView.setTypeface(Typeface.DEFAULT_BOLD);
        LinearLayout.LayoutParams titleParams = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        titleView.setLayoutParams(titleParams);
        header.addView(titleView);

        ProgressBar spinner = new ProgressBar(activity, null, android.R.attr.progressBarStyleSmall);
        spinner.setIndeterminate(true);
        spinner.setIndeterminateTintList(ColorStateList.valueOf(theme.accent));
        LinearLayout.LayoutParams spinParams = new LinearLayout.LayoutParams(dp(activity, 20), dp(activity, 20));
        spinParams.setMarginStart(dp(activity, 10));
        spinner.setLayoutParams(spinParams);
        header.addView(spinner);
        sheet.addView(header);

        TextView emptyView = new TextView(activity);
        emptyView.setText(emptyHint);
        emptyView.setTextColor(theme.mutedForeground);
        emptyView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f);
        emptyView.setPadding(0, dp(activity, 20), 0, dp(activity, 20));
        emptyView.setGravity(Gravity.CENTER);
        sheet.addView(emptyView);

        ScrollView scroller = new ScrollView(activity);
        scroller.setOverScrollMode(View.OVER_SCROLL_IF_CONTENT_SCROLLS);
        LinearLayout listContainer = new LinearLayout(activity);
        listContainer.setOrientation(LinearLayout.VERTICAL);
        scroller.addView(listContainer);
        LinearLayout.LayoutParams listParams = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f
        );
        listParams.topMargin = dp(activity, 14);
        listParams.bottomMargin = dp(activity, 16);
        scroller.setLayoutParams(listParams);
        sheet.addView(scroller);

        boolean[] handled = { false };
        TextView cancelBtn = createPillButton(activity, cancelLabel, theme.muted, theme.foreground, false, () -> {
            handled[0] = true;
            dialog.dismiss();
            onCancel.run();
        });
        sheet.addView(cancelBtn);

        dialog.setOnCancelListener(d -> {
            if (!handled[0]) {
                handled[0] = true;
                onCancel.run();
            }
        });
        presentSheet(activity, dialog, sheet);
        return new DevicePickerSheet(
            activity, theme, dialog, titleView, spinner, emptyView, listContainer,
            index -> {
                handled[0] = true;
                onSelect.onSelect(index);
            }
        );
    }

    private static Dialog createDialog(Activity activity, boolean sheet) {
        Dialog dialog = new Dialog(activity);
        dialog.requestWindowFeature(Window.FEATURE_NO_TITLE);
        dialog.setCanceledOnTouchOutside(true);
        Window window = dialog.getWindow();
        if (window != null) {
            window.setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));
            window.addFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND);
            window.setDimAmount(0.42f);
            window.setWindowAnimations(sheet
                ? android.R.style.Animation_InputMethod
                : android.R.style.Animation_Dialog);
        }
        return dialog;
    }

    private static void presentCard(Activity activity, Dialog dialog, LinearLayout card) {
        FrameLayout wrapper = new FrameLayout(activity);
        int marginH = dp(activity, 20);
        int marginV = dp(activity, 24);
        wrapper.setPadding(marginH, marginV, marginH, marginV);
        int maxWidth = dp(activity, 380);
        int screenWidth = activity.getResources().getDisplayMetrics().widthPixels;
        int cardWidth = Math.min(maxWidth, Math.max(dp(activity, 260), screenWidth - marginH * 2));
        FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(
            cardWidth, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER
        );
        wrapper.addView(card, params);
        dialog.setContentView(wrapper);
        Window window = dialog.getWindow();
        if (window != null) {
            window.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            window.setGravity(Gravity.CENTER);
        }
        dialog.show();
    }

    private static void presentSheet(Activity activity, Dialog dialog, LinearLayout sheet) {
        FrameLayout wrapper = new FrameLayout(activity);
        int marginH = dp(activity, 12);
        int baseBottom = dp(activity, 12);
        wrapper.setPadding(marginH, dp(activity, 24), marginH, baseBottom);
        ViewCompat.setOnApplyWindowInsetsListener(wrapper, (v, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(marginH + bars.left, dp(activity, 24) + bars.top,
                marginH + bars.right, baseBottom + bars.bottom);
            return insets;
        });
        int maxWidth = dp(activity, 460);
        int screenWidth = activity.getResources().getDisplayMetrics().widthPixels;
        int screenHeight = activity.getResources().getDisplayMetrics().heightPixels;
        int sheetWidth = Math.min(maxWidth, Math.max(dp(activity, 280), screenWidth - marginH * 2));
        FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(
            sheetWidth, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL
        );
        sheet.setMinimumHeight(dp(activity, 200));
        sheet.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or_, ob) -> {
            int maxHeight = Math.round(screenHeight * 0.68f);
            if (v.getHeight() > maxHeight) {
                ViewGroup.LayoutParams lp = v.getLayoutParams();
                if (lp != null && lp.height != maxHeight) {
                    lp.height = maxHeight;
                    v.setLayoutParams(lp);
                }
            }
        });
        wrapper.addView(sheet, params);
        dialog.setContentView(wrapper);
        Window window = dialog.getWindow();
        if (window != null) {
            window.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            window.setGravity(Gravity.BOTTOM);
        }
        dialog.show();
    }

    private static LinearLayout createSurface(Activity activity, CubeRootTheme theme, int radiusDp) {
        LinearLayout layout = new LinearLayout(activity);
        layout.setOrientation(LinearLayout.VERTICAL);
        GradientDrawable background = new GradientDrawable();
        background.setColor(theme.popover);
        background.setCornerRadius(dp(activity, radiusDp));
        background.setStroke(Math.max(1, dp(activity, 1)), theme.border);
        layout.setBackground(background);
        layout.setElevation(dp(activity, 14));
        return layout;
    }

    private static LinearLayout createActionColumn(Activity activity) {
        LinearLayout actions = new LinearLayout(activity);
        actions.setOrientation(LinearLayout.VERTICAL);
        return actions;
    }

    private static TextView createPillButton(
        Activity activity,
        CharSequence text,
        int fillColor,
        int textColor,
        boolean bold,
        Runnable onClick
    ) {
        TextView button = new TextView(activity);
        button.setText(text);
        button.setTextColor(textColor);
        button.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15.5f);
        button.setTypeface(bold ? Typeface.DEFAULT_BOLD : Typeface.DEFAULT);
        button.setGravity(Gravity.CENTER);
        button.setMinimumHeight(dp(activity, 46));
        button.setPadding(dp(activity, 20), dp(activity, 11), dp(activity, 20), dp(activity, 11));
        button.setBackground(createRoundedRipple(fillColor, textColor, dp(activity, 999)));
        button.setClickable(true);
        button.setFocusable(true);
        button.setOnClickListener(v -> onClick.run());
        button.setLayoutParams(new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT
        ));
        return button;
    }

    private static Drawable createRoundedRipple(int fillColor, int rippleBaseColor, int radiusPx) {
        GradientDrawable content = new GradientDrawable();
        content.setColor(fillColor);
        content.setCornerRadius(radiusPx);
        GradientDrawable mask = new GradientDrawable();
        mask.setColor(Color.WHITE);
        mask.setCornerRadius(radiusPx);
        int rippleColor = Color.argb(
            36, Color.red(rippleBaseColor), Color.green(rippleBaseColor), Color.blue(rippleBaseColor)
        );
        return new RippleDrawable(ColorStateList.valueOf(rippleColor), content, mask);
    }

    private static int dp(Activity activity, int value) {
        return Math.round(value * activity.getResources().getDisplayMetrics().density);
    }
}
