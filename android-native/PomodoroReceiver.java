package com.schoolhub.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

/** Dipanggil AlarmManager saat satu fase selesai: bunyikan alarm, lalu tampilkan hitung mundur fase berikutnya. */
public class PomodoroReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        if (PomodoroNotifier.ACTION_CMD.equals(intent.getAction())) {
            try {
                handleCmd(context, intent.getStringExtra("cmd"));
            } catch (Exception ignored) {
            }
            return;
        }
        if (!PomodoroNotifier.ACTION_PHASE_END.equals(intent.getAction())) return;

        try {
            String raw = PomodoroNotifier.prefs(context).getString(PomodoroNotifier.KEY_PLAN, null);
            if (raw == null) return;

            JSONArray plan = new JSONArray(raw);
            int index = intent.getIntExtra("index", -1);
            if (index < 0 || index >= plan.length()) return;

            JSONObject ended = plan.getJSONObject(index);
            long now = System.currentTimeMillis();
            int active = PomodoroNotifier.activeIndex(plan, now);

            // Bunyi hanya untuk fase terakhir yang selesai (alarm yang telat berbarengan tidak menumpuk)
            if (active == -1 || active == index + 1) {
                String next = ended.optString("next", "");
                PomodoroNotifier.showAlert(
                        context,
                        ended.optString("label", "Sesi") + " selesai",
                        next.isEmpty() ? "Sesi berakhir." : "Saatnya " + next + ".");
            }

            if (active == -1) {
                PomodoroNotifier.cancelTimerNotification(context);
                PomodoroNotifier.prefs(context).edit().remove(PomodoroNotifier.KEY_PLAN).apply();
            } else {
                PomodoroNotifier.showCountdown(context, plan.getJSONObject(active));
            }
        } catch (Exception ignored) {
            // jangan sampai receiver membuat aplikasi crash
        }
    }

    /** Tombol notifikasi: pause, resume, stop. Hasilnya disimpan agar JS menyamakan keadaan. */
    private void handleCmd(Context c, String cmd) throws Exception {
        if (cmd == null) return;
        long now = System.currentTimeMillis();
        SharedPreferences p = PomodoroNotifier.prefs(c);
        JSONObject out = new JSONObject();
        out.put("cmd", cmd);

        if ("pause".equals(cmd)) {
            String raw = p.getString(PomodoroNotifier.KEY_PLAN, null);
            if (raw == null) return;
            JSONArray plan = new JSONArray(raw);
            int a = PomodoroNotifier.activeIndex(plan, now);
            if (a < 0) return;
            long remaining = plan.getJSONObject(a).optLong("endsAt", 0) - now;
            PomodoroNotifier.cancelAlarms(c);
            p.edit().remove(PomodoroNotifier.KEY_PLAN).apply();
            PomodoroNotifier.savePaused(c, plan, a, remaining);
            PomodoroNotifier.showPaused(c, plan.getJSONObject(a).optString("label", "Fokus"), remaining);
            out.put("remainingMs", remaining);
        } else if ("resume".equals(cmd)) {
            String raw = p.getString(PomodoroNotifier.KEY_PAUSED, null);
            if (raw == null) return;
            JSONObject st = new JSONObject(raw);
            JSONArray plan = st.getJSONArray("plan");
            int a = st.getInt("index");
            long remaining = st.getLong("remainingMs");
            JSONArray fresh = new JSONArray();
            long cursor = now;
            for (int i = a; i < plan.length(); i++) {
                JSONObject item = new JSONObject(plan.getJSONObject(i).toString());
                long len = i == a ? remaining : item.optLong("endsAt", 0) - item.optLong("startsAt", 0);
                item.put("startsAt", cursor);
                item.put("endsAt", cursor + len);
                cursor += len;
                fresh.put(item);
            }
            p.edit().putString(PomodoroNotifier.KEY_PLAN, fresh.toString())
                    .remove(PomodoroNotifier.KEY_PAUSED).apply();
            PomodoroNotifier.scheduleAlarms(c, fresh);
            PomodoroNotifier.showCountdown(c, fresh.getJSONObject(0));
            out.put("remainingMs", remaining);
            out.put("endsAt", fresh.getJSONObject(0).optLong("endsAt", 0));
        } else {
            PomodoroNotifier.cancelAlarms(c);
            p.edit().remove(PomodoroNotifier.KEY_PLAN).remove(PomodoroNotifier.KEY_PAUSED).apply();
            PomodoroNotifier.cancelTimerNotification(c);
        }

        p.edit().putString(PomodoroNotifier.KEY_CMD, out.toString()).apply();
        PomodoroTimerPlugin.emit();
    }
}
