package dev.cuteclient.core.mixin;

import dev.cuteclient.core.CuteClientConfig;
import dev.cuteclient.core.CuteClientStats;
import java.util.Locale;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.Hud;
import net.minecraft.client.DeltaTracker;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(Hud.class)
public class HudMixin {
    @Shadow
    @Final
    private Minecraft minecraft;

    @Unique
    private static long cuteclient$lastUpdate;

    @Unique
    private static String[] cuteclient$lines = new String[0];

    @Inject(method = "extractRenderState", at = @At("TAIL"))
    private void cuteclient$renderPerformanceHud(GuiGraphicsExtractor graphics, DeltaTracker deltaTracker, CallbackInfo ci) {
        if (!CuteClientConfig.showHud()) {
            return;
        }
        Minecraft mc = this.minecraft;
        if (mc.level == null || mc.getDebugOverlay().showDebugScreen()) {
            return;
        }

        long now = System.currentTimeMillis();
        if (now - cuteclient$lastUpdate > 200L || cuteclient$lines.length == 0) {
            cuteclient$lastUpdate = now;
            int fps = mc.getFps();
            double frameMs = mc.getFrameTimeNs() / 1_000_000.0;
            long used = (Runtime.getRuntime().totalMemory() - Runtime.getRuntime().freeMemory()) / (1024L * 1024L);
            long max = Runtime.getRuntime().maxMemory() / (1024L * 1024L);
            cuteclient$lines = new String[] {
                "CuteClient 26.3",
                fps + " FPS  |  " + String.format(Locale.ROOT, "%.2f", frameMs) + " ms",
                "Particles " + CuteClientStats.particles + "  |  dropped " + CuteClientStats.droppedParticles,
                "RAM " + used + " / " + max + " MB"
            };
        }

        int x = CuteClientConfig.hudX();
        int y = CuteClientConfig.hudY();
        int lineHeight = 10;
        int padding = 4;
        int width = 0;
        for (String line : cuteclient$lines) {
            width = Math.max(width, mc.font.width(line));
        }

        graphics.fill(x - padding, y - padding, x + width + padding, y + cuteclient$lines.length * lineHeight + padding, 0xC8140A24);
        graphics.fill(x - padding, y - padding, x - padding + 2, y + cuteclient$lines.length * lineHeight + padding, 0xFFB388FF);
        for (int i = 0; i < cuteclient$lines.length; i++) {
            int color = i == 0 ? 0xFFFFB8E6 : 0xFFEAD7FF;
            graphics.text(mc.font, cuteclient$lines[i], x, y + i * lineHeight, color);
        }
    }
}
