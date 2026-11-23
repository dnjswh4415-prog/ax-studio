package com.localfunding.instagram;

import java.sql.Timestamp;
import java.time.*;

/** MySQL DATETIME maps to LocalDateTime in newer drivers, Timestamp in older drivers. */
final class InstagramTime {
    private InstagramTime() {}
    static Instant instant(Object value) {
        if(value instanceof Timestamp timestamp)return timestamp.toInstant();
        if(value instanceof LocalDateTime date)return date.atZone(ZoneId.systemDefault()).toInstant();
        if(value instanceof Instant instant)return instant;
        throw new IllegalArgumentException("Unsupported database time");
    }
    static Object api(Object value) {
        return value instanceof Timestamp || value instanceof LocalDateTime || value instanceof Instant?instant(value).toString():value;
    }
}
