package me.cuberoot.app;

import android.app.Activity;
import android.graphics.Color;
import android.text.Editable;
import android.text.InputFilter;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.WebView;
import android.widget.EditText;
import android.widget.FrameLayout;

import com.getcapacitor.JSObject;
import com.getcapacitor.WebViewListener;

/** System autofill targets one native editor. The web form draws the six digits. */
final class OneTimeCodeInput extends WebViewListener {
    private EditText editor;
    private int activeId;

    @Override public void onPageStarted(WebView web) {
        close();
    }

    void close() {
        if (editor == null) return;
        EditText old = editor;
        editor = null;
        if (old.hasFocus()) {
            old.getContext().getSystemService(InputMethodManager.class).hideSoftInputFromWindow(old.getWindowToken(), 0);
        }
        if (old.getParent() instanceof ViewGroup parent) parent.removeView(old);
    }

    boolean sync(Activity activity, WebView web, int id, JSObject bounds) {
        if (id <= 0) return false;
        if (bounds == null) {
            if (activeId == id) close();
            return true;
        }
        FrameLayout root = activity.findViewById(android.R.id.content);
        int width = bounds.optInt("width"), height = bounds.optInt("height");
        if (root == null || width <= 0 || width > web.getWidth() + 1 || height <= 0 ||
            height > 96 * web.getResources().getDisplayMetrics().density) return false;
        int[] origin = new int[2], offset = new int[2];
        web.getLocationInWindow(origin);
        root.getLocationInWindow(offset);
        FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(width, height);
        params.leftMargin = origin[0] - offset[0] + bounds.optInt("x");
        params.topMargin = origin[1] - offset[1] + bounds.optInt("y");
        if (editor != null && activeId == id) {
            editor.setLayoutParams(params);
            return true;
        }
        close();
        activeId = id;
        EditText field = new EditText(activity);
        field.setSingleLine();
        field.setInputType(InputType.TYPE_CLASS_NUMBER);
        field.setImeOptions(EditorInfo.IME_ACTION_DONE | EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING);
        field.setFilters(new InputFilter[] { new InputFilter.LengthFilter(6) });
        field.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_YES);
        field.setAutofillHints("phone".equals(bounds.optString("channel")) ? "smsOTPCode" : "emailOTPCode");
        field.setContentDescription(bounds.optString("label"));
        field.setSaveEnabled(false);
        field.setBackground(null);
        field.setCursorVisible(false);
        field.setTextColor(Color.TRANSPARENT);
        field.setOnClickListener(v -> field.setSelection(field.length()));
        field.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
            @Override public void onTextChanged(CharSequence s, int start, int before, int count) {}
            @Override public void afterTextChanged(Editable s) {
                if (editor != field || !s.toString().matches("[0-9]{0,6}")) return;
                // Keep the code out of Capacitor's logged plugin responses and global events.
                web.evaluateJavascript("document.querySelector('input[data-cr-otp=\"" + id +
                    "\"]')?.dispatchEvent(new CustomEvent('cuberoot:otp-input',{detail:'" + s + "'}))", null);
            }
        });
        editor = field;
        root.addView(field, params);
        if (!field.requestFocus()) {
            close();
            return false;
        }
        field.post(() -> {
            if (editor == field && field.hasFocus()) {
                activity.getSystemService(InputMethodManager.class).showSoftInput(field, 0);
            }
        });
        return true;
    }
}
