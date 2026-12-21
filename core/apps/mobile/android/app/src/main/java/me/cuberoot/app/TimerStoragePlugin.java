package me.cuberoot.app;

import android.content.Intent;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.net.Uri;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

@CapacitorPlugin(name = "TimerStorage")
public final class TimerStoragePlugin extends Plugin {
    @Override public void load() { accept(getActivity().getIntent()); }
    @Override protected void handleOnNewIntent(Intent intent) { accept(intent); }

    private void accept(Intent intent) {
        if (!"me.cuberoot.IMPORT_TIMER".equals(intent.getAction())) return;
        Uri uri = intent.getData();
        intent.setAction(null);
        if (uri == null || !"content".equals(uri.getScheme())) return;
        getBridge().execute(() -> {
            JSObject result = new JSObject();
            try (InputStream input = getContext().getContentResolver().openInputStream(uri);
                 ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
                byte[] block = new byte[65536];
                for (int n; (n = input.read(block)) != -1;) {
                    if (bytes.size() + n > 128 * 1024 * 1024) throw new java.io.IOException();
                    bytes.write(block, 0, n);
                }
                result.put("data", Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP));
            } catch (Exception error) { result.put("error", true); }
            notifyListeners("incoming", result, true);
        });
    }

    @PluginMethod public void records(PluginCall call) {
        try (SQLiteDatabase db = getContext().openOrCreateDatabase("timer.sqlite", 0, null)) {
            db.execSQL("CREATE TABLE IF NOT EXISTS timer(k TEXT PRIMARY KEY,v TEXT NOT NULL)");
            String patch = call.getString("patch");
            JSObject result = new JSObject();
            if (patch == null) {
                JSONArray rows = new JSONArray();
                try (Cursor cursor = db.rawQuery("SELECT k,v FROM timer", null)) {
                    while (cursor.moveToNext()) rows.put(new JSONArray().put(cursor.getString(0)).put(cursor.getString(1)));
                }
                result.put("rows", rows.toString());
            } else {
                JSONObject change = new JSONObject(patch);
                db.beginTransaction();
                try {
                    try (Cursor cursor = db.rawQuery("SELECT v FROM timer WHERE k='revision'", null)) {
                        String revision = cursor.moveToFirst() ? cursor.getString(0) : "";
                        if (!revision.equals(change.getString("expected"))) throw new IllegalStateException();
                    }
                    JSONArray remove = change.getJSONArray("remove"), put = change.getJSONArray("put");
                    for (int i=0; i<remove.length(); i++) db.delete("timer","k=?",new String[]{remove.getString(i)});
                    String sql = "INSERT OR REPLACE INTO timer(k,v) VALUES(?,?)";
                    for (int i=0; i<put.length(); i++) {
                        JSONArray pair = put.getJSONArray(i);
                        db.execSQL(sql, new Object[]{pair.getString(0), pair.getString(1)});
                    }
                    db.execSQL(sql, new Object[]{"revision", change.getString("revision")});
                    db.setTransactionSuccessful();
                } finally { db.endTransaction(); }
            }
            call.resolve(result);
        } catch (Exception error) { call.reject("Timer storage unavailable", error); }
    }
}
