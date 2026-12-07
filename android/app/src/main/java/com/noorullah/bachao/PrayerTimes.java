package com.noorullah.bachao;

/**
 * Namaz ke auqaat ka offline hisaab (PrayTimes algorithm).
 * Default: University of Islamic Sciences, Karachi (Fajr 18°, Isha 18°), Asr Hanafi.
 * Natija: local ghante [fajr, sunrise, dhuhr, asr, maghrib, isha]
 */
public class PrayerTimes {
    private double lat, lng, jDate;

    public static double[] compute(int y, int m, int d, double lat, double lng, double tz,
                                   double fajrAngle, double ishaAngle, int asrFactor) {
        PrayerTimes p = new PrayerTimes();
        p.lat = lat; p.lng = lng;
        p.jDate = julian(y, m, d) - lng / (15.0 * 24.0);
        double fajr = p.sunAngleTime(fajrAngle, 5 / 24.0, true);
        double sunrise = p.sunAngleTime(0.833, 6 / 24.0, true);
        double dhuhr = p.midDay(12 / 24.0);
        double asr = p.asrTime(asrFactor, 13 / 24.0);
        double sunset = p.sunAngleTime(0.833, 18 / 24.0, false);
        double isha = p.sunAngleTime(ishaAngle, 18 / 24.0, false);
        double adj = tz - lng / 15.0;
        return new double[]{
            fajr + adj,
            sunrise + adj,
            dhuhr + adj + 1 / 60.0,
            asr + adj,
            sunset + adj + 2 / 60.0,
            isha + adj
        };
    }

    static double julian(int y, int m, int d) {
        if (m <= 2) { y -= 1; m += 12; }
        double A = Math.floor(y / 100.0);
        double B = 2 - A + Math.floor(A / 4.0);
        return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
    }

    private double[] sunPosition(double jd) {
        double D = jd - 2451545.0;
        double g = fixAngle(357.529 + 0.98560028 * D);
        double q = fixAngle(280.459 + 0.98564736 * D);
        double L = fixAngle(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g));
        double e = 23.439 - 0.00000036 * D;
        double RA = darctan2(dcos(e) * dsin(L), dcos(L)) / 15.0;
        double eqt = q / 15.0 - fixHour(RA);
        double decl = darcsin(dsin(e) * dsin(L));
        return new double[]{decl, eqt};
    }

    private double midDay(double t) {
        double eqt = sunPosition(jDate + t)[1];
        return fixHour(12 - eqt);
    }

    private double sunAngleTime(double angle, double t, boolean ccw) {
        double decl = sunPosition(jDate + t)[0];
        double noon = midDay(t);
        double x = (-dsin(angle) - dsin(decl) * dsin(lat)) / (dcos(decl) * dcos(lat));
        x = Math.max(-1, Math.min(1, x));
        double tt = darccos(x) / 15.0;
        return noon + (ccw ? -tt : tt);
    }

    private double asrTime(int factor, double t) {
        double decl = sunPosition(jDate + t)[0];
        double angle = -darccot(factor + dtan(Math.abs(lat - decl)));
        return sunAngleTime(angle, t, false);
    }

    static double dsin(double d) { return Math.sin(Math.toRadians(d)); }
    static double dcos(double d) { return Math.cos(Math.toRadians(d)); }
    static double dtan(double d) { return Math.tan(Math.toRadians(d)); }
    static double darcsin(double x) { return Math.toDegrees(Math.asin(x)); }
    static double darccos(double x) { return Math.toDegrees(Math.acos(x)); }
    static double darctan2(double y, double x) { return Math.toDegrees(Math.atan2(y, x)); }
    static double darccot(double x) { return Math.toDegrees(Math.atan(1 / x)); }
    static double fixAngle(double a) { a = a - 360 * Math.floor(a / 360.0); return a < 0 ? a + 360 : a; }
    static double fixHour(double a) { a = a - 24 * Math.floor(a / 24.0); return a < 0 ? a + 24 : a; }
}
