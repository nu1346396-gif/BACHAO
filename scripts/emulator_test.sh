#!/bin/bash
# Asli Android emulator par: install, open, alarm, app band karke notification test
set -u
PKG=com.siraaj.app
ACT=com.noorullah.bachao
RCV=$PKG/$ACT.AlarmReceiver
mkdir -p shots
fail(){ echo "❌ TEST FAIL: $1"; echo "----- LIVE LOGCAT (aakhri hissa) -----"; grep -iE "FATAL|AndroidRuntime|crash|ANR|lowmemory|lmkd|watchdog|chromium|siraaj|Capacitor|died|signal|OutOfMemory|Killing" shots/live.txt | tail -150; echo "-----"; tail -60 shots/live.txt; timeout 15 adb logcat -d -b crash | tail -60; timeout 15 adb logcat -d | grep -iE "bachao|Capacitor|AndroidRuntime" | tail -80 > shots/log.txt; FAILED=1; }
FAILED=0

adb install -r Bachao.apk || { echo "install fail"; exit 1; }
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS || true
adb shell appops set $PKG SCHEDULE_EXACT_ALARM allow || true
adb logcat -c
(adb logcat -v time > shots/live.txt 2>&1 &)
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1
sleep 25
timeout 30 adb shell pidof $PKG >/dev/null && echo "✅ App khul gayi aur chal rahi hai" || { fail "app band ho gayi (crash)"; exit 1; }
adb exec-out screencap -p > shots/1_launch.png

adb shell dumpsys alarm > shots/alarm_dump.txt
grep -q "$ACT.INTERVAL" shots/alarm_dump.txt && echo "✅ Interval alarm laga hua hai (JS -> native kaam kar raha)" || fail "interval alarm nahin laga"
grep -q "$ACT.DAILY" shots/alarm_dump.txt && echo "✅ Rozana motivation alarm laga hua hai" || fail "daily alarm nahin laga"
grep -q "$ACT.PRAYER" shots/alarm_dump.txt && echo "✅ Namaz alarm laga hua hai" || fail "namaz alarm nahin laga"
grep -q "$ACT.DUROOD" shots/alarm_dump.txt && echo "✅ Durood Sharif alarm laga hua hai" || fail "durood alarm nahin laga"

# Notification turant (namaz + interval)
adb shell am broadcast -a $ACT.TEST_PRAYER -n $RCV
sleep 7
adb shell cmd statusbar expand-notifications; sleep 3
adb exec-out screencap -p > shots/2a_prayer.png
adb shell cmd statusbar collapse; sleep 1
adb shell am broadcast -a $ACT.INTERVAL -n $RCV
sleep 7
adb logcat -d -s BachaoAlarm > shots/voice_log.txt
grep -q "voice playing" shots/voice_log.txt && echo "✅ Urdu awaaz chali" || echo "ℹ️ Emulator mein awaaz nahin chali (emulator -noaudio): $(grep voice shots/voice_log.txt | tail -2)"
adb shell dumpsys notification --noredact > shots/notif_dump.txt
N=$(grep -c "pkg=$PKG" shots/notif_dump.txt || true)
[ "$N" -ge 3 ] && echo "✅ Notifications nazar aa rahi hain ($N)" || fail "notification nahin aayi ($N)"
adb shell cmd statusbar expand-notifications; sleep 3
adb exec-out screencap -p > shots/2_notifications.png
adb shell cmd statusbar collapse

# App band karo (home + process kill, jaise recent se hata dena) aur asli alarm ka intezar
adb shell input keyevent KEYCODE_HOME; sleep 2
adb shell am kill $PKG; sleep 3
adb shell pidof $PKG >/dev/null && echo "process abhi zinda" || echo "✅ App ka process band hai"
adb logcat -c
echo "⏳ 5 min interval ke asli alarm ka intezar (app band hai)..."
for i in $(seq 1 44); do
  sleep 10
  if adb logcat -d -s BachaoAlarm | grep -q "fired $ACT.INTERVAL"; then echo "✅ App band hone ke bawajood alarm baja ($((i*10)) sec)"; ALARM_OK=1; break; fi
done
[ "${ALARM_OK:-0}" = 1 ] || fail "app band hone par alarm nahin baja"
sleep 3
adb shell cmd statusbar expand-notifications; sleep 3
adb exec-out screencap -p > shots/3_after_close.png
adb shell cmd statusbar collapse
adb shell dumpsys alarm | grep -q "$ACT.INTERVAL" && echo "✅ Agla alarm khud lag gaya" || fail "agla alarm nahin laga"

adb logcat -d | grep -iE "bachao|Capacitor|AndroidRuntime" | tail -80 > shots/log.txt
exit $FAILED
