package dev.cuteclient.core;

/** Shared counters written by the particle mixin and read by the HUD. */
public final class CuteClientStats {
    public static volatile int particles;
    public static volatile long droppedParticles;
    public static volatile long lastFrameNanos;

    private CuteClientStats() {
    }
}
