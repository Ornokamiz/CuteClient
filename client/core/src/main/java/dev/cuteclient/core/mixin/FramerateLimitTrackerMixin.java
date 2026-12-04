package dev.cuteclient.core.mixin;

import com.mojang.blaze3d.platform.FramerateLimitTracker;
import com.mojang.blaze3d.platform.Window;
import dev.cuteclient.core.CuteClientConfig;
import net.minecraft.client.Minecraft;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(FramerateLimitTracker.class)
public class FramerateLimitTrackerMixin {
    @Shadow
    @Final
    private Minecraft minecraft;

    @Inject(method = "getFramerateLimit", at = @At("RETURN"), cancellable = true)
    private void cuteclient$dynamicFps(CallbackInfoReturnable<Integer> cir) {
        if (!CuteClientConfig.dynamicFps()) {
            return;
        }
        Window window = this.minecraft.getWindow();
        if (window == null) {
            return;
        }
        if (window.isIconified() || !window.isFocused()) {
            int cap = CuteClientConfig.unfocusedFps();
            if (cap > 0) {
                cir.setReturnValue(Math.min(cir.getReturnValue(), cap));
            }
        }
    }
}
