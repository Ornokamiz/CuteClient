package dev.cuteclient.patcher;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;
import org.objectweb.asm.ClassReader;
import org.objectweb.asm.ClassWriter;
import org.objectweb.asm.Opcodes;
import org.objectweb.asm.tree.AbstractInsnNode;
import org.objectweb.asm.tree.ClassNode;
import org.objectweb.asm.tree.IntInsnNode;
import org.objectweb.asm.tree.LdcInsnNode;
import org.objectweb.asm.tree.MethodNode;

/**
 * Applies safe, deterministic ASM edits to a copy of the official 26.3 client jar.
 * The game code itself is never redistributed; this runs on the user's own jar.
 */
public final class CuteClientPatcher {
    private CuteClientPatcher() {
    }

    public static void main(String[] args) throws Exception {
        if (args.length < 2) {
            System.err.println("usage: CuteClientPatcher <input.jar> <output.jar>");
            System.exit(2);
        }
        Path input = Paths.get(args[0]);
        Path output = Paths.get(args[1]);
        if (Files.notExists(input)) {
            throw new IllegalArgumentException("Missing input jar: " + input);
        }
        Files.createDirectories(output.getParent());

        int changed = 0;
        try (ZipInputStream in = new ZipInputStream(Files.newInputStream(input));
             ZipOutputStream out = new ZipOutputStream(Files.newOutputStream(output))) {
            ZipEntry entry;
            while ((entry = in.getNextEntry()) != null) {
                String name = entry.getName();
                if (isSignatureFile(name)) {
                    continue;
                }
                byte[] data = readAll(in);
                if (name.equals("net/minecraft/client/Minecraft.class")) {
                    data = patchTitle(data);
                    changed++;
                } else if (name.equals("com/mojang/blaze3d/platform/FramerateLimitTracker.class")) {
                    data = patchFramerateTracker(data);
                    changed++;
                }
                ZipEntry copy = new ZipEntry(name);
                copy.setTime(entry.getTime());
                out.putNextEntry(copy);
                out.write(data);
                out.closeEntry();
            }
        }
        System.out.println("CuteClient patcher: " + changed + " classes patched -> " + output);
    }

    private static boolean isSignatureFile(String name) {
        return name.startsWith("META-INF/")
            && (name.endsWith(".SF") || name.endsWith(".RSA") || name.endsWith(".DSA") || name.endsWith(".EC"));
    }

    private static byte[] patchTitle(byte[] data) {
        ClassNode node = read(data);
        MethodNode method = findMethod(node, "createTitle");
        if (method == null) {
            return data;
        }
        for (AbstractInsnNode insn = method.instructions.getFirst(); insn != null; insn = insn.getNext()) {
            if (insn instanceof LdcInsnNode ldc && "Minecraft".equals(ldc.cst)) {
                ldc.cst = "CuteClient";
            }
        }
        return write(node);
    }

    private static byte[] patchFramerateTracker(byte[] data) {
        ClassNode node = read(data);
        MethodNode method = findMethod(node, "getFramerateLimit");
        if (method == null) {
            return data;
        }
        for (AbstractInsnNode insn = method.instructions.getFirst(); insn != null; insn = insn.getNext()) {
            // Minimized windows: 10 FPS -> 5 FPS. The mixin still caps unfocused windows.
            if (insn instanceof IntInsnNode intInsn && intInsn.operand == 10) {
                intInsn.operand = 5;
            } else if (insn instanceof LdcInsnNode ldc && Integer.valueOf(10).equals(ldc.cst)) {
                ldc.cst = 5;
            }
        }
        return write(node);
    }

    private static MethodNode findMethod(ClassNode node, String name) {
        for (MethodNode method : node.methods) {
            if (method.name.equals(name)) {
                return method;
            }
        }
        return null;
    }

    private static ClassNode read(byte[] data) {
        ClassNode node = new ClassNode();
        new ClassReader(data).accept(node, 0);
        return node;
    }

    private static byte[] write(ClassNode node) {
        ClassWriter writer = new ClassWriter(0);
        node.accept(writer);
        return writer.toByteArray();
    }

    private static byte[] readAll(InputStream in) throws Exception {
        ByteArrayOutputStream buffer = new ByteArrayOutputStream(8192);
        byte[] chunk = new byte[8192];
        int read;
        while ((read = in.read(chunk)) != -1) {
            buffer.write(chunk, 0, read);
        }
        return buffer.toByteArray();
    }
}
