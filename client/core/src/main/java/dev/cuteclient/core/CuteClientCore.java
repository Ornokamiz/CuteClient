package dev.cuteclient.core;

import net.fabricmc.api.ClientModInitializer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class CuteClientCore implements ClientModInitializer {
    public static final Logger LOGGER = LoggerFactory.getLogger("CuteClient");

    @Override
    public void onInitializeClient() {
        CuteClientConfig.ensureDefaults();
        LOGGER.info(
            "CuteClient core ready (particles={}, unfocusedFps={}, dynamicFps={}, hud={})",
            CuteClientConfig.particleBudget(),
            CuteClientConfig.unfocusedFps(),
            CuteClientConfig.dynamicFps(),
            CuteClientConfig.showHud()
        );
    }
}
