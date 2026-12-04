package dev.cuteclient.core;

import java.io.IOException;
import java.io.InputStream;
import java.io.Writer;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Properties;
import net.fabricmc.loader.api.FabricLoader;

/**
 * Tiny, allocation-free config reader for the CuteClient core.
 * Values can be overridden from the command line with -Dcuteclient.*=...
 */
public final class CuteClientConfig {
    private static final Properties PROPS = new Properties();
    private static Path file;

    static {
        reload();
    }

    private CuteClientConfig() {
    }

    public static synchronized void reload() {
        PROPS.clear();
        file = FabricLoader.getInstance().getConfigDir().resolve("cuteclient.properties");
        if (Files.isRegularFile(file)) {
            try (InputStream in = Files.newInputStream(file)) {
                PROPS.load(in);
            } catch (IOException ignored) {
                // Defaults remain in effect.
            }
        }
    }

    public static synchronized void ensureDefaults() {
        if (Files.isRegularFile(file)) {
            return;
        }
        try {
            Files.createDirectories(file.getParent());
            try (Writer out = Files.newBufferedWriter(file)) {
                out.write("# CuteClient core configuration\n");
                out.write("# Particle budget per frame (0 disables the cap).\n");
                out.write("particles=4096\n");
                out.write("# FPS cap while the window is unfocused or minimized.\n");
                out.write("unfocused_fps=15\n");
                out.write("dynamic_fps=true\n");
                out.write("show_hud=true\n");
                out.write("hud_x=6\n");
                out.write("hud_y=6\n");
            }
        } catch (IOException ignored) {
            // The client can still run with built-in defaults.
        }
        reload();
    }

    public static boolean dynamicFps() {
        return bool("cuteclient.dynamicFps", "dynamic_fps", true);
    }

    public static int unfocusedFps() {
        return integer("cuteclient.unfocusedFps", "unfocused_fps", 15);
    }

    public static int particleBudget() {
        return integer("cuteclient.particles", "particles", 4096);
    }

    public static boolean showHud() {
        return bool("cuteclient.hud", "show_hud", true);
    }

    public static int hudX() {
        return integer("cuteclient.hudX", "hud_x", 6);
    }

    public static int hudY() {
        return integer("cuteclient.hudY", "hud_y", 6);
    }

    private static boolean bool(String systemProperty, String key, boolean fallback) {
        String value = System.getProperty(systemProperty);
        if (value == null) {
            value = PROPS.getProperty(key);
        }
        if (value == null) {
            return fallback;
        }
        return value.equalsIgnoreCase("true") || value.equals("1") || value.equalsIgnoreCase("yes");
    }

    private static int integer(String systemProperty, String key, int fallback) {
        String value = System.getProperty(systemProperty);
        if (value == null) {
            value = PROPS.getProperty(key);
        }
        if (value == null) {
            return fallback;
        }
        try {
            return Integer.parseInt(value.trim());
        } catch (NumberFormatException ignored) {
            return fallback;
        }
    }
}
