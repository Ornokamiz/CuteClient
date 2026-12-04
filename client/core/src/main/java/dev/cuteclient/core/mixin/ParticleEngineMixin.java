package dev.cuteclient.core.mixin;

import dev.cuteclient.core.CuteClientConfig;
import dev.cuteclient.core.CuteClientStats;
import java.util.Map;
import java.util.Queue;
import net.minecraft.client.particle.Particle;
import net.minecraft.client.particle.ParticleEngine;
import net.minecraft.client.particle.ParticleGroup;
import net.minecraft.client.particle.ParticleRenderType;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(ParticleEngine.class)
public class ParticleEngineMixin {
    @Shadow
    @Final
    private Map<ParticleRenderType, ParticleGroup<?>> particles;

    @Shadow
    @Final
    private Queue<Particle> particlesToAdd;

    @Unique
    private int cuteclient$totalParticles() {
        int total = this.particlesToAdd.size();
        for (ParticleGroup<?> group : this.particles.values()) {
            total += group.size();
        }
        return total;
    }

    @Inject(method = "add", at = @At("HEAD"), cancellable = true)
    private void cuteclient$capParticles(Particle particle, CallbackInfo ci) {
        int budget = CuteClientConfig.particleBudget();
        if (budget <= 0) {
            return;
        }
        int total = this.cuteclient$totalParticles();
        CuteClientStats.particles = total;
        if (total >= budget) {
            CuteClientStats.droppedParticles++;
            ci.cancel();
        }
    }

    @Inject(method = "tick", at = @At("TAIL"))
    private void cuteclient$sampleParticles(CallbackInfo ci) {
        CuteClientStats.particles = this.cuteclient$totalParticles();
    }
}
